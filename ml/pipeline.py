#!/usr/bin/env python3
"""Posivo — full squat training pipeline (v2).

Data sources (in order of integration):
  A) User videos  — Squat/good (label=0), Squat/bad (label=1)
  B) Workout demo videos — Data_Sets/kaggle/workout_videos/squat (label=0, good-form demos)
  C) Kaggle pose CSV  — squat_features_augmented.csv (label 0->0, 1-5->1)
  D) Fitness-AQA      — Data_Sets/fitness_aqa/squat/ + annotations CSV
                        quality_score >= FAQA_GOOD_THRESHOLD -> 0 (good)
                        quality_score <  FAQA_GOOD_THRESHOLD -> 1 (bad)

Steps:
  1) MediaPipe pose extraction from sources A, B, D
  2) Augment extracted frames ~15x (flip, jitter, flip+jitter, time-warp)
  3) Merge all sources with consistent 12 features + label
  4) Min-max normalize on combined dataset
  5) Train binary MLP (good=0, bad=1) — upgraded to 3 hidden layers
  6) Save model + scaler
"""
import os
import sys
import glob
import warnings
warnings.filterwarnings("ignore")
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

import numpy as np
import pandas as pd
import cv2
import mediapipe as mp
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision as mp_vision
from sklearn.preprocessing import MinMaxScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix
import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Dense, Dropout, Input
from tensorflow.keras.callbacks import EarlyStopping
import joblib

# ──────────────────────────── PATHS ────────────────────────────
ROOT        = "/Users/lorenbendavid/Desktop/posivo"
GOOD_DIR    = f"{ROOT}/Squat/good"
BAD_DIR     = f"{ROOT}/Squat/bad"
WORKOUT_SQUAT_DIR = f"{ROOT}/Data_Sets/kaggle/workout_videos/squat"
KAGGLE_CSV  = f"{ROOT}/Data_Sets/kaggle/squat_pose/squat_dataset/squat_features_augmented.csv"

# Fitness-AQA — set these after downloading the dataset
FAQA_VIDEO_DIR   = f"{ROOT}/Data_Sets/fitness_aqa/squat"
FAQA_ANNOT_CSV   = f"{ROOT}/Data_Sets/fitness_aqa/annotations.csv"
FAQA_GOOD_THRESHOLD = 60   # quality_score >= 60 → good (0), < 60 → bad (1)
FAQA_ENABLED     = os.path.isdir(FAQA_VIDEO_DIR) and os.path.isfile(FAQA_ANNOT_CSV)

ML_DIR      = f"{ROOT}/ml"
OUT_DIR     = f"{ML_DIR}/outputs"
MODEL_DIR   = f"{ML_DIR}/model"
MODEL_PATH  = f"{MODEL_DIR}/squat_model.h5"
SCALER_PATH = f"{MODEL_DIR}/scaler.pkl"
POSE_TASK   = f"{ML_DIR}/models/pose_landmarker_lite.task"

os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(MODEL_DIR, exist_ok=True)

# ──────────────────────────── FEATURES ────────────────────────────
FEATURE_COLS = [
    "left_knee_angle", "right_knee_angle",
    "left_hip_angle",  "right_hip_angle",
    "left_ankle_angle","right_ankle_angle",
    "spine_angle", "torso_lean", "hip_depth",
    "left_knee_lateral", "right_knee_lateral",
    "symmetry_score",
]

LEFT_SHOULDER, RIGHT_SHOULDER = 11, 12
LEFT_HIP,      RIGHT_HIP      = 23, 24
LEFT_KNEE,     RIGHT_KNEE     = 25, 26
LEFT_ANKLE,    RIGHT_ANKLE    = 27, 28
LEFT_FOOT_INDEX, RIGHT_FOOT_INDEX = 31, 32

np.random.seed(42)
tf.random.set_seed(42)


# ──────────────────────────── GEOMETRY ────────────────────────────
def angle3(a, b, c):
    a, b, c = np.asarray(a), np.asarray(b), np.asarray(c)
    v1, v2 = a - b, c - b
    cos = np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2) + 1e-8)
    return float(np.degrees(np.arccos(np.clip(cos, -1.0, 1.0))))


