"""Posivo backend — squat video analysis + Coach Rex feedback.

Endpoints:
  GET  /health         — liveness check
  POST /analyze        — multipart video file -> verdict + per-feature means
  POST /coach-feedback — verdict + angles -> natural-language feedback (Claude)
"""
import os
import json
import time
import tempfile
from contextlib import asynccontextmanager
from typing import Any

import numpy as np
import cv2
import joblib
import tensorflow as tf
import mediapipe as mp
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision as mp_vision

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import anthropic

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = f"{ROOT}/ml/model/squat_model.h5"
SCALER_PATH = f"{ROOT}/ml/model/scaler.pkl"
POSE_TASK = f"{ROOT}/ml/models/pose_landmarker_lite.task"

# BlazePose 33-landmark indices
LEFT_SHOULDER, RIGHT_SHOULDER = 11, 12
LEFT_HIP, RIGHT_HIP = 23, 24
LEFT_KNEE, RIGHT_KNEE = 25, 26
LEFT_ANKLE, RIGHT_ANKLE = 27, 28
LEFT_FOOT_INDEX, RIGHT_FOOT_INDEX = 31, 32

FEATURE_COLS = [
    "left_knee_angle", "right_knee_angle",
    "left_hip_angle", "right_hip_angle",
    "left_ankle_angle", "right_ankle_angle",
    "spine_angle", "torso_lean", "hip_depth",
    "left_knee_lateral", "right_knee_lateral",
    "symmetry_score",
]

_model: Any = None
_scaler: Any = None


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global _model, _scaler
    print(f"[startup] loading model from {MODEL_PATH}")
    _model = tf.keras.models.load_model(MODEL_PATH)
    _scaler = joblib.load(SCALER_PATH)
    print(f"[startup] model + scaler ready")
    yield


app = FastAPI(title="Posivo Squat Analysis", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ====== feature extraction (mirrors ml/pipeline.py) ======

def angle3(a, b, c):
    a, b, c = np.asarray(a), np.asarray(b), np.asarray(c)
    v1, v2 = a - b, c - b
    cos = np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2) + 1e-8)
    return float(np.degrees(np.arccos(np.clip(cos, -1.0, 1.0))))


def normalize_landmarks(lm):
    hip_mid = (lm[LEFT_HIP] + lm[RIGHT_HIP]) / 2
    sh_mid = (lm[LEFT_SHOULDER] + lm[RIGHT_SHOULDER]) / 2
    torso_len = float(np.linalg.norm(sh_mid - hip_mid)) + 1e-8
    return (lm - hip_mid) / torso_len


def lateral_deviation(hip, knee, ankle):
    h, k, a = hip[:2], knee[:2], ankle[:2]
    v = a - h
    denom = np.dot(v, v) + 1e-8
    t = np.dot(k - h, v) / denom
    proj = h + t * v
    return float(np.linalg.norm(k - proj))


def compute_features(lm) -> list[float]:
    lka = angle3(lm[LEFT_HIP], lm[LEFT_KNEE], lm[LEFT_ANKLE])
    rka = angle3(lm[RIGHT_HIP], lm[RIGHT_KNEE], lm[RIGHT_ANKLE])
    lha = angle3(lm[LEFT_SHOULDER], lm[LEFT_HIP], lm[LEFT_KNEE])
    rha = angle3(lm[RIGHT_SHOULDER], lm[RIGHT_HIP], lm[RIGHT_KNEE])
    laa = angle3(lm[LEFT_KNEE], lm[LEFT_ANKLE], lm[LEFT_FOOT_INDEX])
    raa = angle3(lm[RIGHT_KNEE], lm[RIGHT_ANKLE], lm[RIGHT_FOOT_INDEX])
    hip_mid = (lm[LEFT_HIP] + lm[RIGHT_HIP]) / 2
    sh_mid = (lm[LEFT_SHOULDER] + lm[RIGHT_SHOULDER]) / 2
    torso_vec = sh_mid - hip_mid
    cos = np.dot(torso_vec, np.array([0.0, -1.0, 0.0])) / (np.linalg.norm(torso_vec) + 1e-8)
    spine_angle = float(np.degrees(np.arccos(np.clip(cos, -1.0, 1.0))))
    torso_lean = abs(float(torso_vec[0]))
    hip_depth = float(hip_mid[1])
    l_lat = lateral_deviation(lm[LEFT_HIP], lm[LEFT_KNEE], lm[LEFT_ANKLE])
    r_lat = lateral_deviation(lm[RIGHT_HIP], lm[RIGHT_KNEE], lm[RIGHT_ANKLE])
    sym = abs(lka - rka) + abs(lha - rha) + abs(laa - raa)
    return [lka, rka, lha, rha, laa, raa, spine_angle, torso_lean, hip_depth, l_lat, r_lat, sym]


