import { oklchToHex, type Outcome, type Programme } from '../engine';

const PIECE = 48;

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'outcome';
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The outcome as a standalone SVG, at 100% (48px pieces, the programme's gap and frame). */
export function outcomeSvg(p: Programme, outcome: Outcome, hex: string[]): string {
  const n = p.field.size;
  const { gap, frameWidth } = p.element;
  const size = n * PIECE + (n - 1) * gap + 2 * frameWidth;
  const rects = outcome
    .map((v, i) => {
      const x = frameWidth + (i % n) * (PIECE + gap);
      const y = frameWidth + Math.floor(i / n) * (PIECE + gap);
      return `<rect x="${x}" y="${y}" width="${PIECE}" height="${PIECE}" fill="${hex[v]}"/>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="${oklchToHex(p.element.frameColour)}"/>${rects}</svg>`;
}

export function exportOutcomeSvg(p: Programme, outcome: Outcome, hex: string[]): void {
  downloadBlob(new Blob([outcomeSvg(p, outcome, hex)], { type: 'image/svg+xml' }), `${slug(p.name)}-outcome.svg`);
}

/** PNG at 2× the SVG size. */
export async function exportOutcomePng(p: Programme, outcome: Outcome, hex: string[]): Promise<void> {
  const svg = outcomeSvg(p, outcome, hex);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Could not render the outcome.'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.width * 2;
    canvas.height = img.height * 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    ctx.scale(2, 2);
    ctx.drawImage(img, 0, 0);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
    if (blob) downloadBlob(blob, `${slug(p.name)}-outcome.png`);
  } finally {
    URL.revokeObjectURL(url);
  }
}
