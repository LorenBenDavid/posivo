# Posivo Backend

Local FastAPI service that runs MediaPipe pose extraction + the trained squat-form classifier, and proxies a Claude API call for Coach Rex feedback.

## Endpoints

| Method | Path              | Body                                           | Returns                                                                                                          |
|--------|-------------------|------------------------------------------------|------------------------------------------------------------------------------------------------------------------|
| GET    | `/health`         | —                                              | `{ ok, model_loaded, scaler_loaded }`                                                                            |
| POST   | `/analyze`        | multipart `video=<file>`                       | `{ status, confidence, bad_frame_pct, duration_sec, frames_total, frames_with_pose, feature_means, ... }`        |
| POST   | `/coach-feedback` | JSON `{ status, confidence, bad_frame_pct, feature_means }` | `{ errorName, classification, whatRexSaw, whyItMatters, fix1, fix2, fix3, ipfRule }`                              |

## Setup

Deps are already installed in `~/Desktop/posivo/.venv-ml`. To set the Anthropic key:

```bash
cp ~/Desktop/posivo/backend/.env.example ~/Desktop/posivo/backend/.env
# then open backend/.env and replace sk-ant-... with your real key
```

Get a key at https://console.anthropic.com/.

## Run

```bash
cd ~/Desktop/posivo/backend
~/Desktop/posivo/.venv-ml/bin/uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

`--host 0.0.0.0` makes it reachable from your phone on the same Wi-Fi.

## Wire the app to it

The app reads `EXPO_PUBLIC_BACKEND_URL` from `.env.local`. Default is `http://127.0.0.1:8001` (iOS simulator only).

For a physical device, find your Mac's LAN IP:

```bash
ipconfig getifaddr en0
```

Then add to `~/Desktop/posivo/.env.local`:

```
EXPO_PUBLIC_BACKEND_URL=http://<that IP>:8001
```

Restart the Expo dev server after changing `.env.local`.

## Quick test from the command line

```bash
# health
curl http://127.0.0.1:8001/health

# analyze a video
curl -X POST http://127.0.0.1:8001/analyze \
  -F video=@/Users/lorenbendavid/Desktop/posivo/Squat/good/bad-s.mp4

# coach-feedback (paste real feature_means from /analyze)
curl -X POST http://127.0.0.1:8001/coach-feedback \
  -H 'Content-Type: application/json' \
  -d '{
    "status": "BAD_FORM",
    "confidence": 0.84,
    "bad_frame_pct": 0.84,
    "feature_means": {
      "left_knee_angle": 95.2, "right_knee_angle": 96.1,
      "left_hip_angle": 82.3, "right_hip_angle": 83.0,
      "left_ankle_angle": 75.0, "right_ankle_angle": 74.8,
      "spine_angle": 55.0, "torso_lean": 0.32, "hip_depth": 0.95,
      "left_knee_lateral": 0.18, "right_knee_lateral": 0.20,
      "symmetry_score": 8.0
    }
  }'
```

## Notes

- First request after boot is slow (~5s extra) — model + MediaPipe are loaded lazily in the lifespan.
- The model runs on CPU. Each video takes 2-10 seconds depending on length and CPU.
- `frame_skip=2` in `extract_video()` halves the workload (every 2nd frame). Tune in `main.py` if needed.