def extract_video(video_path: str, frame_skip: int = 2) -> dict:
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise ValueError(f"Cannot open video: {video_path}")
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    duration_sec = total_frames / fps if fps > 0 else 0.0

    options = mp_vision.PoseLandmarkerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=POSE_TASK),
        running_mode=mp_vision.RunningMode.VIDEO,
        num_poses=1,
    )
    landmarker = mp_vision.PoseLandmarker.create_from_options(options)

    feats: list[list[float]] = []
    frame_idx = 0
    frames_processed = 0
    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            if frame_idx % frame_skip == 0:
                rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                mp_img = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
                ts_ms = int(round((frame_idx / fps) * 1000))
                result = landmarker.detect_for_video(mp_img, ts_ms)
                frames_processed += 1
                if result.pose_landmarks:
                    lms = result.pose_landmarks[0]
                    lm_arr = np.array([[p.x, p.y, p.z] for p in lms])
                    lm_norm = normalize_landmarks(lm_arr)
                    feats.append(compute_features(lm_norm))
            frame_idx += 1
    finally:
        cap.release()
        landmarker.close()

    return {
        "features": np.array(feats, dtype=np.float32) if feats else np.zeros((0, 12), dtype=np.float32),
        "frames_total": total_frames,
        "frames_processed": frames_processed,
        "frames_with_pose": len(feats),
        "duration_sec": float(duration_sec),
        "fps": float(fps),
    }


# ====== /analyze ======

@app.get("/health")
def health():
    return {"ok": True, "model_loaded": _model is not None, "scaler_loaded": _scaler is not None}


@app.post("/analyze")
async def analyze(video: UploadFile = File(...)):
    if not video.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")

    suffix = "." + (video.filename.rsplit(".", 1)[-1] if "." in video.filename else "mp4")
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(await video.read())
        tmp_path = tmp.name

    t0 = time.time()
    try:
        ext = extract_video(tmp_path)
    finally:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass

    feats = ext["features"]

    # Quality / sanity gates
    if ext["duration_sec"] < 2.0:
        return _empty_result("VIDEO_REJECTED", "video_too_short", ext)
    if ext["frames_processed"] == 0:
        return _empty_result("VIDEO_REJECTED", "no_frames_processed", ext)
    pose_ratio = ext["frames_with_pose"] / max(1, ext["frames_processed"])
    if pose_ratio < 0.30:
        return _empty_result("NOT_A_SQUAT", f"pose_detected_in_{pose_ratio:.0%}_of_frames", ext)

    raw_means = {col: float(np.mean(feats[:, i])) for i, col in enumerate(FEATURE_COLS)}
    feats_scaled = _scaler.transform(feats)
    norm_means = {col: float(np.mean(feats_scaled[:, i])) for i, col in enumerate(FEATURE_COLS)}

    probs = _model.predict(feats_scaled, verbose=0).flatten()
    bad_pct = float(np.mean(probs > 0.5))

    if 0.40 <= bad_pct <= 0.60:
        status = "ANALYSIS_UNCLEAR"
        confidence = 1.0 - abs(bad_pct - 0.5) * 2
    elif bad_pct > 0.5:
        status = "BAD_FORM"
        confidence = bad_pct
    else:
        status = "GOOD_FORM"
        confidence = 1.0 - bad_pct

    elapsed = time.time() - t0
    print(f"[/analyze] status={status} conf={confidence:.3f} bad_pct={bad_pct:.3f} "
          f"frames={ext['frames_with_pose']}/{ext['frames_processed']} took={elapsed:.1f}s")

    return {
        "status": status,
        "confidence": float(confidence),
        "bad_frame_pct": bad_pct,
        "duration_sec": ext["duration_sec"],
        "frames_total": ext["frames_total"],
        "frames_with_pose": ext["frames_with_pose"],
        "feature_means": raw_means,
        "feature_means_normalized": norm_means,
    }


def _empty_result(status: str, reason: str, ext: dict) -> dict:
    return {
        "status": status,
        "reason": reason,
        "confidence": 0.0,
        "bad_frame_pct": 0.0,
        "duration_sec": ext["duration_sec"],
        "frames_total": ext["frames_total"],
        "frames_with_pose": ext["frames_with_pose"],
        "feature_means": {},
        "feature_means_normalized": {},
    }


# ====== /coach-feedback (Anthropic) ======

