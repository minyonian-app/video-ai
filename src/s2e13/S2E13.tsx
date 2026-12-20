import React from 'react';
import { AbsoluteFill, Audio, Img, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { FONT, FPS } from '../Board';
import { ez, lerp, win, out3, sine, back, in3 } from '../motion';
import * as L from '../shared/library';
import { LIB_COL } from '../shared/library';
import { FlatVirus, FlatCell, SHAPE_COL, Star } from '../shared/shapes';
import { Actor, Baby } from '../shared/actor';
import type { Pose, ActorRole } from '../shared/actor';
import { CUES, CLOSE, SCENE_T, T, TE, CL, EP_DUR } from './timeline';

export const S2E13_FRAMES = Math.ceil(EP_DUR * FPS);

const useFonts = () => {
  const [handle] = React.useState(() => delayRender('fontsArv'));
  React.useEffect(() => {
    const defs: [number, string][] = [
      [400, 'plus-jakarta-sans-latin-400-normal.woff2'],
      [600, 'plus-jakarta-sans-latin-600-normal.woff2'],
      [800, 'plus-jakarta-sans-latin-800-normal.woff2'],
    ];
    Promise.all(
      defs.map(async ([w, file]) => {
        const ff = new FontFace('Plus Jakarta Sans', `url(${staticFile('fonts/' + file)})`, { weight: String(w) });
        await ff.load();
        document.fonts.add(ff);
      }),
    )
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
  }, [handle]);
};


// ---------------- sumber data baris sheet ----------------
// referensi: isi kolom `referensi` apa adanya (baris pertama = judul panel)
const REFERENSI = `Referensi

NIH HIVinfo. Preventing Perinatal Transmission of HIV During Pregnancy and Childbirth.
https://hivinfo.nih.gov/understanding-hiv/fact-sheets/preventing-perinatal-transmission-hiv-during-pregnancy-and-childbirth
ClinicalInfo (NIH). Recommendations for the Use of Antiretroviral Drugs During Pregnancy and Interventions to Reduce Perinatal HIV Transmission.
https://clinicalinfo.hiv.gov/en/guidelines/perinatal/introduction`;

const parseRefs = (raw: string) => {
  const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
  const title = lines[0];
  const items: { n: string; c: string; u: string }[] = [];
  for (const l of lines.slice(1)) {
    if (/^https?:\/\//.test(l) && items.length) items[items.length - 1].u += (items[items.length - 1].u ? ' ' : '') + l;
    else items.push({ n: '', c: l, u: '' });
  }
  return { title, items };
};

// ---------------- latar gradien (bergeser halus tiap adegan) ----------------
type Grad = [string, string, string];
const CLOSE_GRAD: Grad = ['#0A2540', '#0F3B66', '#0B4F63'];
const B1: Grad = ['#0A1F3D', '#123A60', '#17506F']; // biru laut
const B2: Grad = ['#0D1B45', '#1E2F6B', '#2B4A85']; // biru tua
const B3: Grad = ['#14183F', '#2A2A6B', '#3B4A8A']; // indigo
const B4: Grad = ['#08283A', '#0F4A5C', '#167A80']; // teal
const BG: Grad[] = [B1, B3, B3, B4, B1, B2, B4, B1, B1, B3, B4, B4, B3];

const GRADS: { t: number; c: Grad }[] = [...BG.map((c, i) => ({ t: SCENE_T[i], c })), { t: CLOSE, c: CLOSE_GRAD }];
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
};
const gradAt = (t: number): Grad => {
  let i = 0;
  for (let j = 1; j < GRADS.length; j++) if (t >= GRADS[j].t) i = j;
  const prev = GRADS[Math.max(0, i - 1)].c;
  const cur = GRADS[i].c;
  const k = i === 0 ? 1 : Math.min(1, (t - GRADS[i].t) / 1.4);
  const e = k * k * (3 - 2 * k);
  return [mix(prev[0], cur[0], e), mix(prev[1], cur[1], e), mix(prev[2], cur[2], e)];
};

// zoom-out halus tiap layer baru masuk
const settle = (t: number) => {
  let z = 0;
  for (const T of [...SCENE_T]) if (t >= T) z += 0.03 * (1 - ez(t, T, T + 1.0, out3));
  return 1 + z;
};

// ---------------- pill & label ----------------
const PK = {
  virus: { bg: '#FF9C85', fg: '#3B1308' },
  cell: { bg: '#8FBDF7', fg: '#0E2A52' },
  recep: { bg: '#F4D77E', fg: '#4A3606' },
  arv: { bg: '#72E3D3', fg: '#063F38' },
  neutral: { bg: '#EAF2FB', fg: '#12304F' },
  gray: { bg: '#B9C3D0', fg: '#1D2A3A' },
  imun: { bg: '#B9A2F5', fg: '#26104F' },
} as const;
type KK = keyof typeof PK;
const pillW = (text: string, size: number) => text.length * size * 0.56 + size * 1.5;
const PillBox: React.FC<{ x: number; y: number; text: string; k: KK; size?: number; op: number }> = ({ x, y, text, k, size = 36, op }) => {
  const w = pillW(text, size);
  const h = size * 1.9;
  const left = Math.max(36, Math.min(1080 - 36 - w, x - w / 2));
  return (
    <div
      style={{
        position: 'absolute', left, top: y - h / 2, width: w, height: h, borderRadius: h / 2,
        background: PK[k].bg, color: PK[k].fg, fontFamily: FONT, fontWeight: 800, fontSize: size,
        display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap',
        opacity: op, transform: `scale(${0.88 + 0.12 * op})`, boxShadow: '0 8px 22px rgba(0,0,0,0.28)',
      }}
    >
      {text}
    </div>
  );
};

// pill versi SVG (dipakai di dalam adegan SVG)
const SvgPill: React.FC<{ x: number; y: number; text: string; k: KK; size?: number; op: number }> = ({ x, y, text, k, size = 36, op }) => {
  if (op < 0.01) return null;
  const w = pillW(text, size);
  const h = size * 1.9;
  const cx = Math.max(36 + w / 2, Math.min(1080 - 36 - w / 2, x));
  return (
    <g transform={`translate(${cx} ${y}) scale(${0.88 + 0.12 * op})`} opacity={op} style={{ filter: 'drop-shadow(0 8px 10px rgba(0,0,0,0.28))' }}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={PK[k].bg} />
      <text x={0} y={size * 0.36} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={size} fill={PK[k].fg}>{text}</text>
    </g>
  );
};

// legenda kontekstual (hanya visual abstrak): pill kecil di y=250, titik warna + label, maks 3 item
const LegendBox: React.FC<{ t: number; a: number; b: number; items: [string, string][] }> = ({ t, a, b, items }) => {
  const k = win(t, a, b, 0.5);
  if (k < 0.01) return null;
  return (
    <div style={{ position: 'absolute', top: 250, width: '100%', display: 'flex', justifyContent: 'center', opacity: 0.92 * k }}>
      <div style={{ display: 'flex', gap: 34, background: 'rgba(8,24,46,0.38)', borderRadius: 999, padding: '12px 30px', fontFamily: FONT, fontWeight: 600, fontSize: 28, color: '#EAF2FB' }}>
        {items.map(([c, label]) => (
          <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 18, height: 18, borderRadius: 9, background: c }} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
};
// ---------------- subtitle (narasi_final persis) ----------------
const ACC: Record<string, string> = {
  cd4: '#8FBDF7', hiv: '#FFB7A5', viral: '#FFB7A5', load: '#FFB7A5', virus: '#FFB7A5', rna: '#FFB7A5', arv: '#72E3D3', obat: '#72E3D3',
  reverse: '#72E3D3', transcriptase: '#72E3D3', integrase: '#72E3D3', protease: '#72E3D3', dolutegravir: '#72E3D3',
  odhiv: '#FFB7A5', prep: '#86D0F5', nrti: '#72E3D3', nnrti: '#72E3D3', pep: '#72E3D3', tld: '#72E3D3',
};
const Sub: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(' ').map((w, i) => {
      const c = ACC[w.toLowerCase().replace(/[^a-z0-9]/g, '')];
      return (
        <React.Fragment key={i}>
          {i > 0 ? ' ' : ''}
          <span style={{ whiteSpace: 'nowrap', ...(c ? { color: c, fontWeight: 800 } : {}) }}>{w}</span>
        </React.Fragment>
      );
    })}
  </>
);

const PAS = '#7ED6A8';
const pr = (t: number, a: number, b: number, e: (x: number) => number = out3) => ez(t, a, b, e);
const pop = (t: number, a: number, d = 0.4) => pr(t, a, a + d, back);
// interpolasi piecewise halus antar keyframe [waktu, nilai]
const kf = (t: number, pts: [number, number][]) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i], [b, vb] = pts[i + 1];
    if (t < b) {
      const k = (t - a) / (b - a);
      return lerp(va, vb, k * k * (3 - 2 * k));
    }
  }
  return pts[pts.length - 1][1];
};
const Virus: React.FC<{ x: number; y: number; r: number; dim?: number; t: number; seed?: number }> = ({ x, y, r, dim = 1, t, seed = 0 }) =>
  r < 2 || dim < 0.01 ? null : <FlatVirus cx={x} cy={y} r={r} dim={dim} rot={t * 5 + seed * 40} />;

