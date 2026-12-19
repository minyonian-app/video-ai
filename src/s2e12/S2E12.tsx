import React from 'react';
import { AbsoluteFill, Audio, Img, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { FONT, FPS } from '../Board';
import { ez, lerp, win, out3, sine, back, in3 } from '../motion';
import * as L from '../shared/library';
import { LIB_COL } from '../shared/library';
import { FlatVirus, FlatCell, SHAPE_COL, Star } from '../shared/shapes';
import { Actor, ActorSide } from '../shared/actor';
import type { SidePose } from '../shared/actor';
import { CUES, CLOSE, SCENE_T, T, TE, CL, CLE, EP_DUR } from './timeline';

export const S2E12_FRAMES = Math.ceil(EP_DUR * FPS);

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

Eunice Kennedy Shriver National Institute of Child Health and Human Development (NICHD). How is HIV not spread?
https://www.nichd.nih.gov/health/topics/hiv/conditioninfo/not-spread
National Institutes of Health, HIVinfo. Understanding HIV Transmission.
https://hivinfo.nih.gov/understanding-hiv/fact-sheets/understanding-hiv-transmission
Centers for Disease Control and Prevention. How HIV Spreads.
https://www.cdc.gov/hiv/causes/index.html
Centers for Disease Control and Prevention. Q&A: HIV survival outside the body (arsip 2009).
https://webarchive.library.unt.edu/eot2008/20090109222338/http:/www.cdc.gov/hiv/resources/qa/qa35.htm`;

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
const BG: Grad[] = [B4, B1, B4, B1, B3, B4, B2, B4, B1];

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
const URINE = '#F2D45C'; // air seni (tanpa virus)
const FL = { darah: '#F0616A', mani: '#F2F4F8', vagina: '#F4A6C8', dubur: '#FFC38A', asi: '#FFE9A8' };
const DROP_D = 'M 0 -90 C 40 -34 64 -6 64 30 A 64 64 0 0 1 -64 30 C -64 -6 -40 -34 0 -90 Z';
const Drop: React.FC<{ x: number; y: number; s?: number; color: string; op?: number; virus?: boolean; t?: number }> = ({ x, y, s = 1, color, op = 1, virus = true, t = 0 }) =>
  s < 0.02 || op < 0.01 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
      <path d={DROP_D} fill={color} />
      <ellipse cx={-30} cy={22} rx={9} ry={18} fill="#fff" opacity={0.35} transform="rotate(20 -30 22)" />
      {virus && <FlatVirus cx={4} cy={30} r={29} rot={t * 24} />}
    </g>
  );

// kelompok toilet + tokoh utama (kamu = biru duduk). Pusat panggul = pusat toilet; telapak menapak di garis tanah.
const OFF = -900;
const GS0 = 1.2;
const gxAt = (t: number) =>
  kf(t, [
    [0, 540], [T(5) + 0.1, 540], [T(5) + 0.9, OFF],
    [T(7) + 0.4, OFF], [T(7) + 1.3, 540],
    [T(8) - 0.35, 540], [T(8) + 0.45, OFF],
    [T(10), OFF], [T(10) + 0.9, 540],
    [T(11) - 0.55, 540], [T(11) + 0.25, OFF],
    [T(12) - 0.15, OFF], [T(12) + 0.75, 330],
    [T(13) - 0.1, 330], [T(13) + 0.7, 540],
    [T(15) - 0.55, 540], [T(15) + 0.25, OFF],
  ]);
const gsAt = (t: number) => kf(t, [[0, GS0], [T(11) + 0.25, GS0], [T(12) - 0.15, 0.78], [T(13) - 0.1, 0.78], [T(13) + 0.7, GS0]]);

const Floor: React.FC<{ op: number }> = ({ op }) => (op < 0.01 ? null : <rect x={-300} y={GROUND} width={1700} height={900} fill="#030E26" opacity={0.34 * op} />);

// gelembung "?" (hanya tanda tanya)
const Ask: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => (k < 0.01 ? null : <L.SpeechBubble cx={x} cy={y} s={1.25 * k} op={Math.min(1, k * 2)} tail="l" text="?" w={170} />);

