import type { MoveFilesRequest, MoveFilesResponse } from '@tedography/domain';

async function post(url: string, request: MoveFilesRequest): Promise<MoveFilesResponse> {
  const response = await fetch(url, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request) });
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? `Request failed with status ${response.status}`);
  }
  return (await response.json()) as MoveFilesResponse;
}

/** What the move would do; changes nothing. */
export const planMoveFiles = (request: MoveFilesRequest): Promise<MoveFilesResponse> => post('/api/move-files/plan', request);
export const moveFiles = (request: MoveFilesRequest): Promise<MoveFilesResponse> => post('/api/move-files', request);