// ================= komponen episode ini =================
const GROUND = 1440;
const INK = '#173A5E';
const gyc = (gy: number, s: number) => gy - 354 * s;
const lin = (x: number) => x;
const C_A = '#F4D77E'; // sebelum kehamilan
const C_B = '#F4A6C8'; // kehamilan
const C_C = '#FFE9A8'; // menyusui
const C_ARV = '#72E3D3';
const DROP_D = 'M 0 -90 C 40 -34 64 -6 64 30 A 64 64 0 0 1 -64 30 C -64 -6 -40 -34 0 -90 Z';

// ibu (ODHIV, perempuan = pink): lensa virus di dada, lensa kehamilan di perut berisi bayi kecil
const MS = 0.9;
const MX = 380;
const MCY = gyc(GROUND, MS);
const LENS_Y = MCY - 120 * MS;
const BELLY_Y = MCY - 10 * MS;
const DS = 0.88;
const DX = 880;
const BS = 0.8; // skala Baby (tinggi sekitar 320*s)
const P0 = { x: MX + 48, y: LENS_Y + 6 }; // titik keluar virus dari dada ibu
const P1 = { x: 640, y: 1235 }; // arah bayi

const Mother: React.FC<{ t: number; vk: number; bl: number; pose: Pose; op: number }> = ({ t, vk, bl, pose, op }) => {
  if (op < 0.01) return null;
  return (
    <g opacity={op}>
      <Actor cx={MX} cy={MCY} s={MS} role="pink" pose={pose} />
      <circle cx={MX} cy={LENS_Y} r={52 * MS} fill="#fff" opacity={0.38} />
      <FlatVirus cx={MX} cy={LENS_Y} r={25 * MS * vk} rot={t * 14} />
      {bl > 0.02 && <circle cx={MX} cy={BELLY_Y} r={46 * MS * bl} fill="#fff" opacity={0.4} />}
    </g>
  );
};

