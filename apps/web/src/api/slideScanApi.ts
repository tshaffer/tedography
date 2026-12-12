import type {
  MediaAsset,
  SlideScanDisplayHistoryResponse,
  SlideScanRestoreRequest,
  SlideScanCheckRequest,
  SlideScanEditInfo,
  SlideScanOpenResponse,
  SlideScanOpenTarget,
  SlideScanReplaceRequest,
  SlideScanReplaceResponse,
  SlideScanStatusResponse
} from '@tedography/domain';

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

const post = <T>(url: string, body: unknown = {}): Promise<T> =>
  fetchJson<T>(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

const base = (assetId: string) => `/api/slidescan/assets/${encodeURIComponent(assetId)}`;

/** A photo SlideScan supplied: a scanner photo with a supplied display and a capture ID. */
export function isSlideScanSlide(asset: Pick<MediaAsset, 'cameraRole' | 'displaySource' | 'externalSourceId'> | null | undefined): boolean {
  return Boolean(asset && asset.cameraRole === 'scanner' && asset.displaySource === 'supplied' && asset.externalSourceId?.startsWith('cap_'));
}

let statusRequest: Promise<SlideScanStatusResponse> | null = null;

/** Fetched once per page load: whether SlideScan editing (and Photoshop) is set up. */
export function getSlideScanStatus(): Promise<SlideScanStatusResponse> {
  statusRequest ??= fetchJson<SlideScanStatusResponse>('/api/slidescan/status').catch((error: unknown) => {
    statusRequest = null;
    throw error;
  });
  return statusRequest;
}

export function getSlideEditInfo(assetId: string): Promise<SlideScanEditInfo> {
  return fetchJson<SlideScanEditInfo>(base(assetId));
}

export function checkSlideEdit(assetId: string, request: SlideScanCheckRequest): Promise<SlideScanEditInfo> {
  return post<SlideScanEditInfo>(`${base(assetId)}/check`, request);
}

export function openSlideRawEdit(assetId: string, open: SlideScanOpenTarget): Promise<SlideScanOpenResponse> {
  return post<SlideScanOpenResponse>(`${base(assetId)}/raw-edit`, { open });
}

export function openSlidePsd(assetId: string, path?: string): Promise<SlideScanOpenResponse> {
  return post<SlideScanOpenResponse>(`${base(assetId)}/open-psd`, path ? { path } : {});
}

export function openSlideRender(assetId: string): Promise<SlideScanOpenResponse> {
  return post<SlideScanOpenResponse>(`${base(assetId)}/open-render`);
}

export function replaceSlideDisplay(assetId: string, request: SlideScanReplaceRequest): Promise<SlideScanReplaceResponse> {
  return post<SlideScanReplaceResponse>(`${base(assetId)}/replace`, request);
}

export function retrySlideImport(assetId: string): Promise<SlideScanReplaceResponse> {
  return post<SlideScanReplaceResponse>(`${base(assetId)}/retry-import`);
}

/** A reduced preview of one of the slide's JPEGs in its hand-edits folders. */
export function getSlidePreviewUrl(assetId: string, path: string, version?: string): string {
  const query = new URLSearchParams({ path });
  if (version) query.set('v', version);
  return `${base(assetId)}/preview?${query.toString()}`;
}

export function getSlideDisplayHistory(assetId: string): Promise<SlideScanDisplayHistoryResponse> {
  return fetchJson<SlideScanDisplayHistoryResponse>(`${base(assetId)}/history`);
}

export function restoreSlideDisplay(assetId: string, request: SlideScanRestoreRequest): Promise<SlideScanReplaceResponse> {
  return post<SlideScanReplaceResponse>(`${base(assetId)}/restore`, request);
}

/** "Edit in progress" was a false alarm: files changed up to `through` are no edit. */
export function dismissSlidePendingEdit(assetId: string, through: string): Promise<SlideScanEditInfo> {
  return post<SlideScanEditInfo>(`${base(assetId)}/dismiss-pending`, { through });
}
