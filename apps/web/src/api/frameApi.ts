import type { FrameSendJob, FrameSendRequest, FrameStatusResponse } from '@tedography/domain';

type ApiErrorPayload = {
  error?: string;
};

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const response = await fetch(input, { cache: 'no-store', ...init });
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as ApiErrorPayload;
    throw new Error(payload.error ?? `Request failed with status ${response.status}`);
  }
  return (await response.json()) as T;
}

export function getFrameStatus(): Promise<FrameStatusResponse> {
  return fetchJson<FrameStatusResponse>('/api/frame/status');
}

export function sendToFrame(request: FrameSendRequest): Promise<FrameSendJob> {
  return fetchJson<FrameSendJob>('/api/frame/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });
}

export function getFrameSendJob(jobId: string): Promise<FrameSendJob> {
  return fetchJson<FrameSendJob>(`/api/frame/jobs/${encodeURIComponent(jobId)}`);
}