// ---------------- lensa pembesar kontak dudukan-kulit (adegan 4) ----------------
const Lens: React.FC<{ t: number; cx: number; cy: number; k: number }> = ({ t, cx, cy, k }) => {
  if (k < 0.01) return null;
  const R = 200;
  const press = (t0: number) => {
    const d = t - t0;
    if (d < 0 || d > 0.9) return 0;
    return Math.sin((d / 0.9) * Math.PI);
  };
  const p = Math.max(press(T(4) + 0.75), press(T(4) + 1.7)); // virus menekan kulit lalu terpental
  const vy = -146 + 42 * p; // y virus di dalam lensa (0 = tengah lensa)
  const sq = 1 - 0.08 * p;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${0.3 + 0.7 * k})`} opacity={Math.min(1, k * 2)}>
      <defs>
        <clipPath id="lens12">
          <circle r={R} />
        </clipPath>
      </defs>
      <circle r={R + 16} fill="#EAF2FB" opacity={0.85} />
      <g clipPath="url(#lens12)">
        <rect x={-R} y={-R} width={2 * R} height={2 * R} fill="#E6ECF3" />
        <rect x={-R} y={-60} width={2 * R} height={66} fill="#F2C9A0" />
        <rect x={-R} y={6} width={2 * R} height={250} fill="#F7B7A0" />
        {[[-120, 70], [-30, 120], [70, 60], [140, 130], [-70, 170], [40, 175]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={20} fill="#F08A8A" opacity={0.65} />)}
        <g transform={`translate(0 ${vy + 0}) scale(${1 + 0.1 * p} ${sq})`}>
          <FlatVirus cx={0} cy={0} r={44} rot={t * 8} />
        </g>
      </g>
    </g>
  );
};

// ---------------- tiga jalur masuk (adegan 9) dan versi mini (adegan 10) ----------------
const LiningCells: React.FC<{ y: number; gapX: number; gap: number; h: number }> = ({ y, gapX, gap, h }) => {
  const cells: JSX.Element[] = [];
  const w = 120;
  for (let i = -1; i < 10; i++) {
    let x = i * (w + 10) - 4;
    if (x + w / 2 > gapX) x += gap;
    cells.push(<rect key={i} x={x} y={y - h / 2} width={w} height={h} rx={h * 0.36} fill="#F4A6C8" />);
  }
  return (
    <>
      <rect x={-20} y={y + h / 2 - 20} width={1120} height={h * 0.9} fill="#E58AA8" opacity={0.55} />
      {cells}
    </>
  );
};
const Skin: React.FC<{ y: number; h: number }> = ({ y, h }) => (
  <>
    <rect x={-20} y={y - h / 2} width={1120} height={h} fill="#F2C9A0" />
    <rect x={-20} y={y + h / 2} width={1120} height={90} fill="#F7B7A0" opacity={0.7} />
  </>
);
const Wound: React.FC<{ x: number; y: number; w?: number; d?: number }> = ({ x, y, w = 92, d = 74 }) => <polygon points={`${x - w / 2},${y} ${x + w / 2},${y} ${x},${y + d}`} fill="#C9434D" />;

const YA = 560, YB = 840, YC = 1300;
const Routes: React.FC<{ t: number }> = ({ t }) => {
  const inA = pr(t, T(9) + 0.15, T(9) + 0.85, out3), inB = pr(t, CL(9, 1) - 0.55, CL(9, 1) + 0.15, out3), inC = pr(t, CL(9, 2) - 0.45, CL(9, 2) + 0.25, out3);
  const out = pr(t, T(10) - 0.05, T(10) + 0.65, in3);
  if (t < T(9) || t > T(10) + 0.8) return null;
  // virus masuk lewat celah
  const vA = pr(t, CL(9, 0) + 1.5, CL(9, 0) + 2.3, sine);
  const vB = pr(t, CL(9, 1) + 0.0, CL(9, 1) + 0.8, sine);
  const push = pr(t, CL(9, 2) + 0.25, CL(9, 2) + 0.7, sine);
  const inj = pop(t, CL(9, 2) + 0.65, 0.4);
  const needle = pr(t, CL(9, 2) - 0.1, CL(9, 2) + 0.35, out3);
  return (
    <g>
      <g transform={`translate(${-(1 - inA) * 1100 - out * 1200} 0)`}>
        <LiningCells y={YA} gapX={540} gap={96} h={110} />
        <Virus x={540} y={lerp(380, YA + 120, vA)} r={34} t={t} />
      </g>
      <g transform={`translate(${(1 - inB) * 1100 + out * 1200} 0)`}>
        <Skin y={YB} h={110} />
        <Wound x={540} y={YB - 55} />
        <Virus x={540} y={lerp(722, YB + 10, vB)} r={34} t={t} seed={1} />
      </g>
      <g transform={`translate(${-(1 - inC) * 1100 - out * 1200} 0)`}>
        <Skin y={YC} h={110} />
        <g transform={`translate(0 ${-(1 - needle) * 70})`}>
          <L.Syringe cx={540} cy={1150} s={1.0} rot={90} fill={0.85 - 0.7 * push} />
        </g>
        {[[-46, 80], [0, 112], [46, 80]].map(([dx, dy], i) => <Virus key={i} x={540 + dx} y={YC + 35 + dy * 0.6} r={22 * inj} t={t} seed={i + 2} />)}
      </g>
    </g>
  );
};
const MiniChip: React.FC<{ x: number; y: number; kind: 'A' | 'B' | 'C'; k: number; kx: number }> = ({ x, y, kind, k, kx }) =>
  k < 0.01 ? null : (
    <g opacity={Math.min(1, k * 2)}>
      <g transform={`translate(${x} ${y}) scale(${0.4 + 0.6 * k})`}>
        <circle r={96} fill="#EAF2FB" opacity={0.92} />
        {kind === 'A' && (
          <>
            <rect x={-80} y={-6} width={160} height={40} rx={14} fill="#E58AA8" opacity={0.6} />
            {[-64, 24].map((cx, i) => <rect key={i} x={cx - 26} y={-30} width={52} height={50} rx={18} fill="#F4A6C8" />)}
            <rect x={-26} y={-30} width={0.01} height={1} fill="none" />
          </>
        )}
        {kind === 'B' && (
          <>
            <rect x={-80} y={-34} width={160} height={70} fill="#F2C9A0" />
            <Wound x={0} y={-34} w={56} d={46} />
          </>
        )}
        {kind === 'C' && (
          <>
            <rect x={-80} y={26} width={160} height={30} fill="#F2C9A0" />
            <L.Syringe cx={0} cy={-8} s={0.42} rot={90} fill={0.6} />
          </>
        )}
      </g>
      <L.CrossBadge cx={x + 72} cy={y - 76} s={0.56 * kx} op={kx} />
    </g>
  );

// ---------------- lab: tabung penuh virus + jam (adegan 11 dan 12) ----------------
const VGRID: [number, number][] = (() => {
  const a: [number, number][] = [];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) a.push([(c - 1) * 38 + (r % 2 ? 8 : -8), 800 + r * 52]);
  return a;
})();
const ORDER = [7, 10, 4, 15, 1, 13, 8, 16, 5, 11, 2, 14, 6, 17, 0, 9, 3, 12];
const Lab: React.FC<{ t: number; tx: number; sc: number }> = ({ t, tx, sc }) => {
  if (t < T(11) - 0.1 || t > T(13) + 1.2) return null;
  const inK = pr(t, T(11) + 0.15, T(11) + 0.9, out3);
  const high = (i: number) => pop(t, CL(11, 1) + 3.65 + (ORDER.indexOf(i) * 0.05), 0.35);
  const few = [4, 7, 13];
  const clock = pop(t, CL(11, 1) + 0.15, 0.45) * (1 - pr(t, T(12) - 0.2, T(12) + 0.2));
  const frac = 0.04 + 0.86 * pr(t, CL(11, 1) + 0.3, CL(11, 1) + 2.5, sine);
  return (
    <>
      <g transform={`translate(${tx} 1438) scale(${sc}) translate(-540 -1438)`} opacity={inK}>
        <rect x={280} y={1108} width={520} height={30} rx={15} fill="#DCE8F5" />
        <rect x={320} y={1138} width={28} height={300} rx={8} fill="#B3C7DC" />
        <rect x={732} y={1138} width={28} height={300} rx={8} fill="#B3C7DC" />
        <L.BloodTube cx={540} cy={880} s={1.9} level={0.8} />
        {VGRID.map(([dx, y], i) => {
          const k = few.includes(i) ? pop(t, T(11) + 0.9 + few.indexOf(i) * 0.25, 0.4) : high(i);
          return k > 0.01 ? <Virus key={i} x={540 + dx} y={y + 6} r={17 * k} t={t} seed={i} /> : null;
        })}
      </g>
      <L.Clock cx={850} cy={820} s={1.15 * clock} op={clock} frac={frac} hour={9} />
    </>
  );
};
const NotEq: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) =>
  k < 0.01 ? null : (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={Math.min(1, k * 2)}>
      <rect x={-48} y={-30} width={96} height={16} rx={8} fill="#EAF2FB" />
      <rect x={-48} y={14} width={96} height={16} rx={8} fill="#EAF2FB" />
      <line x1={-30} y1={52} x2={30} y2={-52} stroke="#FF6B5E" strokeWidth={14} strokeLinecap="round" />
    </g>
  );

// ---------------- panggung tunggal ----------------
const Stage: React.FC<{ t: number }> = ({ t }) => {
  const gx = gxAt(t), gs = gsAt(t);
  const py = GROUND - 200 * gs;
  const onK = Math.max(0, Math.min(1, (gx - OFF) / 800));
  const vigK = pr(t, T(15) - 0.3, T(15) + 0.4);
  const floorOp = Math.max(onK, vigK);

  // pose kamu (biru, duduk)
  const worry = pr(t, T(2) + 0.3, T(2) + 1.0, sine) * (1 - pr(t, T(3) - 0.2, T(3) + 0.4));
  const up = pr(t, CL(14, 1) + 0.5, CL(14, 1) + 1.2, sine);
  const pose: SidePose = {
    head: 16 * worry - 6 * up,
    lean: 6 * worry - 3 * up,
    legN: [90, 90, 0],
    legF: [86, 92, 0],
    armN: [8 + 32 * worry, 100 + 20 * worry, 0],
    armF: [6, 96, 0],
  };

  // virus di dudukan: muncul adegan 1, redup adegan 12-13
  const vOn = pop(t, 0.9, 0.45) * (1 - pr(t, T(15) - 0.6, T(15) - 0.2));
  const vDim = kf(t, [[0, 1], [T(12) - 0.3, 1], [T(12) + 1.6, 0.5], [T(13) + 0.3, 0.5], [T(13) + 2.4, 0.18]]);
  const vSz = kf(t, [[0, 1], [T(13) + 0.3, 1], [T(13) + 2.4, 0.7]]);
  const vPulse = t > 1.0 && t < T(3) ? 1 + 0.12 * Math.sin(t * 9) : 1;
  const vx = gx - 92 * gs, vr = 30 * gs * vSz * vPulse, vy = py + 46 * gs - vr;
  // halo perhatian di dudukan
  const haloSeat = Math.max(pop(t, 1.3, 0.4) * (1 - pr(t, T(2) - 0.15, T(2) + 0.25)), pop(t, CL(2, 0) + 2.4, 0.4) * (1 - pr(t, T(3) - 0.2, T(3) + 0.3)));
  // titik sentuh paha-dudukan
  const cpX = gx + 100 * gs, cpY = py + 50 * gs;
  const contact = pop(t, CL(3, 1) + 0.15, 0.4) * (1 - pr(t, T(5) - 0.4, T(5) - 0.1));
  const lensK = pop(t, T(4) + 0.1, 0.5) * (1 - pr(t, T(5) - 0.35, T(5) - 0.05));
  const LX = 810, LY = 640;
  const crossLens = pop(t, T(4) + 2.55, 0.45) * (1 - pr(t, T(5) - 0.35, T(5) - 0.05));

  // cipratan air seni (adegan 2): tetes digambar statis di dekat mangkuk (tanpa virus, tidak berpindah antar tokoh), hanya muncul dengan pop
  const splash = [[205, 40], [268, -12], [236, -78]].map(([dx, dy], i) => {
    const k = pop(t, CL(2, 0) + 3.1 + i * 0.22, 0.4) * (1 - pr(t, T(3) - 0.2, T(3) + 0.2));
    return { x: gx + dx * gs, y: py + dy * gs + Math.sin(t * 3 + i * 2) * 4 * k, o: k };
  });

  // adegan 5 dan 6: lima cairan
  const dropT = [CL(5, 1) + 0.25, CL(5, 2) + 0.1, CL(5, 3) + 0.1, CL(5, 4) + 0.1, CL(5, 5) + 0.05];
  const DROPS: { x: number; y: number; c: string; name: string }[] = [
    { x: 200, y: 740, c: FL.darah, name: 'darah' },
    { x: 540, y: 740, c: FL.mani, name: 'air mani' },
    { x: 880, y: 740, c: FL.vagina, name: 'cairan vagina' },
    { x: 370, y: 1090, c: FL.dubur, name: 'cairan rektal' },
    { x: 710, y: 1090, c: FL.asi, name: 'air susu ibu (ASI)' },
  ];
  const toRow = pr(t, T(6) - 0.05, T(6) + 0.8, sine);
  const fluidsOut = 1 - pr(t, T(7) - 0.1, T(7) + 0.3);
  const ur = pop(t, T(6) + 0.6, 0.5) * fluidsOut;
  const crUr = pop(t, CL(6, 0) + 1.55, 0.45) * fluidsOut;

  // adegan 8: sel target manusia + virus berkembang biak
  const cellK = pop(t, T(8) + 0.1, 0.5) * (1 - pr(t, T(9) - 0.25, T(9) + 0.25));
  const dock = pr(t, T(8) + 0.9, T(8) + 1.9, sine);
  const vdx = lerp(-120, 228, dock);
  const budK = [pop(t, T(8) + 2.35, 0.5), pop(t, T(8) + 2.8, 0.5)];
  const budPos = [pr(t, T(8) + 2.35, T(8) + 3.1, sine), pr(t, T(8) + 2.8, T(8) + 3.5, sine)];
  const cellFade = 1 - pr(t, T(9) - 0.3, T(9) + 0.1);

  const crSurf = pop(t, T(13) + 1.3, 0.45) * (1 - pr(t, T(14) - 0.2, T(14) + 0.2));
  // adegan 14: dua penanda "bukan jalur"
  const c1 = pop(t, CL(14, 1) + 0.1, 0.45) * (1 - pr(t, T(15) - 0.5, T(15) - 0.1));
  const x1 = pop(t, CL(14, 1) + 1.0, 0.45) * (1 - pr(t, T(15) - 0.5, T(15) - 0.1));
  const c2 = pop(t, CL(14, 1) + 1.55, 0.45) * (1 - pr(t, T(15) - 0.5, T(15) - 0.1));
  const x2 = pop(t, CL(14, 1) + 2.8, 0.45) * (1 - pr(t, T(15) - 0.5, T(15) - 0.1));

  // adegan 15: tiga jalur utama
  const v1 = pop(t, CL(15, 0) + 1.5, 0.5), v2 = pop(t, CL(15, 1) + 0.05, 0.5), v3 = pop(t, CL(15, 2) + 0.05, 0.5);
  const swapA = pr(t, CL(15, 1) + 0.45, CL(15, 1) + 0.95, sine), swapB = pr(t, CL(15, 1) + 1.0, CL(15, 1) + 1.5, sine);

  const labTx = kf(t, [[0, 540], [T(12) - 0.2, 540], [T(12) + 0.7, 810], [T(13) - 0.1, 810], [T(13) + 0.8, 1500]]);
  const labSc = kf(t, [[0, 1], [T(12) - 0.2, 1], [T(12) + 0.7, 0.62]]);
  const neq = pop(t, CL(12, 1) + 0.15, 0.45) * (1 - pr(t, T(13) - 0.15, T(13) + 0.3));

  return (
    <>
      <Floor op={floorOp} />
      {/* ---- toilet + kamu ---- */}
      <L.Toilet cx={gx} cy={py} s={gs} />
      <ActorSide cx={gx} cy={py} s={gs} role="blue" pose={pose} />
      {vOn > 0.01 && <FlatVirus cx={vx} cy={vy} r={vr * vOn} dim={vDim} rot={t * 10} />}
      {haloSeat > 0.01 && <circle cx={vx} cy={vy} r={66 * gs * haloSeat} fill="#fff" opacity={0.24} />}
      <circle cx={cpX} cy={cpY} r={60 * gs * contact} fill="#fff" opacity={0.3 * Math.min(1, contact * 2)} />
      {contact > 0.01 && lensK > 0.01 && <line x1={cpX} y1={cpY} x2={LX - 40} y2={LY + 205} stroke="#EAF2FB" strokeOpacity={0.5} strokeWidth={5} strokeLinecap="round" />}
      {splash.map((s, i) => s.o > 0.01 && <Drop key={i} x={s.x} y={s.y} s={0.42 * s.o} color={URINE} virus={false} op={Math.min(1, s.o * 2)} />)}
      <Ask x={830} y={1010} k={pop(t, 0.55, 0.45) * (1 - pr(t, T(2) + 0.1, T(2) + 0.5))} />
      <Ask x={830} y={1010} k={pop(t, CL(7, 1) + 0.0, 0.45) * (1 - pr(t, T(8) - 0.5, T(8) - 0.2)) * (gx > 500 ? 1 : 0)} />
      <L.CrossBadge cx={150} cy={1170} s={0.9 * crSurf} op={crSurf} />
      <Lens t={t} cx={LX} cy={LY} k={lensK} />
      <L.CrossBadge cx={960} cy={900} s={0.85 * crossLens} op={crossLens} />

      {/* ---- lima cairan (adegan 5-6) ---- */}
      {DROPS.map((d, i) => {
        const k = pop(t, dropT[i], 0.45) * fluidsOut;
        const rx = 140 + i * 200;
        const x = lerp(d.x, rx, toRow), y = lerp(d.y, 520, toRow), s = lerp(1.15, 0.6, toRow);
        return <Drop key={i} x={x} y={y} s={s * k} color={d.c} op={Math.min(1, k * 2)} t={t} />;
      })}
      <Drop x={540} y={1040} s={1.5 * ur} color={URINE} virus={false} op={Math.min(1, ur * 2)} />
      <L.CrossBadge cx={850} cy={1030} s={1.05 * crUr} op={crUr} />

      {/* ---- sel target + virus (adegan 8) ---- */}
      {cellK > 0.01 && (
        <g opacity={cellFade}>
          <FlatCell cx={540} cy={920} r={240 * cellK} color={SHAPE_COL.cd4} nuc={SHAPE_COL.cd4Dark} rec={0.6} recN={16} op={Math.min(1, cellK * 2)} />
          <Virus x={vdx} y={920} r={46} t={t} />
          {[0, 1].map((i) => {
            const S0 = [[740, 800], [720, 1040]][i], E0 = [[890, 650], [900, 1180]][i];
            const bx = lerp(S0[0], E0[0], budPos[i]), by = lerp(S0[1], E0[1], budPos[i]);
            return <Virus key={i} x={bx} y={by} r={44 * budK[i]} t={t} seed={i + 3} />;
          })}
        </g>
      )}

      {/* ---- tiga jalur masuk (adegan 9) dan versi mini (adegan 10) ---- */}
      <Routes t={t} />
      {(() => {
        const kk = [0, 1, 2].map((i) => pop(t, T(10) + 0.75 + i * 0.12, 0.45) * (1 - pr(t, T(11) - 0.5, T(11) - 0.15)));
        const xk = [0, 1, 2].map((i) => pop(t, T(10) + 1.0 + i * 0.5, 0.45) * (1 - pr(t, T(11) - 0.5, T(11) - 0.15)));
        return (
          <>
            <MiniChip x={240} y={600} kind="A" k={kk[0]} kx={xk[0]} />
            <MiniChip x={540} y={600} kind="B" k={kk[1]} kx={xk[1]} />
            <MiniChip x={840} y={600} kind="C" k={kk[2]} kx={xk[2]} />
          </>
        );
      })()}

      {/* ---- lab (adegan 11-12) ---- */}
      <Lab t={t} tx={labTx} sc={labSc} />
      <NotEq x={580} y={1180} k={neq} />

      {/* ---- bukan jalur (adegan 14) ---- */}
      {c1 > 0.01 && (
        <g opacity={Math.min(1, c1 * 2)}>
          <g transform={`translate(280 780) scale(${0.34 * c1}) translate(28 3)`}>
            <L.Toilet cx={0} cy={0} s={1} />
          </g>
        </g>
      )}
      <L.CrossBadge cx={410} cy={720} s={0.62 * x1} op={x1} />
      <Drop x={720} y={770} s={0.9 * c2} color={URINE} virus={false} op={Math.min(1, c2 * 2)} />
      <L.CrossBadge cx={830} cy={710} s={0.62 * x2} op={x2} />

      {/* ---- tiga jalur utama (adegan 15) ---- */}
      {[1, 2, 3].map((n, i) => {
        const k = pop(t, T(15) + 0.35 + i * 0.15, 0.45);
        const cx = [190, 540, 890][i];
        return k > 0.01 ? (
          <g key={n} opacity={Math.min(1, k * 2)} transform={`translate(${cx} ${560}) scale(${0.5 + 0.5 * k})`}>
            <circle r={46} fill="#EAF2FB" />
            <text y={17} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={52} fill={INK}>{n}</text>
          </g>
        ) : null;
      })}
      {v1 > 0.01 && (
        <g opacity={Math.min(1, v1 * 2)}>
          <Actor cx={120} cy={GROUND - 354 * 0.5 + (1 - v1) * 60} s={0.5} role="blue" />
          <Actor cx={262} cy={GROUND - 354 * 0.5 + (1 - v1) * 60} s={0.5} role="pink" />
          <L.Heart cx={191} cy={1010} s={0.5 * v1} op={v1} />
        </g>
      )}
      {v2 > 0.01 && (
        <g opacity={Math.min(1, v2 * 2)}>
          <L.Syringe cx={470} cy={1010} s={0.85} rot={-22} fill={0.5} />
          <L.Syringe cx={470} cy={1230} s={0.85} rot={158} fill={0.5} />
          <Arrow x1={650} y1={1070} x2={740} y2={1070} k={swapA} c="#EAF2FB" w={11} />
          <Arrow x1={740} y1={1170} x2={650} y2={1170} k={swapB} c="#EAF2FB" w={11} />
        </g>
      )}
      {v3 > 0.01 && (
        <g opacity={Math.min(1, v3 * 2)}>
          <Actor cx={820} cy={GROUND - 354 * 0.5 + (1 - v3) * 60} s={0.5} role="yellow" hair="bun" />
          <Actor cx={965} cy={GROUND - 354 * 0.24 + (1 - v3) * 40} s={0.24} role="yellow" />
          <Arrow x1={888} y1={1180} x2={940} y2={1260} k={v3} c="#EAF2FB" w={9} />
        </g>
      )}
    </>
  );
};

const Arrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; k: number; c?: string; w?: number }> = ({ x1, y1, x2, y2, k, c = '#EAF2FB', w = 12 }) => {
  if (k < 0.01) return null;
  const xe = lerp(x1, x2, k), ye = lerp(y1, y2, k);
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hx = (d: number, p: number) => xe + Math.cos(a) * d - Math.sin(a) * p;
  const hy = (d: number, p: number) => ye + Math.sin(a) * d + Math.cos(a) * p;
  return (
    <g opacity={Math.min(1, k * 3)}>
      <line x1={x1} y1={y1} x2={hx(-24, 0)} y2={hy(-24, 0)} stroke={c} strokeWidth={w} strokeLinecap="round" />
      <polygon points={`${xe},${ye} ${hx(-34, -24)},${hy(-34, -24)} ${hx(-34, 24)},${hy(-34, 24)}`} fill={c} />
    </g>
  );
};

// ---------------- pill label (kata dari narasi_final) ----------------
const PILLS: { a: number; b: number; text: string; k: KK; x: number; y: number; size?: number }[] = [
  { a: CL(2, 0) + 2.35, b: T(3) - 0.2, text: 'dudukan toilet', k: 'neutral', x: 300, y: 900, size: 36 },
  { a: CL(2, 0) + 3.2, b: T(3) - 0.2, text: 'cipratan air seni', k: 'neutral', x: 870, y: 840, size: 34 },
  { a: CL(3, 1) + 0.45, b: T(5) - 0.4, text: 'kulit', k: 'neutral', x: 930, y: 1210, size: 38 },
  { a: T(8) + 1.3, b: T(9) - 0.3, text: 'sel target manusia', k: 'neutral', x: 540, y: 1230, size: 38 },
  { a: CL(9, 0) + 1.35, b: T(10) - 0.1, text: 'selaput lendir', k: 'neutral', x: 860, y: 430, size: 36 },
  { a: CL(9, 1) + 0.1, b: T(10) - 0.1, text: 'jaringan yang terluka', k: 'neutral', x: 860, y: 735, size: 30 },
  { a: CL(9, 2) + 0.1, b: T(10) - 0.1, text: 'suntikan', k: 'neutral', x: 830, y: 1120, size: 38 },
  { a: CL(11, 1) + 2.85, b: T(12) - 0.2, text: 'laboratorium', k: 'neutral', x: 250, y: 660, size: 38 },
  { a: CL(11, 1) + 3.6, b: T(12) - 0.2, text: 'konsentrasi virus tinggi', k: 'neutral', x: 540, y: 560, size: 36 },
  { a: CL(12, 1) + 1.3, b: T(13) - 0.2, text: 'sehari-hari', k: 'neutral', x: 330, y: 950, size: 38 },
  { a: T(13) + 1.2, b: T(14) - 0.15, text: 'permukaan benda', k: 'neutral', x: 830, y: 900, size: 36 },
  { a: CL(14, 1) + 0.3, b: T(15) - 0.5, text: 'dudukan toilet', k: 'neutral', x: 280, y: 900, size: 34 },
  { a: CL(14, 1) + 1.65, b: T(15) - 0.5, text: 'air seni', k: 'neutral', x: 720, y: 900, size: 34 },
  { a: CL(15, 0) + 1.5, b: CLOSE - 0.1, text: 'hubungan seksual', k: 'neutral', x: 190, y: 680, size: 27 },
  { a: CL(15, 1) + 0.05, b: CLOSE - 0.1, text: 'jarum suntik bergantian', k: 'neutral', x: 540, y: 680, size: 27 },
  { a: CL(15, 2) + 0.05, b: CLOSE - 0.1, text: 'ibu ke bayi', k: 'neutral', x: 890, y: 680, size: 27 },
];
const Pills: React.FC<{ t: number }> = ({ t }) => {
  const names = ['darah', 'air mani', 'cairan vagina', 'cairan rektal', 'air susu ibu (ASI)'];
  const pos: [number, number][] = [[200, 740], [540, 740], [880, 740], [370, 1090], [710, 1090]];
  const dT = [CL(5, 1) + 0.25, CL(5, 2) + 0.1, CL(5, 3) + 0.1, CL(5, 4) + 0.1, CL(5, 5) + 0.05];
  return (
    <>
      {PILLS.map((p, i) => {
        const o = win(t, p.a, Math.min(p.b, CLOSE - 0.1), 0.3);
        return o > 0.01 ? <PillBox key={i} x={p.x} y={p.y} text={p.text} k={p.k} size={p.size} op={o} /> : null;
      })}
      {names.map((n, i) => {
        const o = win(t, dT[i] + 0.2, T(6) + 0.1, 0.3);
        return o > 0.01 ? <PillBox key={n} x={pos[i][0]} y={pos[i][1] + 150} text={n} k="neutral" size={30} op={o} /> : null;
      })}
      {(() => {
        const o = win(t, T(6) + 0.9, T(7) - 0.1, 0.3);
        return o > 0.01 ? <PillBox x={540} y={1250} text="air seni" k="neutral" size={40} op={o} /> : null;
      })()}
    </>
  );
};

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
export const S2E12Full: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const t = f / FPS;
  const g = gradAt(t);
  // subtitle: kalimat terakhir yang sudah mulai ditahan sampai kalimat berikutnya (tidak hilang selama jeda)
  let cue = undefined as (typeof CUES)[number] | undefined;
  for (const c of CUES) if (t >= c.a - 0.05) cue = c;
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
          <LegendBox t={t} a={0.9} b={5.2} items={[['#FF9C85', 'Virus HIV']]} />
          <LegendBox t={t} a={T(8) + 0.3} b={T(8) + 4.8} items={[['#FF9C85', 'Virus HIV'], ['#8FBDF7', 'Sel CD4']]} />
          <LegendBox t={t} a={T(11) + 0.6} b={T(11) + 4.8} items={[['#FF9C85', 'Virus HIV']]} />
        </AbsoluteFill>
      )}
      {subOn && cue && (
        <div style={{ position: 'absolute', left: 70, width: 940, top: 1462, height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: FONT, fontWeight: 600, fontSize: 42, lineHeight: 1.2, color: '#FFFFFF', textShadow: '0 3px 16px #000000AA', opacity: ck, transform: `translateY(${(1 - ck) * 10}px)` }}>
          <div><Sub text={cue.text} /></div>
        </div>
      )}
      <Closing t={t} />
      <Audio src={staticFile('vo/S2E12.mp3')} />
    </AbsoluteFill>
  );
};
