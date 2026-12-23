import React from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import SPRITES from './sprites.json';

export type SpriteName = keyof typeof SPRITES;
type Meta = { w: number; n: number; roll?: boolean };

// Unduh + decode tiap gambar sekali saja per tab render.
const cache = new Map<string, Promise<void>>();
const load = (src: string) => {
  let p = cache.get(src);
  if (!p) {
    const im = new Image();
    im.src = src;
    p = im.decode().catch(() => {
      throw new Error(`Sprite 3D tidak bisa dimuat: ${src}`);
    });
    cache.set(src, p);
  }
  return p;
};

/**
 * Objek 3D (hasil render Blender, latar transparan) yang ditempatkan di dalam <svg> seperti komponen flat.
 * - s = 1 berarti 1 satuan gambar = 1 satuan SVG (sama dengan src/shared).
 * - level 0..1 memilih gambar untuk objek bertingkat (isi suntikan, panjang reseptor, dst.).
 * - objek "roll" (virus, tablet, kapsul) punya gambar per sudut: cahaya tetap dari kiri atas saat objek berputar.
 *   Sisa sudut kecil di antara dua gambar diputar lewat SVG, jadi geraknya mulus.
 */
export const Sprite: React.FC<{ name: SpriteName; cx: number; cy: number; s?: number; rot?: number; op?: number; level?: number }> = ({ name, cx, cy, s = 1, rot = 0, op = 1, level = 0 }) => {
  const m = SPRITES[name] as Meta;
  let i = 0;
  let turn = rot;
  if (m.roll) {
    const step = 360 / m.n;
    const k = Math.round(rot / step);
    i = ((k % m.n) + m.n) % m.n;
    turn = rot - k * step;
  } else if (m.n > 1) {
    i = Math.round(Math.min(1, Math.max(0, level)) * (m.n - 1));
  }
  const href = staticFile(`3d/${name}${m.n > 1 ? `-${String(i).padStart(2, '0')}` : ''}.webp`);

  React.useLayoutEffect(() => {
    const h = delayRender(`sprite 3D ${href}`);
    let done = false;
    const end = () => {
      if (!done) {
        done = true;
        continueRender(h);
      }
    };
    load(href).then(() => requestAnimationFrame(() => requestAnimationFrame(end)));
    return end;
  }, [href]);

  if (s <= 0 || op <= 0) return null;
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${turn}) scale(${s})`} opacity={op}>
      <image href={href} x={-m.w / 2} y={-m.w / 2} width={m.w} height={m.w} />
    </g>
  );
};
