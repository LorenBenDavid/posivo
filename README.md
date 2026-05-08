# Posivo

**An AI-powered powerlifting form coach.** Record a squat, get IPF-grounded feedback within seconds.

Posivo combines on-the-fly pose estimation, a binary form classifier trained on ~165K labeled frames, and Claude as a domain-specialist coach ("Coach Rex") that turns joint-angle data into actionable cues — what went wrong, why it matters, and how to fix it.

> Graduation project — React Native (Expo) frontend, FastAPI backend, MediaPipe + TensorFlow inference, Anthropic Claude for natural-language coaching.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                       React Native / Expo app                        │
│                                                                      │
│   capture  ──►  processing  ──►  result                              │
│   (pick      (POST /analyze     (renders Coach Rex feedback,         │
│    video)    + /coach-feedback)  IPF rule, 3 fixes)                  │
└──────────────────────┬───────────────────────────────────────────────┘
                       │ HTTP (LAN)
┌──────────────────────▼───────────────────────────────────────────────┐
│                         FastAPI backend                              │
│                                                                      │
│  POST /analyze         video → MediaPipe Pose → 12 features/frame    │
│                              → MinMax scaler → Keras MLP             │
│                              → verdict + feature means               │
│                                                                      │
│  POST /coach-feedback  verdict + angles → Claude (claude-opus-4-7)   │
│                              → structured JSON: errorName, IPF rule, │
│                                whatRexSaw, whyItMatters, 3 fixes     │
└──────────────────────────────────────────────────────────────────────┘
                       ▲
                       │ Auth + persistence
┌──────────────────────┴───────────────────────────────────────────────┐
│  Supabase  (auth, user_profiles, video_analyses, chat_messages, …)   │
└──────────────────────────────────────────────────────────────────────┘
```

---

## The model

|                                  |                                                                                                                                                     |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Task                             | Binary classification — `good_form` vs `bad_form`                                                                                                   |
| Inputs                           | 12 pose-derived features per frame (joint angles, lateral knee deviation, hip depth, torso lean, symmetry score)                                    |
| Architecture                     | 3-layer MLP (12 → 64 → 32 → 1, ReLU + dropout, sigmoid output)                                                                                      |
| Training data                    | ~165K samples — 117K augmented frames from user-recorded squats + 47K from a Kaggle squat-pose feature dataset (binary remap of its 6-class labels) |
| Augmentation (user samples only) | horizontal flip, gaussian jitter (σ=0.02), time warp ±15%, flip+jitter combinations — ~15× per video                                                |
| Validation accuracy              | **92.07%**                                                                                                                                          |
| Per-class                        | good — P 0.95 / R 0.92 / F1 0.94 · bad — P 0.87 / R 0.92 / F1 0.90                                                                                  |

The model only decides good vs. bad. The _specific_ error (knee cave, butt wink, forward lean, …) is diagnosed by Claude based on the feature means returned alongside the verdict.

---

## UI Design System

The app uses a custom **Dark Luxury AI** design language built entirely in React Native StyleSheet + `expo-linear-gradient` (no web frameworks).

| Token | Value | Used for |
|---|---|---|
| `bg` | `#060914` | Deep space background |
| `surface` | `#0D1225` | Cards & panels |
| `primary` | `#6366F1` | Indigo — primary actions, AI elements |
| `cyan` | `#22D3EE` | Data metrics, highlights |
| `gold` | `#F59E0B` | Streaks, achievements, PRs |
| `success` | `#10B981` | Completed states, good form |

Key patterns across every screen:
- **Gradient CTAs** — `LinearGradient` from `#818CF8 → #6366F1 → #4338CA`
- **Neon glow shadows** — `shadowColor: Colors.primary` with high `shadowOpacity`
- **Top-border accent cards** — 2px colored stripe on card top edge
- **Label → Title hierarchy** — uppercase tracking label above every section title
- **Lift color coding** — Squat = indigo, Deadlift = gold, Bench = green

---

## Tech stack

**App** — React Native 0.81, Expo 54, expo-router 6, TypeScript 5.9, Supabase JS client, expo-linear-gradient.
**Backend** — Python 3.11, FastAPI, uvicorn, MediaPipe Tasks (Pose Landmarker), TensorFlow 2.21, scikit-learn, Anthropic SDK.
**ML** — MediaPipe BlazePose (33-landmark), Keras Sequential MLP, MinMaxScaler.
**Infra** — Supabase (auth + Postgres + RLS).

---

## Repo layout

