import type { FrameSendJob, FrameSendRequest, FrameShowSummary, FrameStatusResponse } from '@tedography/domain';

type ApiErrorPayload = {
  error?: string;
};

async function request(input: RequestInfo, init?: RequestInit): Promise<Response> {
  const response = await fetch(input, { cache: 'no-store', ...init });
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as ApiErrorPayload;
    throw new Error(payload.error ?? `Request failed with status ${response.status}`);
  }
  return response;
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  return (await (await request(input, init)).json()) as T;
}

export function getFrameStatus(): Promise<FrameStatusResponse> {
  return fetchJson<FrameStatusResponse>('/api/frame/status');
}

export function sendToFrame(show: FrameSendRequest): Promise<FrameSendJob> {
  return fetchJson<FrameSendJob>('/api/frame/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(show)
  });
}

export function getFrameSendJob(jobId: string): Promise<FrameSendJob> {
  return fetchJson<FrameSendJob>(`/api/frame/jobs/${encodeURIComponent(jobId)}`);
}

export function listFrameShows(): Promise<FrameShowSummary[]> {
  return fetchJson<FrameShowSummary[]>('/api/frame/shows');
}

const showUrl = (showId: string): string => `/api/frame/shows/${encodeURIComponent(showId)}`;

export async function playFrameShow(showId: string): Promise<void> {
  await request(`${showUrl(showId)}/play`, { method: 'POST' });
}

export async function renameFrameShow(showId: string, name: string): Promise<void> {
  await request(showUrl(showId), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name })
  });
}

export async function deleteFrameShow(showId: string): Promise<void> {
  await request(showUrl(showId), { method: 'DELETE' });
}
