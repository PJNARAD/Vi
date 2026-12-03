/** Registry of live viewports so the header can export screenshots of what is actually rendered. */
export type CaptureFn = () => Promise<HTMLCanvasElement | null>;

const registry = new Map<string, { order: number; capture: CaptureFn }>();
let counter = 0;

export function registerCapture(id: string, capture: CaptureFn) {
  registry.set(id, { order: counter++, capture });
  return () => {
    registry.delete(id);
  };
}

export function hasViewports() {
  return registry.size > 0;
}

/** Compose all registered viewports side by side into one PNG blob. */
export async function captureScreenshot(): Promise<Blob> {
  const entries = [...registry.values()].sort((a, b) => a.order - b.order);
  if (!entries.length) throw new Error('No 3D viewport is visible on this page.');
  const canvases = (await Promise.all(entries.map((e) => e.capture()))).filter((c): c is HTMLCanvasElement => !!c);
  if (!canvases.length) throw new Error('The viewport could not be captured.');
  const w = canvases.reduce((s, c) => s + c.width, 0);
  const h = Math.max(...canvases.map((c) => c.height));
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available for composing the screenshot.');
  // Match the selected appearance, including a genuinely white PNG backdrop.
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#060A0D';
  ctx.fillRect(0, 0, w, h);
  let x = 0;
  for (const c of canvases) {
    ctx.drawImage(c, x, 0);
    x += c.width;
  }
  return new Promise((resolve, reject) => out.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encoding failed.'))), 'image/png'));
}