def normalize_landmarks(lm_array):
    hip_mid = (lm_array[LEFT_HIP] + lm_array[RIGHT_HIP]) / 2
    sh_mid  = (lm_array[LEFT_SHOULDER] + lm_array[RIGHT_SHOULDER]) / 2
    torso_len = float(np.linalg.norm(sh_mid - hip_mid)) + 1e-8
    return (lm_array - hip_mid) / torso_len


def lateral_deviation(hip, knee, ankle):
    h, k, a = hip[:2], knee[:2], ankle[:2]
    v = a - h
    t = np.dot(k - h, v) / (np.dot(v, v) + 1e-8)
    proj = h + t * v
    return float(np.linalg.norm(k - proj))


def compute_features(lm):
    lka = angle3(lm[LEFT_HIP],       lm[LEFT_KNEE],   lm[LEFT_ANKLE])
    rka = angle3(lm[RIGHT_HIP],      lm[RIGHT_KNEE],  lm[RIGHT_ANKLE])
    lha = angle3(lm[LEFT_SHOULDER],  lm[LEFT_HIP],    lm[LEFT_KNEE])
    rha = angle3(lm[RIGHT_SHOULDER], lm[RIGHT_HIP],   lm[RIGHT_KNEE])
    laa = angle3(lm[LEFT_KNEE],      lm[LEFT_ANKLE],  lm[LEFT_FOOT_INDEX])
    raa = angle3(lm[RIGHT_KNEE],     lm[RIGHT_ANKLE], lm[RIGHT_FOOT_INDEX])

    hip_mid   = (lm[LEFT_HIP] + lm[RIGHT_HIP]) / 2
    sh_mid    = (lm[LEFT_SHOULDER] + lm[RIGHT_SHOULDER]) / 2
    torso_vec = sh_mid - hip_mid
    vertical  = np.array([0.0, -1.0, 0.0])
    cos       = np.dot(torso_vec, vertical) / (np.linalg.norm(torso_vec) + 1e-8)
    spine_angle = float(np.degrees(np.arccos(np.clip(cos, -1.0, 1.0))))
    torso_lean  = abs(float(torso_vec[0]))
    hip_depth   = float(hip_mid[1])

    l_lat = lateral_deviation(lm[LEFT_HIP],  lm[LEFT_KNEE],  lm[LEFT_ANKLE])
    r_lat = lateral_deviation(lm[RIGHT_HIP], lm[RIGHT_KNEE], lm[RIGHT_ANKLE])
    sym   = abs(lka - rka) + abs(lha - rha) + abs(laa - raa)

    return {
        "left_knee_angle": lka,  "right_knee_angle": rka,
        "left_hip_angle":  lha,  "right_hip_angle":  rha,
        "left_ankle_angle": laa, "right_ankle_angle": raa,
        "spine_angle": spine_angle, "torso_lean": torso_lean, "hip_depth": hip_depth,
        "left_knee_lateral": l_lat, "right_knee_lateral": r_lat,
        "symmetry_score": sym,
    }


# ──────────────────────────── EXTRACTION ────────────────────────────
def make_landmarker():
    opts = mp_vision.PoseLandmarkerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=POSE_TASK),
        running_mode=mp_vision.RunningMode.VIDEO,
        num_poses=1,
    )
    return mp_vision.PoseLandmarker.create_from_options(opts)


def extract_video(video_path, label, landmarker, frame_skip=2):
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f"  WARN: cannot open {video_path}")
        return []
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    rows, frame_idx, extracted = [], 0, 0
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        if frame_idx % frame_skip == 0:
            rgb      = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
            ts_ms    = int(round((frame_idx / fps) * 1000))
            result   = landmarker.detect_for_video(mp_image, ts_ms)
            if result.pose_landmarks:
                lms      = result.pose_landmarks[0]
                lm_array = np.array([[p.x, p.y, p.z] for p in lms])
                lm_norm  = normalize_landmarks(lm_array)
                feats    = compute_features(lm_norm)
                feats["video_file"] = os.path.basename(video_path)
                feats["frame"]      = frame_idx
                feats["label"]      = label
                rows.append(feats)
                extracted += 1
        frame_idx += 1
    cap.release()
    print(f"  {os.path.basename(video_path):60s}  frames={extracted}")
    return rows


