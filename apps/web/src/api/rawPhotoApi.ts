import type { MediaAsset, NefAttachResult, NefScanResponse, RawPhotoBridgeRequest, RawPhotoEditStart, RawPhotoInfo, RawPhotoRestoreRequest } from '@tedography/domain';

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const response = await fetch(input, { cache: 'no-store', ...init });
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? `Request failed with status ${response.status}`);
  }
  return (await response.json()) as T;
}

const post = <T>(url: string, body: unknown = {}): Promise<T> =>
  fetchJson<T>(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

const base = (assetId: string) => `/api/raw-photos/assets/${encodeURIComponent(assetId)}`;

/** A photo with a Nikon RAW file: attached to it, or its own original. */
export function isRawPhoto(asset: Pick<MediaAsset, 'rawOriginal' | 'originalFileFormat'> | null | undefined): boolean {
  return Boolean(asset && (asset.rawOriginal || asset.originalFileFormat?.toLowerCase() === 'nef'));
}

export const getRawPhotoInfo = (assetId: string): Promise<RawPhotoInfo> => fetchJson<RawPhotoInfo>(base(assetId));

export const restoreRawPhoto = (assetId: string, request: RawPhotoRestoreRequest): Promise<RawPhotoInfo> =>
  post<RawPhotoInfo>(`${base(assetId)}/restore`, request);

export const openRawPhotoMaster = (assetId: string, path?: string): Promise<{ opened: string }> =>
  post<{ opened: string }>(`${base(assetId)}/open-master`, path ? { path } : {});

export const editRawPhotoVersion = (assetId: string, versionId: string): Promise<RawPhotoEditStart> =>
  post<RawPhotoEditStart>(`${base(assetId)}/versions/${encodeURIComponent(versionId)}/edit`);

export const prepareRawPhotoVersionForPhotoBridge = (assetId: string, versionId: string): Promise<RawPhotoBridgeRequest> =>
  post<RawPhotoBridgeRequest>(`${base(assetId)}/versions/${encodeURIComponent(versionId)}/photobridge`);

export const detachRawFile = (assetId: string): Promise<{ ok: true }> => post<{ ok: true }>(`${base(assetId)}/detach`);

export const getRawVersionPreviewUrl = (assetId: string, versionId: string): string =>
  `${base(assetId)}/versions/${encodeURIComponent(versionId)}/preview`;

export const scanNefFolder = (folder: string): Promise<NefScanResponse> => post<NefScanResponse>('/api/raw-photos/scan', { folder });

export const attachNefs = (pairs: Array<{ nefPath: string; assetId: string }>): Promise<{ results: NefAttachResult[] }> =>
  post<{ results: NefAttachResult[] }>('/api/raw-photos/attach', { pairs });

export const getNefPreviewUrl = (nefPath: string): string => `/api/raw-photos/nef-preview?${new URLSearchParams({ path: nefPath }).toString()}`;
