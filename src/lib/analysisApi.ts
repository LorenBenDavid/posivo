import type { AnalysisResultStatus, AnalysisFeedback } from '../types';

export interface AnalyzeResponse {
  status: AnalysisResultStatus;
  confidence: number;
  bad_frame_pct: number;
  duration_sec: number;
  frames_total: number;
  frames_with_pose: number;
  feature_means: Record<string, number>;
  feature_means_normalized: Record<string, number>;
  reason?: string;
}

export interface CoachFeedbackResponse extends AnalysisFeedback {
  classification: string;
}

const BACKEND_URL =
  process.env.EXPO_PUBLIC_BACKEND_URL ?? 'http://127.0.0.1:8001';

export async function analyzeVideo(videoUri: string): Promise<AnalyzeResponse> {
  const form = new FormData();
  // FormData in React Native accepts { uri, name, type } shape
  // @ts-expect-error — RN FormData accepts this object form
  form.append('video', {
    uri: videoUri,
    name: 'squat.mov',
    type: 'video/quicktime',
  });

  const res = await fetch(`${BACKEND_URL}/analyze`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Analyze failed (${res.status}): ${text}`);
  }
  return res.json();
}

export async function fetchCoachFeedback(args: {
  status: AnalysisResultStatus;
  confidence: number;
  bad_frame_pct: number;
  feature_means: Record<string, number>;
}): Promise<CoachFeedbackResponse> {
  const res = await fetch(`${BACKEND_URL}/coach-feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Coach feedback failed (${res.status}): ${text}`);
  }
  return res.json();
}