def extract_folder(dir_path, label, name_tag):
    """Extract all videos in a folder with a fixed label."""
    rows   = []
    videos = sorted(set(
        f for ext in ("*.mp4", "*.MP4", "*.mov", "*.MOV", "*.avi", "*.AVI")
        for f in glob.glob(os.path.join(dir_path, ext))
    ))
    print(f"\n[{name_tag}] {dir_path} -> {len(videos)} videos (label={label})")
    for v in videos:
        landmarker = make_landmarker()
        try:
            rows.extend(extract_video(v, label, landmarker))
        finally:
            landmarker.close()
    return rows


def extract_fitness_aqa(video_dir, annot_csv, good_threshold):
    """
    Extract Fitness-AQA squat videos using quality scores as labels.
    annot_csv columns: filename (video file), quality_score (numeric)
    """
    annot = pd.read_csv(annot_csv)
    annot.columns = [c.strip().lower() for c in annot.columns]

    score_col = next(
        (c for c in annot.columns if "score" in c or "quality" in c or "rating" in c), None
    )
    fname_col = next(
        (c for c in annot.columns if "file" in c or "name" in c or "video" in c), None
    )
    if score_col is None or fname_col is None:
        print("  WARN: could not detect score/filename columns in Fitness-AQA CSV — skipping")
        print(f"  Columns found: {list(annot.columns)}")
        return []

    print(f"\n[Fitness-AQA] {video_dir}")
    print(f"  {len(annot)} annotation rows | score='{score_col}' | file='{fname_col}'")
    print(f"  Threshold: >= {good_threshold} -> good (0), < {good_threshold} -> bad (1)")
    good_n = (annot[score_col] >= good_threshold).sum()
    bad_n  = (annot[score_col] <  good_threshold).sum()
    print(f"  Distribution: {good_n} good, {bad_n} bad")

    rows = []
    for _, row in annot.iterrows():
        fname = str(row[fname_col]).strip()
        score = float(row[score_col])
        label = 0 if score >= good_threshold else 1
        vpath = os.path.join(video_dir, fname)
        if not os.path.isfile(vpath):
            candidates = glob.glob(os.path.join(video_dir, fname.split(".")[0] + ".*"))
            vpath = candidates[0] if candidates else None
        if not vpath:
            continue
        landmarker = make_landmarker()
        try:
            rows.extend(extract_video(vpath, label, landmarker))
        finally:
            landmarker.close()
    return rows


# ──────────────────────────── AUGMENTATION ────────────────────────────
def horizontal_flip(row):
    new = dict(row)
    for l, r in [
        ("left_knee_angle",   "right_knee_angle"),
        ("left_hip_angle",    "right_hip_angle"),
        ("left_ankle_angle",  "right_ankle_angle"),
        ("left_knee_lateral", "right_knee_lateral"),
    ]:
        new[l], new[r] = row[r], row[l]
    return new


def jitter_row(row, std=0.02):
    new = dict(row)
    for col in FEATURE_COLS:
        v = row[col]
        new[col] = v + np.random.normal(0, std * (abs(v) + 1.0))
    return new


def time_warp(rows, factor):
    n = len(rows)
    if n < 2:
        return list(rows)
    new_n = max(2, int(round(n * factor)))
    idx   = np.linspace(0, n - 1, new_n).astype(int)
    return [dict(rows[i]) for i in idx]


