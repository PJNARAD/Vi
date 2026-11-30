import { useEffect, useMemo } from 'react';
import { CanvasTexture } from 'three';
import { useBrainStore } from '../../services/brain/brainSelectionService';
import type { BrainView } from '../../types/brain';
const axes: { label: string; position: [number, number, number]; color: string; view: BrainView }[] = [
  { label: 'R', position: [1, 0, 0], color: '#bd939b', view: 'right' },
  { label: 'L', position: [-1, 0, 0], color: '#bd939b', view: 'left' },
  { label: 'S', position: [0, 1, 0], color: '#99b9ba', view: 'superior' },
  { label: 'I', position: [0, -1, 0], color: '#99b9ba', view: 'inferior' },
  { label: 'P', position: [0, 0, 1], color: '#b5bf96', view: 'posterior' },
  { label: 'A', position: [0, 0, -1], color: '#b5bf96', view: 'anterior' },
];
function Marker({ axis }: { axis: typeof axes[number] }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = axis.color; ctx.beginPath(); ctx.arc(32, 32, 25, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#11151d'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(axis.label, 32, 33);
    return new CanvasTexture(canvas);
  }, [axis]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <sprite position={axis.position} scale={0.65} onClick={e => { e.stopPropagation(); useBrainStore.getState().setView(axis.view); }}>
    <spriteMaterial map={texture} transparent toneMapped={false} depthTest={false} />
  </sprite>;
}
export function BrainOrientation() {
  return <group scale={35}>{axes.map(axis => <Marker key={axis.label} axis={axis} />)}</group>;
}