// teardrop (air susu ibu) statis dengan virus, disilang
const Drop: React.FC<{ x: number; y: number; s: number; color: string; op: number; t: number }> = ({ x, y, s, color, op, t }) =>
  s < 0.02 || op < 0.01 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
      <path d={DROP_D} fill={color} />
      <ellipse cx={-30} cy={22} rx={9} ry={18} fill="#fff" opacity={0.35} transform="rotate(20 -30 22)" />
      <FlatVirus cx={4} cy={30} r={29} rot={t * 24} />
    </g>
  );

// ---------------- garis tahap persiapan (satu bar bersambung + pita ARV yang memanjang) ----------------
const TL = { x0: 70, x1: 1010, y: 600, h: 96, a: 390, k: 750 };

const Stage: React.FC<{ t: number }> = ({ t }) => {
  const t5 = CL(5, 1);
  // ---------- ibu ----------
  const mop = pop(t, 0.05, 0.5);
  const vk = kf(t, [[0, 1], [CL(3, 1) + 2.2, 1], [CL(3, 1) + 3.6, 0.42]]);
  const bl = pr(t, t5 + 2.6, t5 + 3.4, sine) * (1 - pr(t, T(8) + 0.3, T(8) + 1.0, sine));
  const q = pr(t, 0.3, 0.9, sine) * (1 - pr(t, T(2) - 0.1, T(2) + 0.3));
  const yes = pr(t, T(2) + 0.05, T(2) + 0.45, sine) * (1 - pr(t, T(3) - 0.2, T(3) + 0.3));
  const take = pr(t, t5 + 0.2, t5 + 0.8, sine) * (1 - pr(t, t5 + 1.6, t5 + 2.2, sine));
  const bh = pr(t, t5 + 3.4, t5 + 4.2, sine) * (1 - pr(t, T(8), T(8) + 0.6, sine));
  const tilt9 = pr(t, T(9), T(9) + 0.5, sine) * (1 - pr(t, T(10) - 0.2, T(10) + 0.3));
  const nod11 = pr(t, T(11) + 0.1, T(11) + 0.5, sine) * (1 - pr(t, T(11) + 1.3, T(11) + 1.8)) + pr(t, T(14) + 0.1, T(14) + 0.5, sine) * (1 - pr(t, T(14) + 1.8, T(14) + 2.3));
  const mPose: Pose = {
    head: 14 * q + 12 * tilt9 + 8 * nod11,
    lean: 6 * q + 4 * tilt9,
    armL: [7 + 140 * yes + 10 * bh, -80 * bh, 0],
    armR: [7 + 15 * bh + 15 * take, -80 * bh - 100 * take, 0],
  };

  // ---------- bayi (satu objek sepanjang episode: berdiri, masuk ke perut, lahir lagi) ----------
  const xStand = kf(t, [[0, 1300], [1.4, 1300], [2.5, 700], [T(2) + 0.15, 700], [T(2) + 0.9, 640], [T(7), 640], [T(8) - 0.2, 540]]);
  const inb = pr(t, t5 + 2.8, t5 + 3.9, sine) * (1 - pr(t, T(8) + 0.05, T(8) + 1.0, sine));
  const bs = lerp(BS, 0.12, inb);
  const bx = lerp(xStand, MX, inb);
  const by = lerp(GROUND - 160 * bs, BELLY_Y, inb) - 90 * Math.sin(inb * Math.PI);
  const bHead = 8 * pr(t, T(10) + 1.4, T(10) + 1.9, sine) * (1 - pr(t, T(11), T(11) + 0.4));

  // ---------- dokter (ungu): masuk di kalimat 3 ----------
  const dx = kf(t, [[0, 1350], [CL(3, 0) + 0.05, 1350], [CL(3, 0) + 1.1, DX]]);
  const dPose: Pose = { head: 8 * nod11 };

  // ---------- kalimat 3: virus mengancam turun, ARV masuk ----------
  const dots = [0, 1, 2].map((i) => {
    const k = pr(t, CL(3, 1) + 0.15 + i * 0.4, CL(3, 1) + 1.15 + i * 0.4, sine);
    return { x: lerp(P0.x, P1.x - 20, k), y: lerp(P0.y, P1.y - 30, k) + Math.sin(i * 2 + t * 6) * 4, o: k > 0.01 && k < 0.99 ? Math.min(1, k * 4) * (1 - pr(k, 0.8, 1)) : 0 };
  });
  const kLow = pr(t, CL(3, 1) + 5.0, CL(3, 1) + 5.8, sine);
  const dotLow = { x: lerp(P0.x, P1.x - 20, kLow * 0.3), y: lerp(P0.y, P1.y - 30, kLow * 0.3), o: kLow > 0.01 && kLow < 0.99 ? Math.min(1, kLow * 4) * (1 - pr(kLow, 0.5, 1)) : 0 };
  const tab3p = pop(t, CL(3, 1) + 1.6, 0.4);
  const fly3 = pr(t, CL(3, 1) + 2.3, CL(3, 1) + 3.0, sine);
  const tab3x = lerp(MX + 140, MX + 10, fly3), tab3y = lerp(LENS_Y - 40, LENS_Y, fly3);
  const tab3o = t > CL(3, 1) + 1.6 && fly3 < 0.99 ? tab3p : 0;

  // ---------- kalimat 4: perisai menahan virus ----------
  const sh = pop(t, T(4) + 0.2, 0.45) * (1 - pr(t, T(5) - 0.3, T(5) + 0.2));
  const fwd = pr(t, CL(4, 1), CL(4, 1) + 0.75, in3);
  const bck = pr(t, CL(4, 1) + 0.8, CL(4, 1) + 1.5, out3);
  const prog4 = 0.55 * fwd * (1 - bck);
  const dot4 = { x: lerp(P0.x, P1.x - 20, prog4), y: lerp(P0.y, P1.y - 30, prog4), o: fwd > 0.01 && bck < 0.99 ? 1 : 0 };
  const shWob = 1 + 0.12 * Math.sin(Math.max(0, t - (CL(4, 1) + 0.7)) * 26) * (t > CL(4, 1) + 0.7 && t < CL(4, 1) + 1.2 ? 1 : 0);
  const okb4 = pop(t, CL(4, 1) + 1.5, 0.4) * (1 - pr(t, T(5) - 0.3, T(5) + 0.2));

  // ---------- kalimat 5: garis tahap persiapan + pita ARV ----------
  const a5 = T(5) - 0.1;
  const draw = pr(t, a5, a5 + 1.0, sine);
  const exit5 = pr(t, T(6) - 0.15, T(6) + 0.45, in3);
  const bandEnd = lerp(TL.x0, TL.x1, ez(t, t5 + 0.1, t5 + 5.9, lin));
  const bandOn = t > t5 + 0.1 ? 1 : 0;
  const actA = 1, actB = 0.5 + 0.5 * pr(t, t5 + 1.9, t5 + 2.4), actC = 0.5 + 0.5 * pr(t, t5 + 4.1, t5 + 4.6);
  const ww = TL.x1 - TL.x0;
  const tabTip = pr(t, t5 + 0.05, t5 + 0.5) * (1 - pr(t, t5 + 5.9, t5 + 6.2));

  // ---------- kalimat 6 dan 7: tabung darah (viral load) ----------
  const tube = pop(t, CL(6, 1) + 0.1, 0.45) * (1 - pr(t, T(8) - 0.3, T(8) + 0.1));
  const tubeVirus = tube * (1 - pr(t, CL(7, 1) + 3.4, CL(7, 1) + 3.8));
  const ok6 = pop(t, CL(6, 2) + 0.1, 0.45) * (1 - pr(t, T(7) - 0.3, T(7) + 0.1));
  const cal7 = pop(t, CL(7, 1) + 0.15, 0.5) * (1 - pr(t, T(8) - 0.3, T(8) + 0.1));
  const q7 = pop(t, CL(7, 1) + 3.6, 0.45) * (1 - pr(t, T(8) - 0.3, T(8) + 0.1));

  // ---------- kalimat 8: bayi lahir, obat dalam enam jam ----------
  const tab8p = pop(t, CL(8, 1) + 0.4, 0.4);
  const fly8 = pr(t, CL(8, 1) + 1.1, CL(8, 1) + 1.8, sine);
  const tab8x = lerp(640, 545, fly8), tab8y = lerp(1160, 1235, fly8);
  const tab8o = t > CL(8, 1) + 0.4 && fly8 < 0.99 ? tab8p : 0;
  const ok8 = pop(t, CL(8, 1) + 1.5, 0.4) * (1 - pr(t, T(9) - 0.2, T(9) + 0.2));
  const clock = pop(t, CL(8, 2) + 0.1, 0.5) * (1 - pr(t, T(9) - 0.2, T(9) + 0.2));
  const cfrac = 0.5 * pr(t, CL(8, 2) + 0.4, CL(8, 2) + 1.9, sine);

  // ---------- kalimat 9 dan 10: menyusui, pengganti ASI ----------
  const q9 = pop(t, CL(9, 1), 0.45) * (1 - pr(t, T(10) - 0.15, T(10) + 0.25));
  const bt = 0;
  const bottle = t >= T(10) + 0.1 ? pop(t, T(10) + 0.1, 0.35) * (1 - pr(t, T(12) - 0.1, T(12) + 0.3)) : 0;
  const bx10 = 665, by10 = GROUND - 100;
  const asi = pop(t, T(10) + 2.1, 0.45) * (1 - pr(t, T(11) - 0.2, T(11) + 0.2));
  const asiX = pop(t, T(10) + 2.8, 0.45) * (1 - pr(t, T(11) - 0.2, T(11) + 0.2));
  const ok10 = pop(t, T(10) + 3.5, 0.45) * (1 - pr(t, T(11) - 0.2, T(11) + 0.2));

  // ---------- kalimat 11: bicara dengan dokter ----------
  const bubM = pop(t, T(11) + 0.1, 0.4) * (1 - pr(t, T(11) + 1.3, T(11) + 1.6));
  const bubD = pop(t, T(11) + 1.2, 0.4) * (1 - pr(t, TE(11) - 0.1, TE(11) + 0.3));

  // ---------- kalimat 12: obat teratur + pemantauan rutin ----------
  const a12 = T(12);
  const blis = pop(t, a12 + 0.1, 0.45) * (1 - pr(t, T(13) - 0.3, T(13) + 0.1));
  const taken = [a12 + 1.5, a12 + 1.9, a12 + 2.3].filter((x) => t > x).length;
  const cal12 = pop(t, a12 + 2.5, 0.45) * (1 - pr(t, T(13) - 0.3, T(13) + 0.1));
  const marks12 = [a12 + 2.75, a12 + 3.1, a12 + 3.45, a12 + 3.8].map((x, i) => (t > x ? [3, 10, 17, 24][i] : -1)).filter((x) => x >= 0);

  // ---------- kalimat 13: risiko turun jadi kurang dari satu persen ----------
  const a13 = CL(13, 1);
  const tabArvP = pop(t, T(13) + 0.1, 0.4);
  const flyA = pr(t, T(13) + 0.55, T(13) + 1.1, sine);
  const tabArv = t < T(13) + 1.12 ? tabArvP : 0;
  const chart = pop(t, a13 + 0.1, 0.5) * (1 - pr(t, T(14) - 0.3, T(14) + 0.1));
  const prog13 = pr(t, a13 + 0.35, a13 + 4.2, sine);
  const heart13 = pop(t, a13 + 4.6, 0.5) * (1 - pr(t, T(14) - 0.2, T(14) + 0.2));

  // ---------- kalimat 14: rencanakan dengan dokter sejak awal ----------
  const cal14 = pop(t, CL(14, 1) + 0.15, 0.5);
  const mark14 = t > CL(14, 1) + 0.9 ? [0] : [];
  const bubM14 = pop(t, T(14) + 0.1, 0.4) * (1 - pr(t, T(14) + 1.5, T(14) + 1.8));
  const bubD14 = pop(t, T(14) + 1.4, 0.4) * (1 - pr(t, T(14) + 2.8, T(14) + 3.2));

  // ---------- kalimat 1 dan 2: pertanyaan lalu jawaban ----------
  const q1 = pop(t, 0.5, 0.45) * (1 - pr(t, T(2) - 0.05, T(2) + 0.25));
  const ok2 = pop(t, T(2) + 0.1, 0.5) * (1 - pr(t, T(3) - 0.3, T(3) + 0.1));
  const heart2 = pop(t, T(2) + 0.5, 0.5) * (1 - pr(t, T(3) - 0.3, T(3) + 0.1));

  return (
    <>
      <rect x={0} y={GROUND} width={1080} height={1920 - GROUND} fill="#030E26" opacity={0.34} />
      <Mother t={t} vk={vk} bl={bl} pose={mPose} op={Math.min(1, mop * 3)} />
      <Baby cx={bx} cy={by} s={bs} role="yellow" head={bHead} armUp={yes} />
      <Actor cx={dx} cy={gyc(GROUND, DS)} s={DS} role="purple" pose={dPose} />
      {/* kalimat 1-2 */}
      <L.SpeechBubble cx={470} cy={560} s={1.1 * q1} op={q1} tail="l" text="?" w={200} />
      <L.CheckBadge cx={600} cy={640} s={0.85 * ok2} op={ok2} />
      <L.Heart cx={540} cy={1075} s={0.5 * heart2} op={heart2} color="#FF9EC4" />
      {/* kalimat 3 */}
      {dots.map((d, i) => d.o > 0.01 && <g key={i} opacity={d.o}><FlatVirus cx={d.x} cy={d.y} r={15} rot={t * 40 + i * 50} /></g>)}
      {dotLow.o > 0.01 && <g opacity={dotLow.o}><FlatVirus cx={dotLow.x} cy={dotLow.y} r={13} rot={t * 40} /></g>}
      {tab3o > 0.01 && <L.Tablet cx={tab3x} cy={tab3y} s={0.95 * (1 - 0.6 * fly3)} op={tab3o} rot={-30} />}
      {/* kalimat 4 */}
      <g transform={`translate(535 1125) scale(${0.55 * sh * shWob})`} opacity={sh}><L.Shield cx={0} cy={0} /></g>
      {dot4.o > 0.01 && <FlatVirus cx={dot4.x} cy={dot4.y} r={16} rot={t * 40} />}
      <L.CheckBadge cx={640} cy={1100} s={0.5 * okb4} op={okb4} />
      {/* kalimat 5: garis tahap persiapan */}
      {draw > 0.01 && exit5 < 0.995 && (
        <g opacity={1 - exit5} transform={`translate(0 ${-exit5 * 160})`}>
          <defs>
            <clipPath id="tlclip13">
              <rect x={TL.x0} y={TL.y - TL.h / 2 - 4} width={ww * draw} height={TL.h + 90} />
            </clipPath>
          </defs>
          <g clipPath="url(#tlclip13)">
            <rect x={TL.x0} y={TL.y - TL.h / 2} width={TL.a - TL.x0 + 40} height={TL.h} rx={40} fill={C_A} opacity={actA} />
            <rect x={TL.a} y={TL.y - TL.h / 2} width={TL.k - TL.a} height={TL.h} fill={C_B} opacity={actB} />
            <rect x={TL.k - 40} y={TL.y - TL.h / 2} width={TL.x1 - TL.k + 40} height={TL.h} rx={40} fill={C_C} opacity={actC} />
            <text x={(TL.x0 + TL.a) / 2 - 10} y={TL.y + 11} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={30} fill={INK}>sebelum kehamilan</text>
            <text x={(TL.a + TL.k) / 2} y={TL.y + 12} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={36} fill={INK} opacity={actB * 1.4 > 1 ? 1 : actB * 1.4}>kehamilan</text>
            <text x={(TL.k + TL.x1) / 2 + 12} y={TL.y + 12} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={34} fill={INK} opacity={actC * 1.4 > 1 ? 1 : actC * 1.4}>menyusui</text>
          </g>
          <line x1={TL.x0} y1={TL.y + TL.h / 2 + 84} x2={TL.x1 - 26} y2={TL.y + TL.h / 2 + 84} stroke="#EAF2FB" strokeOpacity={0.6} strokeWidth={6} strokeLinecap="round" />
          <polygon points={`${TL.x1},${TL.y + TL.h / 2 + 84} ${TL.x1 - 26},${TL.y + TL.h / 2 + 70} ${TL.x1 - 26},${TL.y + TL.h / 2 + 98}`} fill="#EAF2FB" opacity={0.6} />
          {bandOn > 0 && (
            <>
              <rect x={TL.x0} y={TL.y + TL.h / 2 + 18} width={Math.max(0, bandEnd - TL.x0)} height={38} rx={19} fill={C_ARV} />
              {bandEnd - TL.x0 > 240 && <text x={TL.x0 + 28} y={TL.y + TL.h / 2 + 46} fontFamily={FONT} fontWeight={800} fontSize={28} fill="#063F38">terapi ARV</text>}
            </>
          )}
        </g>
      )}
      {tabTip > 0.01 && exit5 < 0.99 && <L.Tablet cx={Math.max(TL.x0 + 30, bandEnd)} cy={TL.y + TL.h / 2 + 37 - exit5 * 160} s={0.5 * tabTip} op={tabTip * (1 - exit5)} />}
      {/* kalimat 6-7 */}
      <L.BloodTube cx={800} cy={680} s={0.8 * tube} op={tube} level={0.7} />
      {tubeVirus > 0.01 && <FlatVirus cx={800} cy={622} r={13 * tubeVirus} rot={t * 20} />}
      <L.CheckBadge cx={MX + 195} cy={BELLY_Y - 40} s={0.75 * ok6} op={ok6} />
      <L.Calendar cx={470} cy={640} s={0.95 * cal7} op={cal7} marks={[24]} markColor="#FF9EC4" />
      <L.SpeechBubble cx={820} cy={485} s={0.75 * q7} op={q7} tail="l" text="?" w={170} />
      {/* kalimat 8 */}
      {tab8o > 0.01 && <L.Tablet cx={tab8x} cy={tab8y} s={0.9 * (1 - 0.6 * fly8)} op={tab8o} rot={-30} />}
      <L.CheckBadge cx={640} cy={1225} s={0.5 * ok8} op={ok8} />
      <L.Clock cx={880} cy={640} s={0.95 * clock} op={clock} frac={cfrac} hour={12 * cfrac} />
      {/* kalimat 9-10 */}
      <L.SpeechBubble cx={470} cy={520} s={0.9 * q9} op={q9} tail="l" text="?" w={170} />
      {bottle > 0.01 && <L.BabyBottle cx={bx10} cy={by10} s={0.8 * bottle} op={Math.min(1, bottle)} rot={0} />}
      <Drop x={640} y={880} s={0.85 * asi} color="#FFE9A8" op={asi} t={t} />
      <L.CrossBadge cx={705} cy={845} s={0.55 * asiX} op={asiX} />
      <L.CheckBadge cx={640} cy={1100} s={0.5 * ok10} op={ok10} />
      {/* kalimat 11 */}
      <L.SpeechBubble cx={450} cy={600} s={0.8 * bubM} op={bubM} tail="l" w={260} />
      <L.SpeechBubble cx={790} cy={600} s={0.8 * bubD} op={bubD} tail="r" w={260} />
      {/* kalimat 12 */}
      <L.Blister cx={330} cy={590} s={0.85 * blis} op={blis} taken={taken} />
      <L.Calendar cx={790} cy={640} s={0.9 * cal12} op={cal12} marks={marks12} markColor="#72E3D3" />
      {/* kalimat 13 */}
      {tabArv > 0.01 && <L.Tablet cx={lerp(MX + 140, MX + 10, flyA)} cy={lerp(LENS_Y - 40, LENS_Y, flyA)} s={0.95 * tabArv * (1 - 0.6 * flyA)} op={tabArv * (1 - 0.7 * flyA)} rot={-30} />}
      <L.LineChart cx={540} cy={560} s={0.75 * chart} op={chart} w={500} h={380} points={[0.92, 0.78, 0.6, 0.42, 0.26, 0.14, 0.07, 0.04]} progress={prog13} color={LIB_COL.bad} smooth />
      <L.Heart cx={540} cy={1075} s={0.5 * heart13} op={heart13} color="#FF9EC4" />
      {/* kalimat 14 */}
      <L.Calendar cx={660} cy={640} s={0.95 * cal14} op={cal14} marks={mark14} markColor="#72E3D3" />
      <L.SpeechBubble cx={400} cy={600} s={0.7 * bubM14} op={bubM14} tail="l" w={190} />
      <L.SpeechBubble cx={900} cy={600} s={0.7 * bubD14} op={bubD14} tail="r" w={190} />
    </>
  );
};

