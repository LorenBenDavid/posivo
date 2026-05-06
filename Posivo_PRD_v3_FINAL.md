# POSIVO — AI-Powered Powerlifting Coach
## Product Requirements Document (PRD)
### Version 3.0 — FINAL | Graduation Project | April 2025

> **Language:** English only | **Pricing:** Free | **AI Coach:** Coach Rex | **Inference:** Server-side

---

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [Product Decisions Log](#2-product-decisions-log)
3. [Goals & Scope](#3-goals--scope)
4. [Target Users](#4-target-users)
5. [Authentication & Onboarding](#5-authentication--onboarding)
6. [Coach Rex — AI Training Program System](#6-coach-rex--ai-training-program-system)
7. [AI Form Analysis — Squat](#7-ai-form-analysis--squat)
8. [User Video History](#8-user-video-history)
9. [Dataset Contribution — User Opt-In](#9-dataset-contribution--user-opt-in)
10. [Coaching Chat with Coach Rex](#10-coaching-chat-with-coach-rex)
11. [Admin Dataset Management Panel](#11-admin-dataset-management-panel)
12. [Technical Architecture](#12-technical-architecture)
13. [Main User Flows](#13-main-user-flows)
14. [Screens & Design System](#14-screens--design-system)
15. [Security & Privacy](#15-security--privacy)
16. [Risks & Mitigation](#16-risks--mitigation)
17. [Non-Functional Requirements](#17-non-functional-requirements)
18. [Glossary](#18-glossary)

---

## 1. Executive Summary

Posivo is a **free mobile AI fitness coaching application** built exclusively for powerlifting athletes. Available in **English only** for iOS and Android. It combines two core systems:

- **AI Form Analysis** — users upload squat videos which are analyzed **server-side** by a fine-tuned LSTM neural network built on MediaPipe Pose landmarks. The model classifies technique quality, confirms the exercise is a squat, and returns corrective feedback grounded in **IPF (International Powerlifting Federation) rules**.

- **AI Coach "Rex"** — a professional powerlifting AI coach (powered by **Claude claude-sonnet-4**) that generates fully personalized weekly training programs, adapts them week-over-week based on RPE data, and manages complete block periodization cycles including peaking, deload, and PR weeks.

The app is **entirely free at launch**. All core features are available to all users with no paywalls or feature tiers.

Coach Rex has a fixed default name but **users may rename him** in Settings to any name they prefer. This personalization is cosmetic and does not affect functionality.

---

## 2. Product Decisions Log

All decisions below are **finalized** and must be treated as requirements, not assumptions.

| Decision Area | Decision | Rationale |
|---|---|---|
| Language | English only | Single locale reduces complexity; target audience is global powerlifting community |
| Pricing Model | 100% free at launch | Maximize user adoption; no feature gates or paywalls |
| AI Inference Location | Server-side only (not on-device) | Model too large for mobile; consistent performance across all devices; easier updates |
| Coach Identity | AI coach named "Coach Rex" by default | Persona increases engagement and trust; name is user-customizable in Settings |
| Coach Name Customization | User can rename Coach Rex in Settings | Cosmetic only; underlying model and behavior unchanged |
| Dataset Consent | Users may opt-in to contribute squat videos to training dataset | Grows dataset over time; requires explicit consent flow with clear explanation |
| Release Date | No fixed date — ship when ready | Quality over deadline; graduation project pace |

---

## 3. Goals & Scope

### 3.1 Primary Goals
- Deliver accurate squat form analysis using server-side LSTM inference on MediaPipe Pose data
- Generate and adapt personalized weekly powerlifting programs via AI Coach Rex
- Enforce sequential session unlocking tied to real-time RPE logging
- Implement full professional block periodization: accumulation, intensification, peaking, deload, PR week
- Provide an interactive coaching chat with full athlete context
- Allow users to build a private video history of their squat analyses
- Allow users to opt-in to contribute videos to the training dataset

### 3.2 MVP Scope (Phase 1 — Launch)
- Registration, authentication, and animated onboarding questionnaire
- AI-generated Week 1 training program (Coach Rex)
- Sequential session unlock: Session N+1 unlocks only when Session N is fully completed
- Live session logging: sets, reps, weight, per-exercise RPE
- Squat form analysis: video upload, server-side LSTM, IPF-grounded feedback
- Non-squat rejection gate with clear user message
- Weekly program regeneration based on RPE history (Coach Rex)
- Interactive chat with Coach Rex — full context-aware responses
- Private user video history with save, view, and delete
- Dataset opt-in consent flow
- Coach name customization in Settings
- Admin-only dataset management panel (web, separate from main app)

### 3.3 Out of Scope — Phase 1
- Deadlift and bench press video analysis (Phase 2)
- Live camera real-time analysis (Phase 2)
- On-device ML inference
- Social / community features
- Paid tiers or subscription
- Wearable device integration
- Multiple languages / RTL layout

---

## 4. Target Users

| User Type | Description | Primary Needs |
|---|---|---|
| Beginner | 0-6 months powerlifting. May not know IPF rules. | Safe loads, form guidance, clear simple feedback, motivation |
| Intermediate | 6 months to 2 years. Trains regularly. | Progressive overload, technique refinement, block structure |
| Advanced | 2+ years. Competition-oriented. | Peaking cycles, PR attempts, specific error detection, detailed feedback |
| Admin / Creator | App developer only. No app UI access. | Upload and manage labeled training dataset videos via private web panel |

---

## 5. Authentication & Onboarding

### 5.1 Authentication Methods
- Email + password (manual registration with email verification)
- Phone number with SMS OTP (6-digit code, 5-minute expiry)
- Sign in with Apple (required for iOS App Store compliance)
- Sign in with Google (OAuth 2.0)
- Sign in with Microsoft (OAuth 2.0)

> ⚠️ All auth is handled by **Supabase Auth**. JWT access tokens expire in 15 minutes; refresh tokens expire in 7 days. Tokens stored in device **secure keychain** — never in AsyncStorage.

### 5.2 Onboarding Questionnaire

First-time users complete a step-by-step animated questionnaire. Each question is on its own screen with a progress bar at the top. Transitions are smooth (slide animation). The user can go back to previous steps. All data is submitted together at the end.

| Step | Field | Input Type | Validation |
|---|---|---|---|
| 1 | First Name | Text | Required, 2-50 chars, letters only |
| 2 | Last Name | Text | Required, 2-50 chars, letters only |
| 3 | Gender | Single select | Male / Female / Non-binary / Prefer not to say |
| 4 | Age | Number | Integer, 13-80 |
| 5 | Body Weight | Number + kg label | Decimal, 30.0-250.0 kg |
| 6 | Height | Number + cm label | Integer, 100-250 cm |
| 7 | Experience Level | Single select with descriptions | Beginner / Intermediate / Advanced |
| 8 | Training Days / Week | Segmented control | 2 / 3 / 4 / 5 |
| 9 | Training Goal | Single select with icons | Strength / Hypertrophy / Neutral |
| 10 | Focus Lifts | Multi-select (min 1 required) | Squat / Deadlift / Bench Press |

### 5.3 Post-Onboarding Flow
- Data is stored in `user_profiles` table
- Immediately after submission, the app calls the Program Generation API
- Loading screen shown: animated barbell + *"Coach Rex is building your program..."*
- User lands on Home Dashboard with Week 1 ready and Session 1 unlocked
- A one-time tutorial overlay explains the sequential session unlock system
- Onboarding data can be edited later in Profile > Settings (triggers prompt: *"Regenerate your program based on new data?"*)

---

## 6. Coach Rex — AI Training Program System

### 6.1 Who Is Coach Rex

Coach Rex is the AI persona of the app's coaching engine, powered by the **Claude claude-sonnet-4 API**. He is positioned as a senior professional powerlifting coach with deep expertise in IPF-standard programming, RPE-based autoregulation, block periodization, and injury management.

The LLM is given a detailed system prompt that defines Rex's coaching philosophy, programming rules, tone, and output format. **All program decisions** — exercise selection, sets, reps, weight, accessories, block transitions — are made by Rex, not by hardcoded rules.

Rex's default name is **"Coach Rex"**. The user may rename him at any time in **Settings > Coach Name**. This name is displayed in the chat header, program screens, and notifications. The underlying model and behavior are unchanged. The system prompt is dynamically updated with the current coach name on every API call.

### 6.2 Rex's Coaching Principles (System Prompt Summary)
- Week 1 always starts at RPE 6-7 (conservative baseline) regardless of experience level
- Each session = 1 main lift (squat, deadlift, or bench) + 3-4 targeted accessories
- Accessories are chosen to address the specific muscular weaknesses of the main lift
- Progressive overload is applied based on previous week RPE data — Rex analyzes each exercise individually
- Block periodization follows a 12-week macro-cycle (accumulation → intensification → peaking → deload → PR week)
- After PR week, Rex starts a new cycle at a slightly higher baseline
- Rex **never increases weight by more than 10% week-over-week** (hard safety limit)
- Rex **never skips a deload** unless RPE data consistently shows the athlete is underrecovering
- Rex adjusts the program when injury is reported in chat — removes affected exercises, adds safe alternatives

### 6.3 Initial Program Generation
Triggered immediately after onboarding completion. Rex receives the full user profile as a structured prompt and returns a JSON training plan for Week 1.

- Number of sessions = number of training days selected (2, 3, 4, or 5)
- Sessions distributed across the week with at least 1 rest day between sessions (Rex decides the layout)
- If user chose only one focus lift (e.g., squat only): all sessions center on squat + squat accessories
- If multiple focus lifts: Rex distributes them across sessions (e.g., Day 1: Squat, Day 2: Bench, Day 3: Deadlift for a 3-day program)
- All output is structured JSON consumed by the Training Program Service

### 6.4 Session Structure

| Slot | Type | Decided By | Example (Squat Day, Beginner) |
|---|---|---|---|
| Main Lift | Squat / Deadlift / Bench | Coach Rex | Back Squat: 4 sets x 5 reps @ 60kg, target RPE 6-7 |
| Accessory 1 | Primary muscle group | Coach Rex | Romanian Deadlift: 3 sets x 8 reps @ 50kg |
| Accessory 2 | Supporting muscles | Coach Rex | Leg Press: 3 sets x 10 reps @ 80kg |
| Accessory 3 | Weak point / stability | Coach Rex | Bulgarian Split Squat: 3 x 8 each leg |
| Accessory 4 (optional) | Core / mobility | Coach Rex | Weighted Plank: 3 x 30 sec |

### 6.5 Sequential Session Unlock — Core UX Rule

> ⚠️ **This rule is fundamental and must be enforced at both the API and UI levels.**

- When a new week is generated, **ONLY Session 1** is in `AVAILABLE` state
- Sessions 2 through N are all in `LOCKED` state — dimmed cards with a lock icon, no interaction
- Session N becomes `AVAILABLE` only when Session N-1 reaches `COMPLETED` status
- **`COMPLETED`** = all exercises logged (actual sets, reps, weight entered) **AND** per-exercise RPE submitted
- Partial session data is saved (user can pause and return), but unlock only triggers on **full completion**
- `SKIPPED` sessions also trigger unlock of the next session
- **This rule is enforced server-side — not just in the UI. There is no bypass.**

### 6.6 Session State Machine

| State | Trigger | UI Appearance | Next Transition |
|---|---|---|---|
| `LOCKED` | Default for sessions 2+ | Dimmed card, lock icon, no tap | Previous session → COMPLETED |
| `AVAILABLE` | Previous session COMPLETED or SKIPPED | Active card, "Start Session" CTA | User taps Start |
| `IN_PROGRESS` | User starts session | Active card, "Continue" CTA, progress ring | User completes all exercises + RPE |
| `COMPLETED` | All exercises + RPE logged | Green card, checkmark, "View Summary" | Final state |
| `SKIPPED` | User taps "Skip Session" with reason | Gray card, "Skipped" label | Final state; unlocks next session |

### 6.7 Live Session Logging
- Each exercise card shows: planned sets, reps, and weight
- User taps each set to enter **actual weight used** and **reps completed**
- If actual values differ from plan, actual values are saved (planned values preserved for comparison)
- After completing all sets of an exercise, user logs **RPE for that exercise** (1-11 slider with label descriptions)
- For **squat exercises only**: an "Analyze Form" button appears below the exercise card
- User works through exercises in order (order is fixed by Rex, cannot be reordered)
- After all exercises logged: "Complete Session" button activates
- Tapping "Complete Session" opens a confirmation dialog, then marks session `COMPLETED`
- Session summary screen shown: total volume, average RPE, any form analysis result
- Next session card animates from `LOCKED` to `AVAILABLE`

### 6.8 RPE Scale Reference

| RPE | Subjective Effort | Reps Left in Reserve | Rex's Interpretation |
|---|---|---|---|
| 1-3 | Very easy, warm-up | 7+ reps | Far too light — significant increase next week |
| 4-5 | Moderate, comfortable | 4-6 reps | Too easy — increase load or volume |
| 6-7 | Challenging, controlled | 2-3 reps | **Target zone (Week 1 baseline)** — small progression |
| 8 | Hard | 1-2 reps | Good working weight — maintain or add 2.5kg |
| 9 | Near max | 1 rep | Heavy — maintain weight, assess recovery |
| 10 | Maximum effort | 0 reps | At limit — reduce volume next week |
| 11 | **Failure** | Rep not completed | Failed — reduce weight 10%, flag in chat |

### 6.9 Weekly Adaptation Logic

When all sessions in a week reach `COMPLETED` or `SKIPPED`, the "Generate Next Week" button activates. Coach Rex receives:
- Full previous week: planned vs actual sets, reps, weight per exercise
- All RPE scores logged (per exercise, per session)
- Current block type and week number
- User's experience level
- Any substitutions or injury notes from chat this week

Rex applies **per-exercise** adaptation:

| Average Exercise RPE | Rex's Adaptation |
|---|---|
| 1-4 (far too easy) | Increase weight 7-10% OR add 1 set OR add 2 reps |
| 5-6 (slightly easy) | Increase weight 3-5% |
| 6-7 (target zone) | Increase weight 2.5kg (standard linear progression) |
| 7-8 (on track) | Maintain weight — consistency and technique focus |
| 8-9 (hard) | Maintain weight, reduce volume by 1 set if needed |
| 9-10 (near failure) | Reduce weight 5%, prioritize technique over load |
| 11 (failure) | Reduce weight 10%, flag exercise in chat, recommend form review |

### 6.10 Block Periodization — 12-Week Macro-Cycle

| Block | Weeks | Primary Focus | Target RPE | Rep Ranges | Volume |
|---|---|---|---|---|---|
| Accumulation | 1-4 | Hypertrophy, volume, technique building | 6-7 | 5-10 reps | High (4-5 sets) |
| Intensification | 5-8 | Strength, heavier loads, lower volume | 7-8 | 3-6 reps | Medium (3-4 sets) |
| Peaking | 9-10 | Specificity, competition simulation | 8-9 | 1-3 reps | Low (3 sets) |
| Deload | 11 | Recovery, movement quality, reduced load | 4-5 | 5 reps @ 60% | Very Low (3 sets) |
| PR Week | 12 | 1RM attempts, personal record breaking | 10-11 | 1-3 rep max attempts | Minimal |

- Rex announces block transitions in chat: *"Great work on Accumulation! This week we enter Intensification — weights go up, reps come down."*
- After PR Week, Rex starts a new Accumulation block with updated baseline weights from PR results
- If RPE data suggests overtraining during any block, Rex can insert an early deload

### 6.11 Injury & Absence Handling

| Scenario | Rex's Response |
|---|---|
| User reports pain in chat | Rex removes exercises affecting that body part, suggests pain-free alternatives |
| User reports injury in chat | Rex rebuilds remaining sessions around the injury, advises consulting a physiotherapist |
| 1-2 sessions skipped | Rex continues program conservatively; next week at lower intensity |
| 3+ consecutive sessions skipped | Rex sends check-in: *"I noticed you missed a few sessions. Everything OK? Let me know if you need to adjust your program."* |
| 2+ weeks absent | Rex recommends restarting current block from Week 1 at 80% of previous weights |

---

## 7. AI Form Analysis — Squat

### 7.1 User-Facing Flow
1. During a session, user sees "Analyze Form" button on the squat exercise card
2. Tap opens a bottom sheet: setup tips + two options: "Upload from Gallery" / "Record Now"
3. Client-side validation runs before upload (duration, size, format)
4. Upload starts with chunked protocol and a progress bar
5. Processing screen: animated skeleton + *"Coach Rex is analyzing your squat..."*
6. Result screen appears (see Section 7.5)
7. Result is automatically saved to "My Videos" history
8. Optional: dataset consent prompt appears **once** — *"Help improve Posivo by sharing this video with our training team?"* (Yes / No / Never ask again)

### 7.2 Video Requirements

| Parameter | Requirement | Enforcement |
|---|---|---|
| Minimum duration | **5 seconds** | Client-side before upload |
| Maximum duration | 60 seconds | Client-side before upload |
| Maximum file size | 200 MB | Client-side before upload |
| Accepted formats | MP4, MOV, AVI | Client-side MIME check |
| Orientation | Portrait or landscape both accepted | MediaPipe handles both |
| Recommended framing | Full body visible, side or 45-degree angle | Shown as tip; not enforced |
| Lighting | Well-lit environment recommended | Shown as tip; enforced via quality gate post-upload |

### 7.3 Dataset & Model Strategy

#### 7.3.1 Dataset Construction

> ⚠️ Automated YouTube scraping is explicitly prohibited by YouTube's Terms of Service and will **NOT** be used.

Dataset sources:
- **Source 1 — InfiniteForm Dataset**: publicly available fitness movement dataset specifically designed for human pose classification. Used as the primary base.
- **Source 2 — Manual YouTube downloads**: curated coaching and tutorial videos downloaded manually (not automated). Reviewed and labeled by the developer before inclusion.
- **Source 3 — Developer-recorded videos**: videos recorded independently by the app creator showing correct and incorrect squat technique across multiple body types and camera angles.
- **Source 4 — Augmentation**: all clips undergo horizontal flip, brightness variation (+/- 20%), and playback speed variation (+/- 15%) to multiply effective dataset size.
- **Source 5 — User opt-in contributions**: users who consent have their analysis videos added to a staging bucket for developer review before inclusion.

#### 7.3.2 Label Classes (7 Classes)

| Class Label | Description | IPF Rule Violated | Target Clips |
|---|---|---|---|
| `squat_good` | Full depth, neutral spine, knees tracking over toes, flat feet, controlled ascent | None (compliant) | 300+ |
| `squat_bad_knee_cave` | Knee valgus: knees collapse inward during descent or ascent | Knee alignment | 100+ |
| `squat_bad_butt_wink` | Excessive lumbar flexion (posterior pelvic tilt) at the bottom | Spine position | 100+ |
| `squat_bad_forward_lean` | Excessive torso lean forward, bar path deviates, risk of tip-over | Bar control | 100+ |
| `squat_bad_shallow_depth` | Hip crease does not go below top of knee — fails IPF depth standard | Depth rule | 100+ |
| `squat_bad_heel_rise` | One or both heels leave the floor during the lift | Foot position | 100+ |
| `not_squat` | Any exercise that is not a squat: deadlift, lunge, press, empty frame, etc. | N/A (negative class) | 200+ |

#### 7.3.3 Recommended Base Model for Fine-Tuning

- **Pose Backbone**: MediaPipe Pose Landmarker (BlazePose GHUM Heavy) — extracts 33 3D landmarks per frame. This backbone does **NOT** need to be retrained.
- **Classifier**: a custom LSTM network trained on the landmark sequences extracted by BlazePose. **Only the LSTM is trained/fine-tuned.**
- **Starting checkpoint**: if a publicly available LSTM trained on fitness landmark data exists (e.g., PoseFormer), use it as a starting checkpoint and fine-tune on the Posivo dataset. Reduces required dataset size by ~50-60%.
- **Target validation accuracy**: > 85% across all 7 classes. Minimum per-class accuracy: > 80%.

#### 7.3.4 MediaPipe Extraction Pipeline
- Input: raw video file
- Extract frames at 30fps (or native fps if lower)
- Run BlazePose on each frame: output 33 landmarks x (x, y, z, visibility)
- Flag frames where more than 8 landmarks have visibility < 0.5
- If more than 30% of frames are flagged: video marked `LOW_QUALITY` — rejected from both dataset and user analysis
- Output: array of shape `(num_frames, 33, 4)`

#### 7.3.5 Normalization
- **Origin**: set hip midpoint as (0, 0, 0) for every frame
- **Scale**: divide all coordinates by torso length (Euclidean distance from hip midpoint to shoulder midpoint) — removes body size dependency
- **Z-axis**: normalize relative to median hip z across the full sequence
- **Sequence length**: standardize to **90 frames** (pad with last frame if shorter; truncate from center if longer)
- **Final input tensor per sample**: shape `(90, 99)` — 90 frames x 33 landmarks x 3 normalized coordinates

#### 7.3.6 LSTM Model Architecture

| Layer | Configuration |
|---|---|
| Input | `(90, 99)` — 90 frames x 99 features (33 landmarks x x/y/z) |
| LSTM Layer 1 | 128 units, `return_sequences=True`, dropout=0.3, recurrent_dropout=0.2 |
| LSTM Layer 2 | 64 units, `return_sequences=False`, dropout=0.3, recurrent_dropout=0.2 |
| Dense Layer 1 | 64 units, ReLU activation, L2 regularization (lambda=0.001) |
| Dropout | 0.3 |
| Output Layer | 7 units, Softmax activation — one output per class |
| Optimizer | Adam, initial lr=0.001, ReduceLROnPlateau (factor=0.5, patience=5) |
| Loss Function | Categorical cross-entropy |
| Dataset Split | 70% train / 15% validation / 15% test (stratified by class) |
| Batch Size | 32 |
| Early Stopping | Patience=10 epochs, monitor=val_loss, restore best weights |
| Class Weights | Computed from class distribution to handle imbalance |

### 7.4 IPF Rules Used for Feedback Generation

| IPF Rule | What It Requires | Error Class |
|---|---|---|
| Depth | Hip crease must be below top of knee at the bottom position | `squat_bad_shallow_depth` |
| Knee alignment | Knees must track in line with toes throughout the lift | `squat_bad_knee_cave` |
| Foot position | Feet must remain flat on the platform — no heel rise | `squat_bad_heel_rise` |
| Spine position | No excessive rounding or hyperextension of the spine | `squat_bad_butt_wink` |
| Bar control | Bar must remain on the lifter's back — no forward collapse | `squat_bad_forward_lean` |

### 7.5 Analysis Result Types

| Result Type | Trigger Condition | UI | Content Shown |
|---|---|---|---|
| **GOOD FORM** | Class = `squat_good` AND confidence ≥ 75% | Green screen, trophy icon | IPF checklist (all green), Rex's positive coach message |
| **BAD FORM** | Class = `squat_bad_*` AND confidence ≥ 75% | Orange screen, warning icon | Error name, IPF rule violated, Rex's 3 specific corrective cues |
| **NOT A SQUAT** | Class = `not_squat` (any confidence) | Red screen, X icon | "This doesn't look like a squat. Please upload a squat video." + Retry |
| **ANALYSIS UNCLEAR** | Any class with confidence < 75% | Yellow screen, question mark | "Rex couldn't get a clear read. Try side-angle view, better lighting, full body in frame." + Retry |
| **VIDEO REJECTED** | > 30% low-quality frames | Orange screen pre-analysis | "Video quality too low. Ensure good lighting and steady camera." + Retry |

### 7.6 Corrective Feedback Format (Bad Form)

When a bad form class is detected, Rex generates feedback in this exact structure:
1. **Error Name**: e.g., "Knee Cave (Valgus Collapse)"
2. **What Rex saw**: 1 sentence describing the observation (e.g., "Your knees were collapsing inward during the descent.")
3. **Why it matters**: 1 sentence on the risk (e.g., "This puts excessive stress on the knee joint and reduces force transfer.")
4. **Fix 1**: specific drill or cue (e.g., "Focus on pushing your knees out in line with your pinky toe throughout the lift.")
5. **Fix 2**: accessory recommendation (e.g., "Add banded squats: place a resistance band above your knees to build abductor activation.")
6. **Fix 3**: setup adjustment (e.g., "Try widening your stance slightly and turning your toes out 30 degrees.")

### 7.7 Video Upload Error Handling

| Scenario | Where Caught | Message to User |
|---|---|---|
| Video < 5 seconds | Client-side | "Video too short. Please upload at least 5 seconds of footage." |
| Video > 60 seconds | Client-side | "Video too long. Please trim to under 60 seconds." |
| File > 200MB | Client-side | "File too large. Please compress your video or trim it." |
| Unsupported format | Client-side | "Unsupported format. Please use MP4, MOV, or AVI." |
| No person detected | Server (MediaPipe) | "No person detected. Make sure your full body is visible in the frame." |
| Not a squat | Server (LSTM) | "This doesn't look like a squat. Please upload a squat video." |
| Low quality video | Server (MediaPipe QA) | "Video quality too low. Try better lighting and a stable camera angle." |
| Low confidence | Server (LSTM) | "Analysis unclear. Try recording from a side or 45-degree angle with good lighting." |
| Upload interrupted | Client/Server | Chunked upload resumes automatically. If resume fails: "Upload failed. Please try again." |
| Server timeout | Server | Auto-retry up to 3 times. After 3 failures: "Analysis unavailable right now. Please try again later." |

---

## 8. User Video History

### 8.1 What Is Saved
- Every squat analysis the user submits is automatically saved to their history
- Saved data per entry: video file (S3), analysis date, exercise name, session reference, result class, confidence score, feedback text
- History accessible from **Profile > My Videos**

### 8.2 User Controls
- **VIEW**: tap any history entry to re-watch the video and re-read Rex's full feedback
- **SAVE**: toggle a bookmark icon to mark a video as "saved" — saved videos are exempt from auto-deletion
- **DELETE**: tap delete icon — confirmation dialog required — video is permanently deleted from S3 and database
- Videos listed in reverse chronological order with result badge (green/orange/red)

### 8.3 Auto-Deletion Policy
- Videos **NOT** marked as saved are automatically deleted after **90 days**
- User notified 7 days before: *"Some of your videos will be deleted in 7 days. Save them to keep them."*
- Saved videos kept indefinitely until manually deleted

### 8.4 Privacy Rules
- User videos stored in private S3 bucket: `posivo-user-videos/{user_id}/` — no public access
- Access only via pre-signed URLs with **24-hour expiry**
- User videos are **NEVER** visible to the admin, other users, or used for model training without explicit opt-in
- Dataset videos and user analysis videos are in **completely separate S3 buckets** with separate IAM policies — zero technical overlap

---

## 9. Dataset Contribution — User Opt-In

### 9.1 Consent Flow
After a form analysis result is shown, a **one-time prompt** appears (never shown again after user responds):

- **Title**: "Help Coach Rex get smarter"
- **Body**: "Would you like to share this video with the Posivo training team to help improve form analysis for all users? Your video will only be used to train our AI model and will never be shared publicly."
- **Options**: "Yes, share this video" / "No thanks" / "Never ask again"

- If "Yes": video is copied to `posivo-dataset-staging/` for developer review before inclusion
- If "No" or "Never ask again": prompt never appears again; video stays in personal history only

> ⚠️ Users who opted in can withdraw consent in **Settings > Privacy > Dataset Contribution**. Withdrawal removes their videos from the staging bucket.

### 9.2 Review Before Inclusion
- All user-contributed videos go to a **staging bucket** first
- Developer reviews each video in the admin panel before labeling and moving to the training dataset
- Videos that are unclear, low quality, or not squat-related are discarded
- Accepted videos are labeled with the appropriate class and moved to the training dataset bucket

---

## 10. Coaching Chat with Coach Rex

### 10.1 Chat Capabilities
- Answer questions about exercises, powerlifting technique, programming logic, and general fitness
- Explain why Rex made specific program decisions ("Why am I doing 4x5 this week?")
- Process **substitution requests**: user asks to swap an exercise, Rex suggests 2-3 alternatives and updates the current session
- Handle **injury reports**: Rex adjusts remaining sessions to remove risky exercises
- Respond to RPE questions: explain RPE and how it affects the program
- Provide motivational messages on milestone weeks (first session, end of block, PR week)

### 10.2 Context Passed to Rex Per Message
- User profile: name, age, weight, experience level, goal, focus lifts
- Rex's **current name** (as set by user in Settings)
- Current week: block type, week number, all sessions and exercises with planned values
- Last 4 weeks of RPE logs and actual weights/reps
- Most recent form analysis result (classification + error type)
- Active substitutions and injury flags
- Last 20 chat messages (conversation continuity)

### 10.3 Safety Guardrails
- Rex never diagnoses injuries or prescribes medical treatment
- If user reports sharp pain or injury: Rex says *"Please consult a physiotherapist before continuing training"* and adjusts program conservatively
- Rex never recommends extreme cutting, crash diets, or dangerous practices
- Disclaimer below chat input: *"Coach Rex is an AI. For medical concerns, consult a healthcare professional."*
- Rate limit: **50 messages per user per day**

### 10.4 Coach Name in Chat
All of Rex's messages use the coach name set in Settings. If user renamed Rex to "Coach Mike", all messages use "Coach Mike". The system prompt is dynamically updated with the current name on each API call.

---

## 11. Admin Dataset Management Panel

### 11.1 Access & Isolation
- The admin panel is a **SEPARATE web application** — not part of the mobile app
- Accessible only via a private URL (not publicly discoverable)
- Authentication: separate admin credentials — completely decoupled from user auth
- No admin routes or endpoints exist in the main app API — admin has its own FastAPI router on a separate port/subdomain
- All admin actions are logged with timestamp (audit trail)

### 11.2 Admin Features
- Upload dataset videos with label assignment (7 available classes)
- Review user-contributed videos from staging bucket (accept + label, or discard)
- View all dataset videos: class, source, validation status, date added
- Edit label of existing dataset videos
- Delete dataset videos
- View dataset statistics: count per class, validation rate, total clips, augmented clip count
- Trigger MediaPipe extraction job on newly uploaded raw videos
- Download extracted landmark data (JSON) for offline model training

### 11.3 Dataset Storage Buckets

| Bucket Name | Contents | Access |
|---|---|---|
| `posivo-dataset-raw` | Raw video files labeled and uploaded by developer | Admin backend only — no public access |
| `posivo-dataset-staging` | User-contributed videos awaiting developer review | Admin backend only — never exposed |
| `posivo-dataset-processed` | Extracted MediaPipe landmark JSON files | Admin backend only — used for training |
| `posivo-user-videos` | User squat analysis videos | Per-user only via pre-signed URL — never admin |

---

## 12. Technical Architecture

### 12.1 Technology Stack

| Layer | Technology | Justification |
|---|---|---|
| Mobile App | **React Native (Expo)** | Single codebase for iOS + Android; strong video/media libraries; large ecosystem |
| Backend API | **Python + FastAPI** | Native ML/Python integration; async support; fast; easy to extend |
| ML Inference | FastAPI endpoint (same backend server) | Avoids extra network hop in MVP; can be separated if load requires |
| Primary Database | **PostgreSQL via Supabase** | Relational integrity; built-in auth; realtime subscriptions; row-level security |
| Cache / Rate Limiting | **Redis** | Session cache; rate limiting; async job queues for video processing |
| User Video Storage | **AWS S3 — `posivo-user-videos/{user_id}/`** | Private; scalable; pre-signed URLs; lifecycle rules for auto-deletion |
| Dataset Storage | **AWS S3 — `posivo-dataset-*/`** | Separate buckets; separate IAM policies; zero overlap with user data |
| Authentication | **Supabase Auth** | Apple, Google, Microsoft, email, SMS — all built in; row-level security |
| AI Coach & Feedback | **Anthropic API (claude-sonnet-4)** | High-quality coaching responses; structured JSON output; streaming support |
| Admin Panel | React (separate web app) | Separate deployment; no shared code with mobile app; admin-only access |
| ML Training Pipeline | Python + TensorFlow/Keras (offline) | Runs offline for model training; outputs `.h5` model file deployed to server |
| Push Notifications | Expo Push Notifications | Cross-platform; handles iOS APNs + Android FCM |

### 12.2 API Modules

| Module | Responsibility | Key Endpoints |
|---|---|---|
| Auth Service | Registration, login, JWT issuance, refresh | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh` |
| User Profile Service | Store and update athlete profile | `GET /users/me`, `PUT /users/me/profile` |
| Settings Service | Coach name customization, privacy preferences | `GET/PUT /users/me/settings` |
| Training Program Service | Generate programs (Rex LLM call), session state management, sequential unlock enforcement | `GET /programs/current`, `POST /programs/generate-next`, `GET /sessions/{id}`, `POST /sessions/{id}/log-exercise`, `POST /sessions/{id}/complete`, `POST /sessions/{id}/skip` |
| Video Analysis Service | Receive video, run MediaPipe + LSTM, return result, save to history | `POST /analysis/upload`, `GET /analysis/{job_id}/result`, `GET /analysis/history`, `DELETE /analysis/{id}` |
| Chat Service | Context assembly, Claude API calls, substitution/injury intent handling | `POST /chat/message`, `GET /chat/history` |
| Dataset Contribution Service | Consent tracking, copy video to staging bucket | `POST /dataset/contribute/{analysis_id}`, `DELETE /dataset/contribution/{id}` |
| Admin Service (separate) | Dataset CRUD, staging review, stats, MediaPipe job trigger | `POST /admin/dataset/upload`, `GET /admin/dataset`, `PUT /admin/dataset/{id}`, `POST /admin/dataset/extract`, `GET /admin/stats` |

### 12.3 Database Schema

| Table | Key Fields |
|---|---|
| `users` | `id` (UUID), `email`, `phone`, `auth_provider`, `created_at`, `last_login_at` |
| `user_profiles` | `user_id`, `first_name`, `last_name`, `gender`, `age`, `weight_kg`, `height_cm`, `experience_level`, `training_days_per_week`, `goal`, `focus_lifts[]` |
| `user_settings` | `user_id`, `coach_name` (default: "Coach Rex"), `dataset_opt_in` (bool), `notifications_enabled`, `updated_at` |
| `programs` | `id`, `user_id`, `week_number`, `block_type`, `block_week`, `generated_at`, `status` (ACTIVE/COMPLETED), `rex_summary_message` |
| `sessions` | `id`, `program_id`, `day_number`, `session_order`, `status` (LOCKED/AVAILABLE/IN_PROGRESS/COMPLETED/SKIPPED), `started_at`, `completed_at`, `skipped_at`, `skip_reason` |
| `exercises` | `id`, `session_id`, `name`, `exercise_type` (MAIN/ACCESSORY), `slot_order`, `planned_sets`, `planned_reps`, `planned_weight_kg`, `actual_sets`, `actual_reps`, `actual_weight_kg`, `rpe_logged`, `notes`, `completed_at` |
| `video_analyses` | `id`, `user_id`, `exercise_id`, `s3_key`, `duration_sec`, `classification`, `confidence_score`, `error_subtype`, `feedback_json`, `result_status`, `is_saved`, `contributed_to_dataset`, `created_at`, `expires_at` |
| `chat_messages` | `id`, `user_id`, `role` (USER/ASSISTANT), `content`, `created_at` |
| `dataset_videos` | `id`, `label_class`, `source` (DEVELOPER/USER_CONTRIBUTED), `s3_key_raw`, `s3_key_processed`, `is_validated`, `validation_notes`, `contributed_by_user_id` (nullable), `added_at` |

---

## 13. Main User Flows

### 13.1 New User — Registration to First Session
1. Open app → Posivo splash screen (2 sec) → Auth screen
2. Tap "Get Started" → choose registration method
3. Complete auth flow → email verification if email registration
4. Onboarding questionnaire: 10 animated steps, progress bar, back navigation available
5. Tap "Build My Program" on final step → loading: *"Coach Rex is building your program..."* (3-5 sec)
6. Home Dashboard: Week 1 with Session 1 AVAILABLE, Sessions 2+ LOCKED
7. One-time tutorial overlay explains session unlock system and RPE logging
8. User taps Session 1 to begin

### 13.2 Training Session — Live Logging Flow
1. Tap AVAILABLE session card from Home Dashboard
2. Session screen: ordered exercise list with planned sets/reps/weight
3. For each exercise:
   - Tap set row → enter actual weight and reps completed
   - After all sets logged → RPE slider appears (1-11 with descriptions)
   - Log RPE → exercise marked complete (green checkmark)
   - For squat exercises: "Analyze Form" button visible at any time
4. After all exercises completed: "Complete Session" button activates (pulsing animation)
5. Tap "Complete Session" → confirmation dialog → session marked COMPLETED
6. Session summary screen: volume, average RPE, form analysis badge
7. Home Dashboard updates: next session animates from LOCKED to AVAILABLE

### 13.3 Squat Form Analysis Flow
1. Tap "Analyze Form" on squat exercise card
2. Bottom sheet: setup tips (lighting, angle, full body) + Upload / Record options
3. User selects video from gallery or records in-app
4. Client validates: 5-60 sec, < 200MB, MP4/MOV/AVI
5. If validation fails: inline error, user stays on bottom sheet
6. If passes: upload with progress bar (chunked)
7. Processing screen: skeleton animation + *"Coach Rex is analyzing your squat..."*
8. Result screen:
   - **GOOD FORM**: green screen, trophy, IPF checklist all green, Rex's praise
   - **BAD FORM**: orange screen, error name, IPF rule, 3 corrective cues from Rex
   - **NOT A SQUAT**: red screen, rejection message, Retry button
   - **ANALYSIS UNCLEAR**: yellow screen, guidance to retake, Retry button
9. Result auto-saved to My Videos
10. If first analysis and no opt-in preference set: dataset consent prompt appears once

### 13.4 Weekly Program Regeneration Flow
1. All sessions COMPLETED or SKIPPED → "Week Complete!" banner on Home Dashboard
2. "Generate Next Week" button activates (pulsing)
3. Tap → loading: *"Coach Rex is reviewing your progress..."* (3-5 sec)
4. Rex's adaptation message: e.g., *"Based on your RPE data, I've increased your squat by 2.5kg. Great consistency!"*
5. New week displayed with changes highlighted (green = increase, gray = unchanged)
6. Session 1 of new week is AVAILABLE

### 13.5 Coach Name Customization Flow
1. Go to Profile → Settings → Coach Name
2. Text field shows current name (default: "Coach Rex")
3. User types new name → tap Save
4. Confirmation: *"Your coach has been renamed to [Name]!"*
5. All UI, chat headers, and notifications immediately reflect the new name
6. New name passed in LLM system prompt on all future API calls

### 13.6 My Videos Flow
1. Go to Profile → My Videos
2. Chronological list of all form analysis submissions (newest first)
3. Each card: date, exercise, result badge, coach name
4. Tap any card → video player + full Rex feedback text
5. Tap bookmark → video marked Saved (exempt from auto-deletion)
6. Tap delete → confirmation dialog → permanent deletion from S3 and database
7. Empty state: *"Analyze a squat in your next session to see results here"*

---

## 14. Screens & Design System

### 14.1 Screen Inventory

| Screen | Route | Key Elements |
|---|---|---|
| Splash | `/splash` | Posivo logo, brand animation (2 sec), auto-navigate to auth |
| Auth | `/auth` | App value prop, "Get Started" CTA, Sign In link, all auth method buttons |
| Onboarding (10 steps) | `/onboarding/1-10` | Progress bar, animated question card, back button, Next/Done CTA |
| Program Loading | `/loading/program` | Barbell animation, *"Coach Rex is building your program..."* |
| Home Dashboard | `/home` | Week header, session cards (state indicators), streak counter, quick Rex chat button |
| Session Screen | `/session/:id` | Ordered exercise list, set/rep/weight logger, RPE slider, Complete button, Analyze Form button (squats) |
| Form Analysis: Capture | `/analysis/capture` | Tips overlay, Upload / Record choice, file picker / camera |
| Form Analysis: Processing | `/analysis/processing` | Skeleton animation, "Analyzing..." text |
| Form Analysis: Result | `/analysis/result` | Result badge, feedback text, retry button, auto-saved notice, dataset consent (once) |
| My Videos | `/profile/videos` | Analysis history list, badges, tap to view, save/delete actions |
| Video Viewer | `/profile/videos/:id` | Full-screen video player, Rex feedback below, save/delete actions |
| Program Regeneration | `/program/next` | Loading state, Rex's adaptation summary, new week with highlighted changes |
| Chat | `/chat` | Chat bubble list, Rex header (with custom name), message input, quick-reply chips |
| Profile & Settings | `/profile` | Avatar, name, Coach Name setting, My Videos, Privacy/Dataset, Notifications, Logout, Delete Account |

### 14.2 Design System

#### Colors
| Token | Hex | Usage |
|---|---|---|
| `primary` | `#2E6DA4` | Primary buttons, active states, headers |
| `primary-light` | `#4A90D9` | Highlights, links, progress indicators |
| `background` | `#F5F8FF` | All screen backgrounds |
| `surface` | `#FFFFFF` | Cards, bottom sheets, modals |
| `success` | `#27AE60` | Good Form badge, completed sessions, checkmarks |
| `warning` | `#F39C12` | Bad Form badge, high RPE warnings |
| `error` | `#E74C3C` | Not Squat rejection, destructive actions |
| `neutral` | `#F0F4F8` | Locked session cards, disabled states |
| `text-primary` | `#1A2E4A` | All body text |
| `text-secondary` | `#6B7C93` | Subtitles, metadata, descriptions |

#### Typography
- **iOS**: SF Pro Display (headers), SF Pro Text (body)
- **Android**: Roboto (system default)
- **Scale**: H1 32px bold / H2 24px bold / H3 18px semibold / Body 16px regular / Caption 13px regular

#### Components
- Session cards: rounded corners (12px), soft shadow, state-driven color
- Buttons: pill shape (border-radius 50), primary fill / secondary outline
- RPE slider: color gradient (green 1-6 → orange 7-9 → red 10-11) with label below
- Form analysis result screens: full-screen color wash with centered icon and text
- Animations: 300ms ease-in-out; spring animation for session card unlock
- Spacing: 8px base grid — all padding/margin multiples of 8

---

## 15. Security & Privacy

### 15.1 Data Access Matrix

| Data | User Access | Admin Access | Other Users |
|---|---|---|---|
| User profile | Own profile — full read/write | No access | No access |
| Training program & RPE logs | Own data — full read/write | No access | No access |
| Squat analysis videos | Own videos — view, save, delete | No access (separate bucket) | No access |
| Chat history | Own history — read only | No access | No access |
| Training dataset videos | No access | Full read/write/delete | No access |
| Other users' data | No access | No access | No access |

### 15.2 Technical Security Measures
- All API communication: **HTTPS / TLS 1.3** — HTTP requests rejected
- JWT access tokens: 15-minute expiry; refresh tokens: 7-day expiry
- Tokens stored in **iOS Keychain / Android Keystore** — never AsyncStorage
- Passwords hashed with **bcrypt** (minimum 12 rounds)
- S3 buckets: all private by default, access via pre-signed URLs (24h expiry)
- S3 IAM policies: user-videos accessible only by backend with user-scoped prefix; dataset buckets accessible only by admin backend
- All database queries use parameterized statements (ORM) — SQL injection impossible
- Input validation on all endpoints: length, type, range, format
- Video files scanned for malicious content before processing
- Rate limiting: **100 API requests/minute** per user; **5 video uploads/hour** per user
- GDPR compliance: full data export on request; account deletion removes all personal data including S3 objects

---

## 16. Risks & Mitigation

| Risk | Severity | Probability | Mitigation |
|---|---|---|---|
| LSTM model accuracy below 85% | High | Medium | Fine-tune from InfiniteForm base; augmentation; confidence threshold gate (75%); user can retry |
| Dataset too small per class | High | Medium | Manual YouTube downloads + developer videos + augmentation (3x) + user opt-in pipeline; target 300+ per class |
| MediaPipe fails in poor lighting | Medium | High | Pre-upload tips overlay; quality gate (30% bad frames threshold); clear error messages |
| Model classifies non-squat as squat | High | Low | 200+ `not_squat` examples; high confidence threshold; user can retry |
| AI Coach generates dangerously heavy loads | High | Low | Hard-coded max 10% week-over-week increase; deload every 4th block week enforced by program service |
| User drops off after first week (retention) | Medium | High | Push notifications on session availability; streak tracking; Rex sends motivational messages on milestones |
| Video storage costs grow unexpectedly | Medium | Medium | 90-day auto-delete; 5 upload/hour rate limit; 200MB file cap; S3 lifecycle rules |
| Coach Rex gives unsafe advice | High | Low | System prompt guardrails; injury escalation to physiotherapist; disclaimer in chat UI; content moderation |
| Upload speed too slow — user abandons | Medium | High | Chunked upload with progress bar; background processing; push notification when analysis is ready |
| Admin panel compromised | High | Low | Separate auth; IP allowlist; no admin endpoints in main API; full audit log |
| User denies camera/gallery permission | Low | Medium | Graceful permission request; if denied, show deep-link to device Settings |

---

## 17. Non-Functional Requirements

| Requirement | Target | Notes |
|---|---|---|
| App launch to interactive | < 2 seconds | Splash max 2 sec |
| Video upload + full analysis | < 15 seconds | For videos under 30 sec in good conditions |
| Program generation (Rex) | < 5 seconds | Push notification as fallback if > 8 sec |
| Chat response (Rex) | < 3 seconds | Streaming preferred — first token < 1 sec |
| API uptime | > 99.5% monthly | Supabase + FastAPI on managed infra |
| LSTM model accuracy | > 85% on validation set | Per-class minimum: > 80% |
| Minimum iOS version | iOS 15+ | Required for Keychain APIs |
| Minimum Android version | Android 9 (API 28)+ | Covers > 95% of active Android devices |
| Max video file size | 200 MB | Enforced client-side before upload |
| Concurrent users (MVP) | 500 concurrent | Scale horizontally if exceeded |
| Data retention (unsaved videos) | 90 days then auto-deleted | S3 lifecycle rule enforced |

---

## 18. Glossary

| Term | Definition |
|---|---|
| **RPE** | Rate of Perceived Exertion. A 1-11 scale measuring how hard an exercise felt. 11 = failure. |
| **IPF** | International Powerlifting Federation. Sets the official technical standards for squat, bench, and deadlift. |
| **Deload** | A planned week of reduced training intensity and volume to allow full recovery before a peak phase. |
| **Block Periodization** | A training methodology dividing a macro-cycle into blocks with different focuses (volume, strength, peaking). |
| **Knee Valgus** | Knees caving inward during the squat — a common and dangerous technique error. |
| **Butt Wink** | Excessive posterior pelvic tilt at the bottom of a squat — lumbar spine rounds under load. |
| **1RM** | One Rep Maximum. The maximum weight a lifter can lift for one repetition. |
| **LSTM** | Long Short-Term Memory. A type of recurrent neural network that learns from sequences of data — used here to classify squat movement patterns over time. |
| **MediaPipe Pose** | Google's ML solution for human body landmark detection. Extracts 33 3D body keypoints per video frame. |
| **Pre-signed URL** | A temporary URL (24h) that grants time-limited access to a private S3 file without making it public. |
| **Coach Rex** | The AI coaching persona powering all program generation, chat, and feedback in Posivo. Name is user-customizable. |
| **BlazePose** | The specific MediaPipe model variant used for pose estimation. GHUM Heavy variant recommended for accuracy. |
| **Progressive Overload** | The principle of gradually increasing training stress over time to drive continuous adaptation and strength gains. |

---

*Posivo PRD v3.0 — FINAL | Confidential | Graduation Project | All decisions finalized*
