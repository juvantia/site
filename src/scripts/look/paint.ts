// Soft light painted once into a small picture: pools on the ground, the air round a lamp.
import { CanvasTexture, SRGBColorSpace } from 'three';

export const SIZE = 256;
export const paint = (draw: (ctx: CanvasRenderingContext2D, size: number) => void) => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  draw(canvas.getContext('2d')!, SIZE);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};
// Rings from the middle to the rim: how far out, and the colour there.
export const pool = (stops: [number, string][]) => paint((ctx, size) => {
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
});
// The air round a lamp.
export const airGlow = () => pool([[0, 'rgba(255, 255, 255, 1)'], [0.2, 'rgba(255, 255, 255, 0.56)'], [0.5, 'rgba(255, 255, 255, 0.16)'], [1, 'rgba(255, 255, 255, 0)']]);
// Light on the ground: widest where it leaves its lamp, no spot in its middle.
export const washGlow = () => pool(Array.from({ length: 9 }, (_, i) => [i / 8, `rgba(255, 255, 255, ${(0.5 + 0.5 * Math.cos((Math.PI * i) / 8)) ** 1.5})`]));