const PILLS: { a: number; b: number; text: string; k: KK; x: number; y: number; size?: number }[] = [
  { a: CL(3, 1) + 1.7, b: CL(3, 1) + 3.5, text: 'ARV', k: 'arv', x: 690, y: 760, size: 44 },
  { a: CL(3, 1) + 3.8, b: T(4) - 0.3, text: 'sangat rendah', k: 'neutral', x: 690, y: 760, size: 38 },
  { a: CL(6, 1) + 0.3, b: T(7) - 0.2, text: 'viral load rendah', k: 'neutral', x: 790, y: 500, size: 36 },
  { a: CL(7, 1) + 0.3, b: CL(7, 1) + 2.5, text: 'caesar terencana', k: 'neutral', x: 470, y: 470, size: 36 },
  { a: CL(7, 1) + 2.4, b: T(8) - 0.3, text: 'minggu ke-38', k: 'neutral', x: 470, y: 470, size: 38 },
  { a: CL(8, 1) + 0.6, b: CL(8, 1) + 2.4, text: 'obat', k: 'arv', x: 610, y: 1050, size: 40 },
  { a: CL(8, 2) + 0.5, b: T(9) - 0.2, text: 'enam jam pertama', k: 'neutral', x: 840, y: 470, size: 36 },
  { a: CL(9, 1) + 0.5, b: T(10) - 0.2, text: 'menyusui', k: 'neutral', x: 470, y: 690, size: 40 },
  { a: T(10) + 2.2, b: T(11) - 0.2, text: 'air susu ibu (ASI)', k: 'neutral', x: 650, y: 740, size: 34 },
  { a: T(12) + 1.4, b: T(13) - 0.3, text: 'kepatuhan minum obat', k: 'neutral', x: 330, y: 440, size: 34 },
  { a: T(12) + 2.6, b: T(13) - 0.3, text: 'pemantauan rutin', k: 'neutral', x: 790, y: 440, size: 34 },
  { a: CL(13, 1) + 0.5, b: T(14) - 0.3, text: 'risiko penularan', k: 'neutral', x: 540, y: 350, size: 38 },
  { a: CL(13, 1) + 3.8, b: T(14) - 0.3, text: 'kurang dari satu persen', k: 'arv', x: 720, y: 772, size: 36 },
  { a: CL(14, 1) + 0.6, b: CLOSE - 0.2, text: 'sejak awal', k: 'neutral', x: 660, y: 470, size: 40 },
];
const Pills: React.FC<{ t: number }> = ({ t }) => (
  <>
    {PILLS.map((p, i) => {
      const o = win(t, p.a, Math.min(p.b, CLOSE - 0.1), 0.3);
      return o > 0.01 ? <PillBox key={i} x={p.x} y={p.y} text={p.text} k={p.k} size={p.size} op={o} /> : null;
    })}
  </>
);

