/** Stream an asset so loading feedback reflects bytes received, never a made-up percentage. */
export interface DownloadProgress { loaded: number; total: number | null }

export async function readAssetResponse(
  response: Response, signal: AbortSignal, onProgress: (progress: DownloadProgress) => void,
): Promise<ArrayBuffer> {
  if (!response.ok) throw new Error(`Brain asset request failed (${response.status})`);
  signal.throwIfAborted();
  const length = Number(response.headers.get('content-length'));
  const encoding = response.headers.get('content-encoding');
  // Content-Length can describe compressed bytes while fetch returns decoded bytes.
  const total = length > 0 && Number.isFinite(length) && (!encoding || encoding === 'identity') ? length : null;
  onProgress({ loaded: 0, total });
  if (!response.body) {
    const data = await response.arrayBuffer();
    signal.throwIfAborted();
    onProgress({ loaded: data.byteLength, total: data.byteLength });
    return data;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  try {
    while (true) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      chunks.push(value);
      loaded += value.byteLength;
      onProgress({ loaded, total: total !== null && loaded <= total ? total : null });
    }
  } finally {
    reader.releaseLock();
  }
  const data = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) { data.set(chunk, offset); offset += chunk.byteLength; }
  onProgress({ loaded, total: loaded });
  return data.buffer;
}