class CoachFeedbackRequest(BaseModel):
    status: str
    confidence: float
    bad_frame_pct: float
    feature_means: dict[str, float]


_anthropic: anthropic.Anthropic | None = None

def get_anthropic():
    global _anthropic
    if _anthropic is None:
        key = os.environ.get("ANTHROPIC_API_KEY")
        if not key:
            raise HTTPException(status_code=500, detail="ANTHROPIC_API_KEY not set on backend (.env)")
        _anthropic = anthropic.Anthropic(api_key=key)
    return _anthropic


COACH_REX_SYSTEM = """You are Coach Rex, an IPF-certified powerlifting coach analyzing a user's squat.

You receive a binary verdict from a pose-based ML model and the average joint angles measured by MediaPipe.

Reference ranges (a competent low-bar squat at depth):
- Knee angle: 70-100° (parallel or below)
- Hip angle: 60-100° (folded torso)
- Ankle angle: ~70-90°
- Spine angle vs. vertical: 30-50° (slight forward lean is correct)
- Torso lean (normalized x-component): ~0.05-0.20 = good; >0.30 = excessive forward lean
- Hip depth (normalized y): higher value = lower hips. Below ~1.0 (in torso-units below shoulders) signals depth.
- Knee lateral deviation (normalized): <0.05 = tracking over toes; >0.15 = knee cave
- Symmetry score (sum of L/R angle deltas): <30 = symmetric; >50 = asymmetric

Diagnose the most likely SPECIFIC error (or confirm good form), name the IPF rule that's relevant, and give 3 concrete fixes.

Respond ONLY with valid JSON. Use exactly these keys:
{
  "errorName": "Knee Cave (Valgus Collapse)" | "Butt Wink" | "Forward Lean" | "Shallow Depth" | "Heel Rise" | "Asymmetric Squat" | "Good Form",
  "classification": "squat_good" | "squat_bad_knee_cave" | "squat_bad_butt_wink" | "squat_bad_forward_lean" | "squat_bad_shallow_depth" | "squat_bad_heel_rise",
  "whatRexSaw": "<2-3 sentence observation>",
  "whyItMatters": "<1-2 sentence explanation; empty string if good form>",
  "fix1": "<actionable cue>",
  "fix2": "<drill or exercise>",
  "fix3": "<setup or programming change>",
  "ipfRule": "<the relevant IPF rule>"
}

For good form: errorName="Good Form", classification="squat_good", whyItMatters="", and the fixes become reinforcement tips."""


@app.post("/coach-feedback")
async def coach_feedback(req: CoachFeedbackRequest):
    client = get_anthropic()
    fm = req.feature_means
    g = lambda k: fm.get(k, 0.0)

    user_msg = f"""Model verdict: {req.status} (confidence {req.confidence:.2f}, {req.bad_frame_pct*100:.0f}% of frames flagged)

Average joint angles across the lift:
- Left knee: {g('left_knee_angle'):.1f}°  | Right knee: {g('right_knee_angle'):.1f}°
- Left hip:  {g('left_hip_angle'):.1f}°  | Right hip:  {g('right_hip_angle'):.1f}°
- Left ankle:{g('left_ankle_angle'):.1f}° | Right ankle:{g('right_ankle_angle'):.1f}°
- Spine vs vertical: {g('spine_angle'):.1f}°
- Torso lean (norm): {g('torso_lean'):.3f}
- Hip depth  (norm): {g('hip_depth'):.3f}
- Left knee lateral (norm):  {g('left_knee_lateral'):.3f}
- Right knee lateral (norm): {g('right_knee_lateral'):.3f}
- Symmetry score: {g('symmetry_score'):.1f}

Diagnose and respond with JSON only."""

    response = client.messages.create(
        model="claude-opus-4-7",
        max_tokens=1024,
        system=COACH_REX_SYSTEM,
        messages=[{"role": "user", "content": user_msg}],
    )

    text = ""
    for block in response.content:
        if block.type == "text":
            text = block.text
            break

    text = text.strip()
    if text.startswith("```"):
        text = text.split("```", 2)[1]
        if text.lower().startswith("json"):
            text = text[4:]
        text = text.strip()
        if text.endswith("```"):
            text = text[:-3].strip()

    try:
        data = json.loads(text)
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=502, detail=f"Coach Rex returned invalid JSON: {e}\nRaw: {text[:500]}")

    expected = {"errorName", "classification", "whatRexSaw", "whyItMatters", "fix1", "fix2", "fix3", "ipfRule"}
    missing = expected - set(data.keys())
    if missing:
        raise HTTPException(status_code=502, detail=f"Coach Rex response missing keys: {missing}")

    return data