```
posivo/
├── app/                    Expo Router screens
│   ├── (auth)/             splash, sign-in, email
│   ├── (app)/(tabs)/       home, chat, progress, profile
│   ├── analysis/           capture → processing → result
│   ├── onboarding/
│   └── session/[id].tsx
├── src/
│   ├── components/         shared UI
│   ├── constants/          theme tokens
│   ├── hooks/              useAuth
│   ├── lib/                supabase client, analysisApi
│   └── types/
├── backend/
│   ├── main.py             FastAPI: /analyze, /coach-feedback, /health
│   ├── requirements.txt
│   └── README.md           backend-specific setup
├── ml/
│   ├── pipeline.py         end-to-end: extract → augment → merge → train → save
│   ├── model/
│   │   ├── squat_model.h5  trained Keras MLP
│   │   └── scaler.pkl      MinMaxScaler fitted on combined dataset
│   └── models/
│       └── pose_landmarker_lite.task   MediaPipe Pose model asset
├── supabase_schema.sql     full DB schema
├── supabase_rls_fix.sql    Row-Level Security policies
└── Posivo_PRD_v3_FINAL.md  Product requirements doc
```

`Squat/` (personal training videos) and `Data_Sets/` (Kaggle dataset) are intentionally excluded — clone the dataset yourself if you want to retrain.

---

## Setup

### Prerequisites

- Node.js 20+, npm
- Python 3.11 (`brew install python@3.11`)
- Xcode (for iOS simulator) or Android Studio
- A Supabase project — see [Supabase setup](#supabase) below
- An Anthropic API key — https://console.anthropic.com/settings/keys

### Clone + install

```bash
git clone https://github.com/LorenBenDavid/posivo.git
cd posivo
npm install
```

### Backend (Python)

Create the ML virtualenv (Python 3.11) and install deps:

```bash
/opt/homebrew/bin/python3.11 -m venv .venv-ml
.venv-ml/bin/pip install --upgrade pip
.venv-ml/bin/pip install -r backend/requirements.txt mediapipe opencv-python numpy pandas scikit-learn tensorflow joblib matplotlib
```

Add your Anthropic key to `backend/.env`:

```bash
cp backend/.env.example backend/.env
# edit backend/.env and replace sk-ant-... with your real key
```

### App env

Create `.env.local` in the project root:

```
EXPO_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
EXPO_PUBLIC_BACKEND_URL=http://127.0.0.1:8001
```

When running on a **physical device**, replace `127.0.0.1` with your Mac's LAN IP (`ipconfig getifaddr en0`).

### Supabase

Create a project at https://supabase.com, then in the SQL editor run:

1. `supabase_schema.sql` — creates `user_profiles`, `user_settings`, `programs`, `sessions`, `exercises`, `video_analyses`, `chat_messages`.
2. `supabase_rls_fix.sql` — applies Row-Level Security policies so users only see their own rows.

---

## Running

**Terminal 1 — backend:**

```bash
cd backend
../.venv-ml/bin/uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

`--host 0.0.0.0` makes it reachable from a phone on the same network.

Smoke-test from another shell:

```bash
curl http://127.0.0.1:8001/health
# {"ok":true,"model_loaded":true,"scaler_loaded":true}
```

**Terminal 2 — Expo:**

```bash
# First install the gradient library (required for the new UI)
npx expo install expo-linear-gradient expo-blur

npx expo start --clear
```

Open in iOS simulator (`i`) or scan the QR in Expo Go on your phone.

---

## Retraining the model

The trained `squat_model.h5` is already committed (~67 KB). To retrain on your own data:

1. Drop your videos into `Squat/good/` and `Squat/bad/`.
2. Download the [Kaggle squat-pose feature dataset](https://www.kaggle.com/datasets/elhamfayssal/squat-pose-dataset) into `Data_Sets/kaggle/squat_pose/squat_dataset/`.
3. Run:
   ```bash
   .venv-ml/bin/python ml/pipeline.py
   ```

The script extracts MediaPipe features from your videos, augments them ~15×, merges with the Kaggle CSV, fits a MinMaxScaler on the combined dataset, trains the MLP, and writes:

- `ml/model/squat_model.h5`
- `ml/model/scaler.pkl`
- `ml/outputs/{user_features_raw,user_features_augmented,combined_dataset}.csv`

Restart the backend to pick up the new model.

---

## Acknowledgments

- **Kaggle** — squat-pose feature dataset (synthetic augmentations of correct + 5 incorrect form classes) and the workout-fitness video dataset for general action context.
- **Google MediaPipe** — BlazePose / Pose Landmarker model.
- **Anthropic** — Claude (`claude-opus-4-7`) powers Coach Rex.
- **IPF** — Technical rulebook is the source of truth for form criteria.

---

## License

This is an academic graduation project. Code is shared for educational/demonstration purposes — please don't ship it as-is to production without proper auth hardening, model validation, and clinical review of any health-adjacent recommendations.
