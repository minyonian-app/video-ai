import React from 'react';
import { AbsoluteFill, Audio, Img, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { FONT, FPS } from '../Board';
import { ez, lerp, win, out3, sine, back, in3 } from '../motion';
import * as L from '../shared/library';
import { LIB_COL } from '../shared/library';
import { FlatVirus, FlatCell, SHAPE_COL, Star } from '../shared/shapes';
import { ActorSide, Baby, Chair, POSES_SIDE, NEUTRAL_SIDE } from '../shared/actor';
import type { SidePose } from '../shared/actor';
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
// Satu dunia bersambung memanjang ke samping; kamera menggeser dari tempat ke tempat, tokoh berjalan, duduk, membungkuk, menggendong.
const GROUND = 1440;
const INK = '#173A5E';
const MS = 0.9; // ibu
const DS = 0.9; // dokter
const WOOD = '#FFD27A';
const WOOD_D = '#F2BC5E';

const mixJ = (a: [number, number, number], b: [number, number, number], k: number): [number, number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const mixPose = (a: SidePose, b: SidePose, k: number): SidePose => {
  const A = { ...NEUTRAL_SIDE, ...a }, B = { ...NEUTRAL_SIDE, ...b };
  return { lean: lerp(A.lean, B.lean, k), head: lerp(A.head, B.head, k), armN: mixJ(A.armN, B.armN, k), armF: mixJ(A.armF, B.armF, k), legN: mixJ(A.legN, B.legN, k), legF: mixJ(A.legF, B.legF, k) };
};
// pose jalan: fase mengikuti jarak tempuh, jadi langkah berhenti sendiri saat tokoh diam
const walkPose = (dist: number): SidePose => {
  const p = dist / 75;
  const leg = (q: number): [number, number, number] => [24 * Math.sin(q), 6 + 34 * Math.max(0, Math.cos(q)), 0];
  return { lean: 4, legN: leg(p), legF: leg(p + Math.PI), armN: [-24 * Math.sin(p), 18, 0], armF: [24 * Math.sin(p), 18, 0] };
};
// seberapa sedang berjalan (0..1) dan arahnya, dari kecepatan keyframe
const motion = (t: number, pts: [number, number][]) => {
  const v = (kf(t + 0.08, pts) - kf(t - 0.08, pts)) / 0.16;
  return { w: Math.min(1, Math.abs(v) / 180), dir: v < -20 ? -1 : v > 20 ? 1 : 0 };
};
const flipAt = (x: number, face: number) => (face < 0 ? `translate(${x} 0) scale(-1 1) translate(${-x} 0)` : undefined);
const span = (t: number, a: number, b: number, f = 0.45) => pr(t, a, a + f, sine) * (1 - pr(t, b - f, b, sine));

// bicara: gelembung titik-titik (tanpa teks karangan)
const Talk: React.FC<{ t: number; a: number; b: number; x: number; y: number; tail: 'l' | 'r' }> = ({ t, a, b, x, y, tail }) => {
  const o = pop(t, a, 0.35) * (1 - pr(t, b - 0.25, b, sine));
  return o > 0.01 ? <L.SpeechBubble cx={x} cy={y} s={0.7 * o} op={o} tail={tail} w={220} /> : null;
};

// papan di dinding
const Board: React.FC<{ x: number; y: number; w?: number; h?: number; children?: React.ReactNode }> = ({ x, y, w = 620, h = 340, children }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={34} fill="#fff" opacity={0.12} />
    {children}
  </g>
);
const Table: React.FC<{ x: number; w?: number; top?: number }> = ({ x, w = 220, top = GROUND - 190 }) => (
  <g>
    <rect x={x - w / 2 + 24} y={top} width={18} height={GROUND - top} rx={9} fill={WOOD_D} />
    <rect x={x + w / 2 - 42} y={top} width={18} height={GROUND - top} rx={9} fill={WOOD_D} />
    <rect x={x - w / 2} y={top - 6} width={w} height={28} rx={14} fill={WOOD} />
  </g>
);
const Seat: React.FC<{ x: number; face: number; s?: number }> = ({ x, face, s = MS }) => (
  <g transform={flipAt(x, face)}>
    <Chair cx={x} cy={GROUND - 218 * s} s={s} />
  </g>
);
const Sign: React.FC<{ x: number; label: string; color: string; op: number; children: React.ReactNode }> = ({ x, label, color, op, children }) => (
  <g>
    <rect x={x - 10} y={780} width={20} height={GROUND - 780} rx={10} fill="#B8C6DD" opacity={0.55} />
    <g opacity={0.45 + 0.55 * op}>
      <rect x={x - 180} y={650} width={360} height={140} rx={40} fill={color} />
      <text x={x} y={767} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={34} fill={INK}>{label}</text>
      {children}
    </g>
  </g>
);
const Drop: React.FC<{ x: number; y: number; s: number; t: number }> = ({ x, y, s, t }) =>
  s < 0.02 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M 0 -90 C 40 -34 64 -6 64 30 A 64 64 0 0 1 -64 30 C -64 -6 -40 -34 0 -90 Z" fill="#FFE9A8" />
      <ellipse cx={-30} cy={22} rx={9} ry={18} fill="#fff" opacity={0.35} transform="rotate(20 -30 22)" />
      <FlatVirus cx={4} cy={30} r={29} rot={t * 24} />
    </g>
  );

const Stage: React.FC<{ t: number }> = ({ t }) => {
  const t5 = CL(5, 1);
  // ---------- kamera (pusat layar dalam koordinat dunia) ----------
  const cam = kf(t, [
    [0, 540], [T(3) - 0.4, 540], [T(3) + 0.9, 1620], [T(5) - 0.2, 1620], [T(5) + 1.3, 2700], [t5 + 1.6, 2700], [t5 + 3.8, 3200],
    [T(6) - 0.4, 3200], [T(6) + 1.0, 4500], [T(8) - 0.3, 4500], [T(8) + 0.8, 5700], [T(9) + 0.3, 5700], [T(9) + 1.9, 6900],
    [T(12) - 0.3, 6900], [T(12) + 1.0, 8100], [T(13) - 0.4, 8100], [T(13) + 0.9, 9300],
  ]);

  // ---------- ibu ----------
  const mPts: [number, number][] = [
    [0, -130], [0.15, -130], [1.9, 360], [T(3) - 0.5, 360], [T(3) + 1.1, 1370], [T(5) - 0.1, 1370], [T(5) + 1.5, 2420],
    [t5 + 1.6, 2420], [t5 + 3.4, 2950], [T(6) - 0.5, 2950], [T(6) + 1.3, 4290], [T(8) + 0.2, 4290], [T(8) + 2.1, 5450],
    [T(9) + 0.25, 5450], [T(9) + 2.0, 6740], [T(12) - 0.25, 6740], [T(12) + 0.9, 8080], [T(13) - 0.35, 8080], [T(13) + 1.0, 9070],
  ];
  const mx = kf(t, mPts);
  const mm = motion(t, mPts);
  const sit = Math.max(span(t, T(3) + 1.0, T(5) + 0.2), span(t, T(6) + 1.25, T(8) + 0.45), span(t, T(9) + 1.95, T(12) - 0.1), pr(t, T(13) + 1.05, T(13) + 1.65, sine));
  const belly = pr(t, t5 + 1.7, t5 + 3.3, sine) * (1 - pr(t, T(8) + 0.1, T(8) + 0.3));
  const vk = kf(t, [[0, 1], [CL(3, 1) + 1.0, 1], [CL(3, 1) + 3.0, 0.45]]);

  // gendong bayi (lengan): sejak diambil dari boks sampai akhir, kecuali saat bayi ditaruh di boks (kalimat 12)
  const hold = Math.max(span(t, T(9) - 0.1, T(12) + 1.45, 0.3), pr(t, T(13) - 0.55, T(13) - 0.25));
  const bend = Math.max(span(t, T(8) + 2.2, T(9) + 0.3), span(t, T(12) + 0.75, T(12) + 1.6, 0.3), span(t, T(13) - 0.85, T(13) - 0.15, 0.3));
  const yes = span(t, T(2), T(3) - 0.4, 0.3);
  const think = span(t, 1.9, T(2), 0.3);
  const nodM = span(t, CL(4, 1), T(5) - 0.3) + span(t, T(11) + 0.2, T(11) + 1.4) + span(t, T(14) + 0.7, T(14) + 1.9);
  const rub = span(t, CL(7, 1) + 0.4, CL(7, 1) + 2.4);
  const sip = span(t, T(12) + 1.9, T(12) + 3.1, 0.4); // sekali minum; rutinnya diwakili kalender
  const holdGlass = t > T(12) + 1.8 && t < T(12) + 3.8;
  let mPose: SidePose = mixPose(POSES_SIDE.berdiri, POSES_SIDE.duduk, sit);
  if (mm.w > 0.01) mPose = mixPose(mPose, walkPose(mx), mm.w);
  mPose = mixPose(mPose, { ...mPose, armN: [30, 120, 0], head: -8 }, think);
  mPose = mixPose(mPose, { ...mPose, armN: [150, 15, 0], armF: [120, 20, 0], head: -10 }, yes);
  mPose = mixPose(mPose, { ...mPose, armN: [18, 62, 0], armF: [14, 58, 0] }, rub);
  mPose = mixPose(mPose, { ...mPose, lean: 26, head: 14, armN: [62, 24, 0], armF: [50, 28, 0] }, bend);
  mPose = mixPose(mPose, { ...mPose, armN: [14, 92, 0], armF: [22, 84, 0], head: 12 }, hold * (1 - bend));
  mPose = mixPose(mPose, holdGlass ? { ...mPose, armN: mixJ([18, 72, 0], [35, 133, 0], sip), head: -10 * sip } : mPose, 1);
  mPose = { ...mPose, head: (mPose.head ?? 0) + 9 * Math.sin(Math.min(1, nodM) * Math.PI * 2) * Math.min(1, nodM), lean: (mPose.lean ?? 0) + 8 * span(t, CL(3, 1) + 0.3, T(5) - 0.3) };
  const toGlass = t > T(12) + 1.55 && t < T(13) - 0.75; // berbalik ke meja untuk minum obat
  const mFace = toGlass ? -1 : mm.dir || 1;
  const mcy = GROUND - 354 * MS + 136 * MS * sit;

  // ---------- bayi: satu objek; di boks atau di gendongan ibu ----------
  const HL = { x: 98, y: -128 }; // posisi gendong (koordinat lokal ibu)
  const heldW = { x: mx + HL.x * MS * mFace, y: mcy + HL.y * MS };
  const HS = 0.55; // skala bayi di gendongan (lokal)
  const cribX = t < T(10) ? 5720 : 8300;
  const inCrib = { x: cribX, y: GROUND - 230 - 120 * 0.72 };
  // 1 = di gendongan, 0 = di boks
  const held = t < T(10) ? pr(t, T(8) + 2.8 + (T(9) - T(8) - 2.8) * 0.92, T(9) + 0.25, sine) : 1 - pr(t, T(12) + 0.95, T(12) + 1.4, sine) + pr(t, T(13) - 0.7, T(13) - 0.3, sine);
  const babyOnMom = held > 0.99;
  const babyShow = t >= T(8) - 0.3;
  const babyWorld = { x: lerp(inCrib.x, heldW.x, held), y: lerp(inCrib.y, heldW.y, held) - 60 * Math.sin(Math.min(1, held) * Math.PI), s: lerp(0.72, HS * MS, held) };

  const drunk = pr(t, T(12) + 2.3, T(12) + 2.8, sine);

  // benda yang menempel di badan ibu (digambar di bawah lengan dekat): lensa virus, bayi, botol
  const bottle = pop(t, T(10) + 0.2, 0.4) * (1 - pr(t, T(11) - 0.2, T(11) + 0.2));
  const mBetween = (
    <>
      <circle cx={42} cy={-150} r={40} fill="#fff" opacity={0.4} />
      <FlatVirus cx={42} cy={-150} r={21 * vk} rot={t * 14} />
      {babyShow && babyOnMom && <Baby cx={HL.x} cy={HL.y} s={HS} rot={-8} />}
      {holdGlass && <L.Glass cx={lerp(136, 98, sip)} cy={lerp(-122, -232, sip)} s={0.62} fill={0.8 - 0.3 * drunk} />}
      {bottle > 0.01 && <L.BabyBottle cx={166} cy={-180} s={0.52 * bottle} rot={-68} />}
    </>
  );

  // ---------- dokter ----------
  // Dokter: satu figur per tempat (konsultasi, persalinan, kamar bayi, menyusui, hasil). Tidak pernah dipindah di dalam layar;
  // yang datang berjalan pelan dari luar layar, sisanya sudah menunggu di tempatnya saat kamera sampai.
  const lift = span(t, CL(6, 1) + 0.1, T(7) + 0.1);
  const give = span(t, CL(8, 1) + 1.5, CL(8, 2) + 0.6); // membungkuk setelah sampai di boks
  const nodD = span(t, T(11) + 1.3, T(11) + 2.5) + span(t, T(14) + 1.9, T(14) + 3.1);
  const doc = (pts: [number, number][], o: { sit?: number; point?: number; lift?: number; give?: number; nod?: number }) => {
    const x = kf(t, pts), m = motion(t, pts);
    const k = o.sit ?? 0;
    let pose: SidePose = mixPose(POSES_SIDE.berdiri, POSES_SIDE.duduk, k);
    if (m.w > 0.01) pose = mixPose(pose, walkPose(x), m.w);
    pose = mixPose(pose, { ...pose, armN: [k > 0.5 ? 92 : 112, 14, 0], head: -6 }, o.point ?? 0);
    pose = mixPose(pose, { ...pose, armN: [52, 62, 0], head: 6 }, o.lift ?? 0);
    pose = mixPose(pose, { ...pose, lean: 24, head: 14, armN: [60, 20, 0] }, o.give ?? 0);
    const n = Math.min(1, o.nod ?? 0);
    pose = { ...pose, head: (pose.head ?? 0) + 9 * Math.sin(n * Math.PI * 2) * n };
    return { x, y: GROUND - 354 * DS + 136 * DS * k, pose };
  };
  const doctors = [
    doc([[0, 1880]], { sit: 1, point: span(t, CL(3, 1) + 0.3, T(5) - 0.3) }),
    doc([[0, 4730], [T(7) + 0.1, 4730], [T(7) + 1.3, 4640]], { lift, point: span(t, T(7) + 1.4, T(8) - 0.3) }),
    doc([[0, 6380], [T(8) - 0.2, 6380], [T(8) + 1.7, 5990]], { give }),
    doc([[0, 7600], [T(10) + 2.2, 7600], [T(11) + 0.4, 7170]], { sit: pr(t, T(11) + 0.45, T(11) + 1.05, sine), nod: nodD }),
    doc([[0, 9520]], { sit: 1, point: Math.max(span(t, CL(13, 1) + 0.2, T(14) - 0.2), span(t, CL(14, 1) + 1.4, CLOSE)), nod: nodD }),
  ];
  const tubeOp = Math.min(1, lift * 2);
  const obat = Math.max(0, give - 0.6) / 0.4;
  // benda di tangan dokter: tabung darah (persalinan) dan botol ARV bayi (kamar bayi)
  const dBetween = [
    null,
    tubeOp > 0.01 ? <L.BloodTube cx={196} cy={-205} s={0.55} level={0.7} op={tubeOp} /> : null,
    obat > 0.01 ? <L.PillBottle cx={228} cy={-176} s={0.38} rot={-20} op={obat} /> : null,
    null,
    null,
  ];

  // ---------- isi tiap tempat ----------
  // A: rumah
  const bubble = pop(t, 0.9, 0.5) * (1 - pr(t, T(3) - 0.4, T(3)));
  const qa = pop(t, 1.6, 0.4) * (1 - pr(t, T(2) - 0.05, T(2) + 0.2));
  const ok2 = pop(t, T(2) + 0.1, 0.45) * (1 - pr(t, T(3) - 0.4, T(3)));
  // B: papan konsultasi
  const risk = 1 - 0.86 * pr(t, CL(3, 1) + 1.4, CL(3, 1) + 4.2, sine);
  const b4 = pr(t, T(4) - 0.1, T(4) + 0.5, sine);
  const vf = pr(t, CL(4, 1), CL(4, 1) + 0.7, in3), vb = pr(t, CL(4, 1) + 0.75, CL(4, 1) + 1.5, out3);
  const vx = 1620 - 210 + 170 * vf * (1 - vb);
  // C: jalan tahapan
  const bandEnd = lerp(2360, 3720, ez(t, t5 + 0.1, t5 + 5.6, (x: number) => x));
  const s1 = pr(t, T(5) + 0.8, T(5) + 1.3), s2 = pr(t, t5 + 2.2, t5 + 2.7), s3 = pr(t, t5 + 4.2, t5 + 4.7);
  // D
  const ok6 = pop(t, CL(6, 2) + 0.1, 0.45) * (1 - pr(t, T(7) - 0.2, T(7) + 0.2));
  const cal7 = pop(t, CL(7, 1) + 0.1, 0.5);
  const tube7 = pop(t, CL(7, 1) + 3.5, 0.45);
  // E
  const ok8 = pop(t, CL(8, 1) + 2.3, 0.4) * (1 - pr(t, CL(8, 2) + 1.0, CL(8, 2) + 1.4));
  const clock = pop(t, CL(8, 2) + 0.05, 0.45);
  const cfrac = 0.5 * pr(t, CL(8, 2) + 0.35, CL(8, 2) + 1.9, sine);
  // F
  const asi = pop(t, T(10) + 1.9, 0.45);
  const asiX = pop(t, T(10) + 2.7, 0.45);
  const q9 = pop(t, CL(9, 1), 0.4) * (1 - pr(t, T(10) - 0.15, T(10) + 0.2));
  // G
  const marks = [2.3, 2.7, 3.1, 3.5].map((d, i) => (t > T(12) + d ? [3, 10, 17, 24][i] : -1)).filter((x) => x >= 0);
  // H
  const chartOp = 1 - pr(t, T(14) - 0.3, T(14) + 0.1);
  const prog = pr(t, CL(13, 1) + 0.3, CL(13, 1) + 4.0, sine);
  const cal14 = pop(t, T(14) - 0.2, 0.45);

  return (
    <g transform={`translate(${540 - cam} 0)`}>
      <rect x={-800} y={GROUND} width={11600} height={1920 - GROUND} fill="#030E26" opacity={0.34} />

      {/* A: rumah, angan punya anak */}
      {bubble > 0.01 && (
        <g transform={`translate(700 640) scale(${bubble})`}>
          <ellipse cx={0} cy={0} rx={190} ry={160} fill="#fff" opacity={0.2} />
          <circle cx={-190} cy={150} r={30} fill="#fff" opacity={0.2} />
          <circle cx={-250} cy={205} r={17} fill="#fff" opacity={0.2} />
          <Baby cx={0} cy={0} s={0.68} armUp={ok2} />
        </g>
      )}
      <L.SpeechBubble cx={880} cy={470} s={0.9 * qa} op={qa} tail="l" text="?" w={170} />
      <L.CheckBadge cx={870} cy={500} s={0.85 * ok2} op={ok2} />

      {/* B: meja konsultasi + papan */}
      <Board x={1620} y={620}>
        <g opacity={1 - b4}>
          <line x1={-220} y1={120} x2={220} y2={120} stroke="#EAF2FB" strokeWidth={6} strokeLinecap="round" opacity={0.7} />
          <rect x={-70} y={120 - 220 * risk} width={140} height={220 * risk} rx={14} fill="#FF6B4D" />
        </g>
        <g opacity={b4}>
          <FlatVirus cx={vx - 1620} cy={10} r={42} rot={t * 30} />
          <L.Shield cx={25} cy={10} s={0.85 + 0.12 * Math.sin(Math.PI * pr(t, CL(4, 1) + 0.65, CL(4, 1) + 1.05))} />
          <Baby cx={200} cy={10} s={0.55} />
        </g>
      </Board>
      <Seat x={1370} face={1} />
      <Seat x={1880} face={-1} s={DS} />

      {/* C: jalan tahapan */}
      <g>
        {t > t5 && (
          <>
            <rect x={2360} y={548} width={Math.max(0, bandEnd - 2360)} height={52} rx={26} fill="#72E3D3" />
            {bandEnd > 2620 && <text x={2392} y={584} fontFamily={FONT} fontWeight={800} fontSize={32} fill="#063F38">terapi ARV</text>}
            <L.PillBottle cx={bandEnd} cy={568} s={0.55} />
          </>
        )}
        <Sign x={2540} label="sebelum kehamilan" color="#F4D77E" op={s1}>
          <L.PillBottle cx={2540} cy={696} s={0.5} />
        </Sign>
        <Sign x={3040} label="kehamilan" color="#F4A6C8" op={s2}>
          <L.Heart cx={3040} cy={700} s={0.4} color="#D9648F" />
        </Sign>
        <Sign x={3540} label="menyusui" color="#FFE9A8" op={s3}>
          <L.BabyBottle cx={3540} cy={694} s={0.36} />
        </Sign>
      </g>

      {/* D: menjelang persalinan */}
      <Seat x={4290} face={1} />
      {ok6 + cal7 > 0.01 && (
      <Board x={4500} y={560} w={560} h={300}>
        <g transform={`translate(-30 10) scale(${cal7})`} opacity={Math.min(1, cal7)}>
          <L.Calendar cx={0} cy={0} s={0.95} marks={[24]} markColor="#D9648F" />
        </g>
        <L.CheckBadge cx={0} cy={0} s={1.1 * ok6} op={ok6} />
      </Board>
      )}
      {t > T(7) && (
        <>
          <Table x={4890} w={170} />
          <L.BloodTube cx={4890} cy={GROUND - 280} s={0.7 * tube7} op={Math.min(1, tube7)} level={0.7} />
          <L.SpeechBubble cx={4900} cy={900} s={0.65 * tube7} op={Math.min(1, tube7)} tail="l" text="?" w={170} />
        </>
      )}

      {/* E: kamar bayi */}
      <L.Crib cx={5720} cy={GROUND - 230} />
      {babyShow && t < T(10) && held < 0.01 && <Baby cx={babyWorld.x} cy={babyWorld.y} s={babyWorld.s} pose="duduk" />}
      <L.Crib cx={5720} cy={GROUND - 230} front />
      <L.CheckBadge cx={5720} cy={830} s={0.65 * ok8} op={ok8} />
      <L.Clock cx={5720} cy={590} s={1.15 * clock} op={Math.min(1, clock)} frac={cfrac} hour={12 * cfrac} />

      {/* F: menyusui */}
      <Seat x={6740} face={1} />
      <Seat x={7170} face={-1} s={DS} />
      {asi > 0.01 && (
      <Board x={6960} y={590} w={500} h={300}>
        <Drop x={0} y={0} s={1.05 * asi} t={t} />
        <L.CrossBadge cx={90} cy={-70} s={0.75 * asiX} op={Math.min(1, asiX)} />
      </Board>
      )}
      <L.SpeechBubble cx={6800} cy={770} s={0.7 * q9} op={q9} tail="l" text="?" w={170} />

      {/* G: rutin di rumah */}
      <Table x={7870} w={180} top={GROUND - 210} />
      <L.PillBottle cx={7835} cy={GROUND - 260} s={0.5} />
      {!holdGlass && <L.Glass cx={7900} cy={GROUND - 262} s={0.8} fill={0.8 - 0.3 * drunk} />}
      <Board x={8100} y={590} w={660} h={310}>
        <L.PillBottle cx={-160} cy={10} s={1.15} />
        <L.Calendar cx={170} cy={10} s={0.95} marks={marks} markColor="#72E3D3" />
      </Board>
      <L.Crib cx={8300} cy={GROUND - 230} />
      {t >= T(10) && held <= 0.99 && held < 0.01 && <Baby cx={babyWorld.x} cy={babyWorld.y} s={babyWorld.s} pose="duduk" />}
      <L.Crib cx={8300} cy={GROUND - 230} front />

      {/* H: hasil dan rencana */}
      <Seat x={9070} face={1} />
      <Seat x={9520} face={-1} s={DS} />
      <Board x={9300} y={590} w={640} h={360}>
        {chartOp > 0.01 && (
          <L.LineChart cx={0} cy={0} s={1} op={chartOp} w={560} h={320} points={[0.92, 0.78, 0.6, 0.42, 0.26, 0.14, 0.07, 0.04]} progress={prog} color="#FF6B4D" smooth />
        )}
        <L.Calendar cx={0} cy={0} s={1.15 * cal14} op={Math.min(1, cal14)} marks={t > T(14) + 0.9 ? [0] : []} markColor="#72E3D3" />
      </Board>

      {/* tokoh */}
      {doctors.map((d, i) => (
        <g key={i} transform={flipAt(d.x, -1)}>
          <ActorSide cx={d.x} cy={d.y} s={DS} role="purple" pose={d.pose} between={dBetween[i]} />
        </g>
      ))}
      <g transform={flipAt(mx, mFace)}>
        <ActorSide cx={mx} cy={mcy} s={MS} role="pink" pose={mPose} belly={belly} between={mBetween} />
      </g>
      {/* bayi saat diangkat / ditaruh */}
      {babyShow && held >= 0.01 && !babyOnMom && <Baby cx={babyWorld.x} cy={babyWorld.y} s={babyWorld.s} />}

      {/* bicara */}
      <Talk t={t} a={T(11) + 0.2} b={T(11) + 1.6} x={6830} y={790} tail="l" />
      <Talk t={t} a={T(11) + 1.3} b={TE(11) + 0.3} x={7110} y={790} tail="r" />
      <Talk t={t} a={T(14) + 0.7} b={T(14) + 2.1} x={9140} y={870} tail="l" />
      <Talk t={t} a={T(14) + 1.9} b={T(14) + 3.4} x={9450} y={870} tail="r" />
    </g>
  );
};

const PILLS: { a: number; b: number; text: string; k: KK; x: number; y: number; size?: number }[] = [
  { a: CL(3, 1) + 0.6, b: CL(3, 1) + 3.2, text: 'risiko penularan', k: 'neutral', x: 540, y: 400, size: 38 },
  { a: CL(3, 1) + 3.3, b: T(4) - 0.2, text: 'sangat rendah', k: 'neutral', x: 540, y: 400, size: 40 },
  { a: CL(6, 1) + 0.3, b: T(7) - 0.2, text: 'viral load rendah', k: 'neutral', x: 690, y: 790, size: 36 },
  { a: CL(7, 1) + 0.2, b: CL(7, 1) + 2.5, text: 'caesar terencana', k: 'neutral', x: 540, y: 360, size: 38 },
  { a: CL(7, 1) + 2.4, b: T(8) - 0.3, text: 'minggu ke-38', k: 'neutral', x: 540, y: 360, size: 40 },
  { a: CL(8, 1) + 0.6, b: CL(8, 1) + 2.6, text: 'obat', k: 'arv', x: 560, y: 720, size: 42 },
  { a: CL(8, 2) + 0.4, b: T(9), text: 'enam jam pertama', k: 'neutral', x: 540, y: 400, size: 38 },
  { a: T(10) + 2.1, b: T(11) - 0.1, text: 'air susu ibu (ASI)', k: 'neutral', x: 600, y: 390, size: 36 },
  { a: T(12) + 1.3, b: T(13) - 0.5, text: 'kepatuhan minum obat', k: 'neutral', x: 370, y: 385, size: 34 },
  { a: T(12) + 2.6, b: T(13) - 0.5, text: 'pemantauan rutin', k: 'neutral', x: 760, y: 385, size: 34 },
  { a: CL(13, 1) + 0.4, b: CL(13, 1) + 3.5, text: 'risiko penularan', k: 'neutral', x: 540, y: 360, size: 38 },
  { a: CL(13, 1) + 3.7, b: T(14) - 0.3, text: 'kurang dari satu persen', k: 'arv', x: 540, y: 360, size: 38 },
  { a: T(14) + 1.0, b: CLOSE - 0.2, text: 'sejak awal', k: 'neutral', x: 540, y: 360, size: 42 },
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
          <LegendBox t={t} a={0.8} b={5.0} items={[['#FF9C85', 'Virus HIV']]} />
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