// ================= penutup: logo, referensi, Dukung dan follow kami =================
const Glyph: React.FC<{ name: string }> = ({ name }) => {
  if (name === 'ig')
    return (
      <svg width={34} height={34} viewBox="0 0 34 34">
        <rect x={5} y={5} width={24} height={24} rx={7} fill="none" stroke="#fff" strokeWidth={3} />
        <circle cx={17} cy={17} r={5.5} fill="none" stroke="#fff" strokeWidth={3} />
        <circle cx={24} cy={10} r={1.9} fill="#fff" />
      </svg>
    );
  if (name === 'yt')
    return (
      <svg width={34} height={34} viewBox="0 0 34 34">
        <rect x={3} y={8} width={28} height={18} rx={6} fill="#fff" />
        <polygon points="14,12 14,22 23,17" fill="#FF0000" />
      </svg>
    );
  if (name === 'th')
    return (
      <svg width={34} height={34} viewBox="0 0 34 34" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <circle cx={17} cy={17} r={4.6} />
        <path d="M21.6 17 V19.2 A3 3 0 0 0 27.5 19.2 V17 A10.5 10.5 0 1 0 22 26" />
      </svg>
    );
  return (
    <svg width={34} height={34} viewBox="0 0 34 34">
      <path d="M17 28 C6 20 4 13 8.5 9.5 C12 7 15.5 8.5 17 11.5 C18.5 8.5 22 7 25.5 9.5 C30 13 28 20 17 28 Z" fill="#fff" />
    </svg>
  );
};

