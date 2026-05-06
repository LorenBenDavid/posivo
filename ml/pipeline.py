#!/usr/bin/env python3
"""Posivo — full squat training pipeline.

Steps:
  2) MediaPipe pose extraction from user videos in Squat/good and Squat/bad
  3) Normalize landmarks (hip-origin, torso-length scale) during extraction;
     min-max scale features to [0,1] AFTER merging with Kaggle (consistent scale)
  4) Augment user samples ~15x (flip, jitter, flip+jitter, time-warp)
  5) Merge with Kaggle CSV (label 0 -> 0, labels 1-5 -> 1)
  6) Train binary classifier (good=0, bad=1)
  7) Save model to ml/model/squat_model.h5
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

ROOT = "/Users/lorenbendavid/Desktop/posivo"
GOOD_DIR = f"{ROOT}/Squat/good"
BAD_DIR = f"{ROOT}/Squat/bad"
KAGGLE_CSV = f"{ROOT}/Data_Sets/kaggle/squat_pose/squat_dataset/squat_features_augmented.csv"
ML_DIR = f"{ROOT}/ml"
OUT_DIR = f"{ML_DIR}/outputs"
MODEL_DIR = f"{ML_DIR}/model"
MODEL_PATH = f"{MODEL_DIR}/squat_model.h5"
SCALER_PATH = f"{MODEL_DIR}/scaler.pkl"
POSE_TASK = f"{ML_DIR}/models/pose_landmarker_lite.task"

os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(MODEL_DIR, exist_ok=True)

FEATURE_COLS = [
    "left_knee_angle", "right_knee_angle",
    "left_hip_angle", "right_hip_angle",
    "left_ankle_angle", "right_ankle_angle",
    "spine_angle", "torso_lean", "hip_depth",
    "left_knee_lateral", "right_knee_lateral",
    "symmetry_score",
]

# BlazePose 33-landmark indices (same in legacy and Tasks API)
LEFT_SHOULDER, RIGHT_SHOULDER = 11, 12
LEFT_HIP, RIGHT_HIP = 23, 24
LEFT_KNEE, RIGHT_KNEE = 25, 26
LEFT_ANKLE, RIGHT_ANKLE = 27, 28
LEFT_FOOT_INDEX, RIGHT_FOOT_INDEX = 31, 32

np.random.seed(42)
tf.random.set_seed(42)


def angle3(a, b, c):
    a, b, c = np.asarray(a), np.asarray(b), np.asarray(c)
    v1 = a - b
    v2 = c - b
    cos = np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2) + 1e-8)
    return float(np.degrees(np.arccos(np.clip(cos, -1.0, 1.0))))


def normalize_landmarks(lm_array):
    """Translate hip midpoint to origin, scale by torso length."""
    hip_mid = (lm_array[LEFT_HIP] + lm_array[RIGHT_HIP]) / 2
    sh_mid = (lm_array[LEFT_SHOULDER] + lm_array[RIGHT_SHOULDER]) / 2
    torso_len = float(np.linalg.norm(sh_mid - hip_mid)) + 1e-8
    return (lm_array - hip_mid) / torso_len


def lateral_deviation(hip, knee, ankle):
    """Perpendicular distance from knee to line hip-ankle (xy plane)."""
    h, k, a = hip[:2], knee[:2], ankle[:2]
    v = a - h
    denom = np.dot(v, v) + 1e-8
    t = np.dot(k - h, v) / denom
    proj = h + t * v
    return float(np.linalg.norm(k - proj))


def compute_features(lm):
    """lm: (33, 3), already hip-centered + torso-scaled."""
    lka = angle3(lm[LEFT_HIP], lm[LEFT_KNEE], lm[LEFT_ANKLE])
    rka = angle3(lm[RIGHT_HIP], lm[RIGHT_KNEE], lm[RIGHT_ANKLE])
    lha = angle3(lm[LEFT_SHOULDER], lm[LEFT_HIP], lm[LEFT_KNEE])
    rha = angle3(lm[RIGHT_SHOULDER], lm[RIGHT_HIP], lm[RIGHT_KNEE])
    laa = angle3(lm[LEFT_KNEE], lm[LEFT_ANKLE], lm[LEFT_FOOT_INDEX])
    raa = angle3(lm[RIGHT_KNEE], lm[RIGHT_ANKLE], lm[RIGHT_FOOT_INDEX])

    hip_mid = (lm[LEFT_HIP] + lm[RIGHT_HIP]) / 2
    sh_mid = (lm[LEFT_SHOULDER] + lm[RIGHT_SHOULDER]) / 2
    torso_vec = sh_mid - hip_mid
    vertical = np.array([0.0, -1.0, 0.0])
    cos = np.dot(torso_vec, vertical) / (np.linalg.norm(torso_vec) + 1e-8)
    spine_angle = float(np.degrees(np.arccos(np.clip(cos, -1.0, 1.0))))
    torso_lean = abs(float(torso_vec[0]))
    hip_depth = float(hip_mid[1])

    l_lat = lateral_deviation(lm[LEFT_HIP], lm[LEFT_KNEE], lm[LEFT_ANKLE])
    r_lat = lateral_deviation(lm[RIGHT_HIP], lm[RIGHT_KNEE], lm[RIGHT_ANKLE])
    sym = abs(lka - rka) + abs(lha - rha) + abs(laa - raa)

    return {
        "left_knee_angle": lka, "right_knee_angle": rka,
        "left_hip_angle": lha, "right_hip_angle": rha,
        "left_ankle_angle": laa, "right_ankle_angle": raa,
        "spine_angle": spine_angle, "torso_lean": torso_lean, "hip_depth": hip_depth,
        "left_knee_lateral": l_lat, "right_knee_lateral": r_lat,
        "symmetry_score": sym,
    }


def make_landmarker():
    options = mp_vision.PoseLandmarkerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=POSE_TASK),
        running_mode=mp_vision.RunningMode.VIDEO,
        num_poses=1,
    )
    return mp_vision.PoseLandmarker.create_from_options(options)


def extract_video(video_path, label, landmarker, frame_skip=2):
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f"  WARN: cannot open {video_path}")
        return []
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    rows = []
    frame_idx = 0
    extracted = 0
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        if frame_idx % frame_skip == 0:
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
            ts_ms = int(round((frame_idx / fps) * 1000))
            result = landmarker.detect_for_video(mp_image, ts_ms)
            if result.pose_landmarks:
                lms = result.pose_landmarks[0]
                lm_array = np.array([[p.x, p.y, p.z] for p in lms])
                lm_norm = normalize_landmarks(lm_array)
                feats = compute_features(lm_norm)
                feats["video_file"] = os.path.basename(video_path)
                feats["frame"] = frame_idx
                feats["label"] = label
                rows.append(feats)
                extracted += 1
        frame_idx += 1
    cap.release()
    print(f"  {os.path.basename(video_path):60s}  frames={extracted}")
    return rows


def horizontal_flip(row):
    new = dict(row)
    pairs = [
        ("left_knee_angle", "right_knee_angle"),
        ("left_hip_angle", "right_hip_angle"),
        ("left_ankle_angle", "right_ankle_angle"),
        ("left_knee_lateral", "right_knee_lateral"),
    ]
    for l, r in pairs:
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
    idx = np.linspace(0, n - 1, new_n).astype(int)
    return [dict(rows[i]) for i in idx]


def augment(user_df):
    augmented = []
    for video, group in user_df.groupby("video_file"):
        rows = group.to_dict("records")
        # 1 original
        augmented.extend(rows)
        # 1 flipped
        augmented.extend([horizontal_flip(r) for r in rows])
        # 5 jitter
        for _ in range(5):
            augmented.extend([jitter_row(r) for r in rows])
        # 5 flip + jitter
        for _ in range(5):
            augmented.extend([jitter_row(horizontal_flip(r)) for r in rows])
        # 1 time-warp slow (+15%) + 1 time-warp fast (-15%)
        augmented.extend(time_warp(rows, 1.15))
        augmented.extend(time_warp(rows, 0.85))
        # 1 time-warp + jitter
        augmented.extend([jitter_row(r) for r in time_warp(rows, 1.15)])
    return pd.DataFrame(augmented)


def main():
    # =================== Step 2: extraction ===================
    print("=" * 70)
    print("Step 2: MediaPipe pose extraction")
    print("=" * 70)

    user_rows = []
    for label, dir_path, name in [(0, GOOD_DIR, "good"), (1, BAD_DIR, "bad")]:
        videos = []
        for ext in ("*.mp4", "*.MP4", "*.mov", "*.MOV"):
            videos.extend(glob.glob(os.path.join(dir_path, ext)))
        videos = sorted(set(videos))
        print(f"\n[{name}] {dir_path} -> {len(videos)} videos (label={label})")
        for v in videos:
            landmarker = make_landmarker()
            try:
                user_rows.extend(extract_video(v, label, landmarker))
            finally:
                landmarker.close()

    user_df = pd.DataFrame(user_rows)
    print(f"\nTotal user frames extracted: {len(user_df)}")
    print(f"  good (0): {(user_df['label']==0).sum()}")
    print(f"  bad  (1): {(user_df['label']==1).sum()}")
    user_df.to_csv(f"{OUT_DIR}/user_features_raw.csv", index=False)

    if len(user_df) == 0:
        print("ERROR: no user frames extracted")
        sys.exit(1)

    # =================== Step 4: augmentation ===================
    print("\n" + "=" * 70)
    print("Step 4: Augmentation x~15")
    print("=" * 70)
    user_aug_df = augment(user_df)
    mult = len(user_aug_df) / max(1, len(user_df))
    print(f"User samples: {len(user_df)} -> {len(user_aug_df)}  (x{mult:.1f})")
    print(f"  good (0): {(user_aug_df['label']==0).sum()}")
    print(f"  bad  (1): {(user_aug_df['label']==1).sum()}")
    user_aug_df.to_csv(f"{OUT_DIR}/user_features_augmented.csv", index=False)

    # =================== Step 5: merge with Kaggle ===================
    print("\n" + "=" * 70)
    print("Step 5: Merge with Kaggle CSV")
    print("=" * 70)
    kaggle_df = pd.read_csv(KAGGLE_CSV)
    print(f"Kaggle rows: {len(kaggle_df)}  (orig labels 0-5)")
    kaggle_df["label"] = kaggle_df["label"].apply(lambda x: 0 if x == 0 else 1)
    print(f"  after binary remap -> good (0): {(kaggle_df['label']==0).sum()}, "
          f"bad (1): {(kaggle_df['label']==1).sum()}")

    cols = FEATURE_COLS + ["label"]
    combined = pd.concat([user_aug_df[cols], kaggle_df[cols]], ignore_index=True)
    print(f"\nCombined: {len(combined)} samples")
    print(f"  good (0): {(combined['label']==0).sum()}")
    print(f"  bad  (1): {(combined['label']==1).sum()}")

    # =================== Step 3: min-max normalize on combined ===================
    print("\n" + "=" * 70)
    print("Step 3: Min-max normalization on combined dataset")
    print("=" * 70)
    scaler = MinMaxScaler()
    combined[FEATURE_COLS] = scaler.fit_transform(combined[FEATURE_COLS])
    combined.to_csv(f"{OUT_DIR}/combined_dataset.csv", index=False)
    joblib.dump(scaler, SCALER_PATH)
    print(f"Scaler saved: {SCALER_PATH}")

    # =================== Step 6: train ===================
    print("\n" + "=" * 70)
    print("Step 6: Train binary classifier (good=0 vs bad=1)")
    print("=" * 70)
    X = combined[FEATURE_COLS].to_numpy(dtype=np.float32)
    y = combined["label"].to_numpy(dtype=np.int32)

    X_train, X_val, y_train, y_val = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=42
    )
    print(f"Train: {len(X_train)}, Val: {len(X_val)}")

    model = Sequential([
        Input(shape=(len(FEATURE_COLS),)),
        Dense(64, activation="relu"),
        Dropout(0.3),
        Dense(32, activation="relu"),
        Dropout(0.2),
        Dense(1, activation="sigmoid"),
    ])
    model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])
    model.summary(print_fn=print)

    es = EarlyStopping(patience=8, restore_best_weights=True, monitor="val_accuracy")
    history = model.fit(
        X_train, y_train,
        validation_data=(X_val, y_val),
        epochs=60, batch_size=128, callbacks=[es], verbose=2,
    )

    val_loss, val_acc = model.evaluate(X_val, y_val, verbose=0)
    print(f"\n=== Final results ===")
    print(f"Overall validation accuracy: {val_acc:.4f}")
    print(f"Overall validation loss:     {val_loss:.4f}")

    y_pred = (model.predict(X_val, verbose=0).flatten() > 0.5).astype(int)
    print("\nClassification report:")
    print(classification_report(y_val, y_pred, target_names=["good", "bad"], digits=4))
    print("Confusion matrix [rows=true, cols=pred] (0=good, 1=bad):")
    cm = confusion_matrix(y_val, y_pred)
    print(cm)

    # =================== Step 7: save ===================
    model.save(MODEL_PATH)
    print(f"\nModel saved: {MODEL_PATH}")

    # Final summary
    print("\n" + "=" * 70)
    print("PIPELINE COMPLETE")
    print("=" * 70)
    print(f"User raw frames:        {len(user_df)}")
    print(f"User augmented samples: {len(user_aug_df)}")
    print(f"Kaggle samples:         {len(kaggle_df)}")
    print(f"Combined total:         {len(combined)}")
    print(f"Validation accuracy:    {val_acc:.4f}")


if __name__ == "__main__":
    main()