def augment(df, tag=""):
    augmented = []
    for video, group in df.groupby("video_file"):
        rows = group.to_dict("records")
        augmented.extend(rows)                                            # original
        augmented.extend([horizontal_flip(r) for r in rows])             # flip
        for _ in range(5):
            augmented.extend([jitter_row(r) for r in rows])              # 5x jitter
        for _ in range(5):
            augmented.extend([jitter_row(horizontal_flip(r)) for r in rows])  # 5x flip+jitter
        augmented.extend(time_warp(rows, 1.15))                          # slow warp
        augmented.extend(time_warp(rows, 0.85))                          # fast warp
        augmented.extend([jitter_row(r) for r in time_warp(rows, 1.15)])  # slow warp+jitter
    aug_df = pd.DataFrame(augmented)
    mult = len(aug_df) / max(1, len(df))
    if tag:
        print(f"  [{tag}] {len(df):,} raw -> {len(aug_df):,} augmented (x{mult:.1f})")
    return aug_df


# ──────────────────────────── MAIN ────────────────────────────
def main():
    parts = []   # list of DataFrames to merge

    # ── Source A: user videos ──────────────────────────────────
    print("=" * 70)
    print("Step 1A: User videos — Squat/good & Squat/bad")
    print("=" * 70)
    user_rows = (
        extract_folder(GOOD_DIR, label=0, name_tag="user-good") +
        extract_folder(BAD_DIR,  label=1, name_tag="user-bad")
    )
    user_df = pd.DataFrame(user_rows)
    print(f"\nUser raw frames: {len(user_df):,}  "
          f"(good={( user_df['label']==0).sum():,}, bad={(user_df['label']==1).sum():,})")
    user_df.to_csv(f"{OUT_DIR}/user_features_raw.csv", index=False)
    if len(user_df) == 0:
        print("ERROR: no user frames extracted.")
        sys.exit(1)
    user_aug_df = augment(user_df, "user")
    user_aug_df.to_csv(f"{OUT_DIR}/user_features_augmented.csv", index=False)
    parts.append(user_aug_df)

    # ── Source B: workout demo videos (good form) ──────────────
    print("\n" + "=" * 70)
    print("Step 1B: Workout demo squat videos (label=0, good form)")
    print("=" * 70)
    demo_aug_df = None
    if os.path.isdir(WORKOUT_SQUAT_DIR):
        demo_rows = extract_folder(WORKOUT_SQUAT_DIR, label=0, name_tag="workout-demo")
        if demo_rows:
            demo_df = pd.DataFrame(demo_rows)
            print(f"\nWorkout demo raw frames: {len(demo_df):,}")
            demo_df.to_csv(f"{OUT_DIR}/workout_demo_raw.csv", index=False)
            demo_aug_df = augment(demo_df, "workout-demo")
            demo_aug_df.to_csv(f"{OUT_DIR}/workout_demo_augmented.csv", index=False)
            parts.append(demo_aug_df)
        else:
            print("  No frames detected in workout demo videos.")
    else:
        print(f"  SKIP: {WORKOUT_SQUAT_DIR} not found.")

    # ── Source C: Kaggle pose CSV ──────────────────────────────
    print("\n" + "=" * 70)
    print("Step 1C: Kaggle squat pose CSV")
    print("=" * 70)
    kaggle_df = pd.read_csv(KAGGLE_CSV)
    kaggle_df["label"] = kaggle_df["label"].apply(lambda x: 0 if x == 0 else 1)
    print(f"Kaggle: {len(kaggle_df):,} rows  "
          f"(good={(kaggle_df['label']==0).sum():,}, bad={(kaggle_df['label']==1).sum():,})")
    parts.append(kaggle_df)

    # ── Source D: Fitness-AQA ──────────────────────────────────
    print("\n" + "=" * 70)
    print("Step 1D: Fitness-AQA dataset")
    print("=" * 70)
    faqa_aug_df = None
    if FAQA_ENABLED:
        faqa_rows = extract_fitness_aqa(FAQA_VIDEO_DIR, FAQA_ANNOT_CSV, FAQA_GOOD_THRESHOLD)
        if faqa_rows:
            faqa_df = pd.DataFrame(faqa_rows)
            print(f"\nFitness-AQA raw frames: {len(faqa_df):,}  "
                  f"(good={(faqa_df['label']==0).sum():,}, bad={(faqa_df['label']==1).sum():,})")
            faqa_df.to_csv(f"{OUT_DIR}/faqa_features_raw.csv", index=False)
            faqa_aug_df = augment(faqa_df, "fitness-aqa")
            faqa_aug_df.to_csv(f"{OUT_DIR}/faqa_features_augmented.csv", index=False)
            parts.append(faqa_aug_df)
    else:
        print(f"  SKIP — place dataset at:")
        print(f"    videos:      {FAQA_VIDEO_DIR}")
        print(f"    annotations: {FAQA_ANNOT_CSV}  (columns: filename, quality_score)")

    # ── Merge ─────────────────────────────────────────────────
    print("\n" + "=" * 70)
    print("Step 2: Merge all sources")
    print("=" * 70)
    cols     = FEATURE_COLS + ["label"]
    combined = pd.concat([df[cols] for df in parts], ignore_index=True)
    print(f"Combined total: {len(combined):,}")
    print(f"  good (0): {(combined['label']==0).sum():,}")
    print(f"  bad  (1): {(combined['label']==1).sum():,}")

    # ── Normalize ─────────────────────────────────────────────
    print("\n" + "=" * 70)
    print("Step 3: Min-max normalization")
    print("=" * 70)
    scaler = MinMaxScaler()
    combined[FEATURE_COLS] = scaler.fit_transform(combined[FEATURE_COLS])
    combined.to_csv(f"{OUT_DIR}/combined_dataset.csv", index=False)
    joblib.dump(scaler, SCALER_PATH)
    print(f"Scaler saved: {SCALER_PATH}")

    # ── Train ─────────────────────────────────────────────────
    print("\n" + "=" * 70)
    print("Step 4: Train MLP (good=0 vs bad=1)")
    print("=" * 70)
    X = combined[FEATURE_COLS].to_numpy(dtype=np.float32)
    y = combined["label"].to_numpy(dtype=np.int32)

    X_train, X_val, y_train, y_val = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=42
    )
    print(f"Train: {len(X_train):,}  |  Val: {len(X_val):,}")

    model = Sequential([
        Input(shape=(len(FEATURE_COLS),)),
        Dense(128, activation="relu"),
        Dropout(0.3),
        Dense(64, activation="relu"),
        Dropout(0.2),
        Dense(32, activation="relu"),
        Dropout(0.15),
        Dense(1, activation="sigmoid"),
    ])
    model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])
    model.summary(print_fn=print)

    es = EarlyStopping(patience=10, restore_best_weights=True, monitor="val_accuracy")
    model.fit(
        X_train, y_train,
        validation_data=(X_val, y_val),
        epochs=80, batch_size=256, callbacks=[es], verbose=2,
    )

    val_loss, val_acc = model.evaluate(X_val, y_val, verbose=0)
    print(f"\n=== Results ===")
    print(f"Validation accuracy: {val_acc:.4f}  |  loss: {val_loss:.4f}")
    y_pred = (model.predict(X_val, verbose=0).flatten() > 0.5).astype(int)
    print(classification_report(y_val, y_pred, target_names=["good", "bad"], digits=4))
    print("Confusion matrix:")
    print(confusion_matrix(y_val, y_pred))

    # ── Save ──────────────────────────────────────────────────
    model.save(MODEL_PATH)
    print(f"\nModel saved:  {MODEL_PATH}")
    print(f"Scaler saved: {SCALER_PATH}")

    # ── Summary ───────────────────────────────────────────────
    print("\n" + "=" * 70)
    print("PIPELINE COMPLETE — v2")
    print("=" * 70)
    print(f"  A) User videos:        {len(user_aug_df):>10,}")
    if demo_aug_df is not None:
        print(f"  B) Workout demos:      {len(demo_aug_df):>10,}")
    print(f"  C) Kaggle CSV:         {len(kaggle_df):>10,}")
    if faqa_aug_df is not None:
        print(f"  D) Fitness-AQA:        {len(faqa_aug_df):>10,}")
    print(f"  ─────────────────────────────────")
    print(f"  Combined total:        {len(combined):>10,}")
    print(f"  Validation accuracy:   {val_acc:.4f}")


if __name__ == "__main__":
    main()