const HeartIcon: React.FC<{ s?: number; c?: string }> = ({ s = 1, c = '#fff' }) => (
  <svg width={26 * s} height={26 * s} viewBox="0 0 34 34">
    <path d="M17 28 C6 20 4 13 8.5 9.5 C12 7 15.5 8.5 17 11.5 C18.5 8.5 22 7 25.5 9.5 C30 13 28 20 17 28 Z" fill={c} />
  </svg>
);

const PLATFORMS = [
  { key: 'ig', name: 'Instagram', handle: '@maknapositif', icon: 'linear-gradient(135deg,#FEDA75 0%,#FA7E1E 28%,#D62976 55%,#962FBF 78%,#4F5BD5 100%)', btn: '+ Follow', done: 'Following' },
  { key: 'yt', name: 'YouTube', handle: '@maknapositif', icon: '#FF0000', btn: '+ Subscribe', done: 'Subscribed' },
  { key: 'th', name: 'Threads', handle: '@maknapositif', icon: '#0B0B0F', btn: '+ Follow', done: 'Following' },
  { key: 'sw', name: 'Saweria', handle: 'saweria.co/maknapositif', icon: '#F97316', btn: 'Donate', done: 'Donate' },
];

const Check: React.FC = () => (
  <svg width={26} height={26} viewBox="0 0 26 26" style={{ marginRight: 6 }}>
    <path d="M5 13.5 L10.5 19 L21 7.5" fill="none" stroke="#14B8A6" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Closing: React.FC<{ t: number }> = ({ t }) => {
  const k = ez(t, CLOSE, CLOSE + 1.0, out3); // logo
  if (k < 0.01) return null;
  const kRef = ez(t, CLOSE + 0.7, CLOSE + 1.7, out3);
  const kBox = ez(t, CLOSE + 1.5, CLOSE + 2.5, out3);
  const refs = parseRefs(REFERENSI);
  const hasRef = refs.items.length > 0;
  const tRows = CLOSE + 2.2;
  const tPress = tRows + 4 * 0.15 + 1.2;
  const pressed = t >= tPress + 0.25;
  const press = (t >= tPress && t < tPress + 0.5) ? 1 - 0.12 * Math.sin(((t - tPress) / 0.5) * Math.PI) : 1;
  const pulse = 1 + 0.045 * Math.sin(Math.max(0, t - tRows) * 4.2);
  const beat = 1 + 0.18 * Math.max(0, Math.sin(Math.max(0, t - tRows) * 5.2)) ** 3;
  return (
    <>
      <Img
        src={staticFile('logo-makna-positif.png')}
        style={{ position: 'absolute', left: 540 - 280, top: 60, width: 560, height: 560, opacity: k, transform: `scale(${0.96 + 0.04 * k})` }}
      />
      <div style={{ position: 'absolute', left: 60, top: 500, width: 960, display: 'flex', flexDirection: 'column', gap: 50 }}>
        {hasRef && (
          <div
            style={{
              borderRadius: 40, padding: '34px 46px 26px',
              background: 'linear-gradient(180deg, rgba(255,255,255,0.14), rgba(255,255,255,0.08))', boxShadow: '0 18px 50px rgba(0,0,0,0.25)',
              opacity: kRef, transform: `translateY(${(1 - kRef) * 20}px)`, fontFamily: FONT, color: '#EAF2FB',
            }}
          >
            <div style={{ fontWeight: 800, fontSize: 38, letterSpacing: 1, marginBottom: 18, color: '#FFFFFF' }}>{refs.title}</div>
            {refs.items.map((r, i) => (
              <div key={i} style={{ marginBottom: 16, display: 'flex', gap: 14 }}>
                {r.n && <div style={{ fontWeight: 800, fontSize: 25, color: '#72E3D3', width: 34, flexShrink: 0 }}>{r.n}.</div>}
                <div>
                  <div style={{ fontWeight: 400, fontSize: 25, lineHeight: 1.28 }}>{r.c}</div>
                  {r.u && <div style={{ fontWeight: 600, fontSize: 24, lineHeight: 1.25, color: '#8FBDF7', wordBreak: 'break-all' }}>{r.u}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
        <div
          style={{
            borderRadius: 40, padding: '34px 46px 20px',
            background: 'linear-gradient(180deg, rgba(255,255,255,0.14), rgba(255,255,255,0.08))', boxShadow: '0 18px 50px rgba(0,0,0,0.25)',
            opacity: kBox, transform: `translateY(${(1 - kBox) * 20}px)`, fontFamily: FONT, color: '#FFFFFF',
          }}
        >
          <div style={{ fontWeight: 800, fontSize: 38, marginBottom: 14 }}>Dukung dan follow kami</div>
          {PLATFORMS.map((p, i) => {
            const r = ez(t, tRows + i * 0.15, tRows + i * 0.15 + 0.55, out3);
            const isDonate = p.key === 'sw';
            const done = pressed && !isDonate;
            return (
              <div key={p.key} style={{ height: 82, display: 'flex', alignItems: 'center', opacity: r, transform: `translateY(${(1 - r) * 26}px)` }}>
                <div style={{ width: 58, height: 58, borderRadius: 16, background: p.icon, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transform: isDonate ? `scale(${beat})` : undefined }}>
                  <Glyph name={p.key} />
                </div>
                <div style={{ width: 190, marginLeft: 20, fontWeight: 600, fontSize: 30, flexShrink: 0 }}>{p.name}</div>
                <div style={{ fontWeight: 800, fontSize: 28, flex: 1, whiteSpace: 'nowrap' }}>{p.handle}</div>
                <div
                  style={{
                    width: 196, height: 52, borderRadius: 26, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 800, fontSize: 25, color: done ? '#14B8A6' : '#FFFFFF',
                    background: done ? 'rgba(8,24,46,0.55)' : isDonate ? '#F97316' : '#2F80ED',
                    transform: `scale(${isDonate ? pulse : press})`,
                  }}
                >
                  {done && <Check />}
                  {isDonate && <span style={{ marginRight: 8, display: 'flex' }}><HeartIcon s={0.9} /></span>}
                  {done ? p.done : p.btn}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};

// ================= komposisi =================
export const S2E13Full: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const t = f / FPS;
  const g = gradAt(t);
  const cue = CUES.find((c) => t >= c.a - 0.05 && t < c.b);
  const ck = cue ? Math.min(1, (t - cue.a + 0.05) / 0.18) : 0;
  const subOn = t < CLOSE - 0.05;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg,${g[0]} 0%,${g[1]} 55%,${g[2]} 100%)` }}>
      <AbsoluteFill style={{ background: 'radial-gradient(760px 760px at 50% 40%, rgba(120,190,255,0.22), transparent 70%)' }} />
      {t < CLOSE + 0.3 && (
        <AbsoluteFill style={{ opacity: 1 - ez(t, CLOSE - 0.1, CLOSE + 0.4) }}>
          <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', left: 0, top: 0 }}>
            <Stage t={t} />
          </svg>
          <Pills t={t} />
          <LegendBox t={t} a={0.5} b={5.0} items={[['#FF9C85', 'Virus HIV']]} />
        </AbsoluteFill>
      )}
      {subOn && cue && (
        <div style={{ position: 'absolute', left: 70, width: 940, top: 1462, height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: FONT, fontWeight: 600, fontSize: 42, lineHeight: 1.2, color: '#FFFFFF', textShadow: '0 3px 16px #000000AA', opacity: ck, transform: `translateY(${(1 - ck) * 10}px)` }}>
          <div><Sub text={cue.text} /></div>
        </div>
      )}
      <Closing t={t} />
      <Audio src={staticFile('vo/S2E13.mp3')} />
    </AbsoluteFill>
  );
};
