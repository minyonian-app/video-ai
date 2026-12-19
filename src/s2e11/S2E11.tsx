import React from 'react';
import { AbsoluteFill, Audio, Img, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { FONT, FPS } from '../Board';
import { ez, lerp, win, out3, sine, back, in3 } from '../motion';
import * as L from '../shared/library';
import { LIB_COL } from '../shared/library';
import { FlatVirus, FlatCell, SHAPE_COL, Star } from '../shared/shapes';
import { Actor, POSES_FRONT } from '../shared/actor';
import type { Pose, ActorRole } from '../shared/actor';
import { CUES, CLOSE, SCENE_T, T, TE, CL, EP_DUR } from './timeline';

export const S2E11_FRAMES = Math.ceil(EP_DUR * FPS);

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

National Institutes of Health, HIVinfo. The Stages of HIV Infection. Ditinjau 31 Maret 2025.
https://hivinfo.nih.gov/understanding-hiv/fact-sheets/stages-hiv-infection

HIV.gov. (n.d.). Symptoms of HIV.
https://www.hiv.gov/hiv-basics/overview/about-hiv-and-aids/symptoms-of-hiv

AIDS.gov. Signs and Symptoms of HIV (arsip, 2013).
https://webarchive.library.unt.edu/web/20130102200235/http://aids.gov/hiv-aids-basics/hiv-aids-101/signs-and-symptoms

aidsmap. (n.d.). The stages of HIV infection.
https://www.aidsmap.com/about-hiv/stages-hiv-infection`;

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
const BG: Grad[] = [B1, B3, B3, B1, B1, B4, B4, B2, B3, B3, B1, B1, B4];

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
const Virus: React.FC<{ x: number; y: number; r: number; dim?: number; t: number; seed?: number }> = ({ x, y, r, dim = 1, t, seed = 0 }) =>
  r < 2 || dim < 0.01 ? null : <FlatVirus cx={x} cy={y} r={r} dim={dim} rot={t * 5 + seed * 40} />;

const SceneWrap: React.FC<{ i: number; t: number; children: React.ReactNode }> = ({ i, t, children }) => {
  const o = win(t, SCENE_T[i], SCENE_T[i + 1] + 0.25, 0.45);
  if (o < 0.005) return null;
  return <g opacity={o}>{children}</g>;
};

// ================= komponen episode ini =================
const GROUND = 1440;
const C_AWAL = '#F4D77E'; // fase awal
const C_KRON = '#B9A2F5'; // fase kronis
const C_AIDS = '#FF8A7A'; // AIDS
const INK = '#173A5E';
const Floor: React.FC = () => <rect x={0} y={GROUND} width={1080} height={1920 - GROUND} fill="#030E26" opacity={0.34} />;

// tokoh modular (actor.tsx) berdiri di tanah gy; virus di dalam lensa di dada (vk 0..1)
const gyc = (gy: number, s: number) => gy - 354 * s;
const Hero: React.FC<{ x: number; gy?: number; s?: number; op?: number; vk?: number; t: number; role?: ActorRole; pose?: Pose; lens?: boolean; vr?: number }> = ({ x, gy = GROUND, s = 1, op = 1, vk = 1, t, role = 'blue', pose, lens = true, vr = 25 }) =>
  s < 0.02 || op < 0.01 ? null : (
    <>
      <Actor cx={x} cy={gyc(gy, s)} s={s} op={op} role={role} pose={pose} />
      {lens && (
        <g opacity={op}>
          <circle cx={x} cy={gyc(gy, s) - 120 * s} r={52 * s} fill="#fff" opacity={0.38} />
          {vk > 0.02 && <FlatVirus cx={x} cy={gyc(gy, s) - 120 * s} r={vr * s * vk} rot={t * 14} />}
        </g>
      )}
    </>
  );

// termometer datar: lvl 0..1 = merkuri naik
const Thermo: React.FC<{ x: number; y: number; s?: number; op?: number; lvl?: number }> = ({ x, y, s = 1, op = 1, lvl = 0.2 }) =>
  s < 0.02 || op < 0.01 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
      <rect x={-20} y={-150} width={40} height={230} rx={20} fill="#EAF2FB" />
      <circle cx={0} cy={92} r={44} fill="#EAF2FB" />
      <rect x={-8} y={86 - lvl * 200} width={16} height={lvl * 200 + 4} rx={8} fill="#FF6B4D" />
      <circle cx={0} cy={92} r={30} fill="#FF6B4D" />
      {[-110, -70, -30, 10].map((yy) => <rect key={yy} x={20} y={yy} width={14} height={5} rx={2.5} fill="#B3C7DC" />)}
    </g>
  );

// bintik ruam pada tubuh tokoh (posisi relatif terhadap pusat tokoh)
const RASH: [number, number][] = [[-46, -150], [48, -140], [-62, -52], [60, -66], [-30, 14], [34, 24], [0, 72], [-8, -196]];
const Rash: React.FC<{ x: number; cy: number; s: number; k: number }> = ({ x, cy, s, k }) => (
  <>
    {RASH.map(([dx, dy], i) => {
      const o = ez(k, i / RASH.length * 0.8, i / RASH.length * 0.8 + 0.25, out3);
      return o > 0.01 ? <circle key={i} cx={x + dx * s} cy={cy + dy * s} r={9 * s * o} fill="#FF6B5E" /> : null;
    })}
  </>
);

// tanda nyeri (zigzag) di lengan
const PainMark: React.FC<{ x: number; y: number; s: number; op: number; flip?: boolean }> = ({ x, y, s, op, flip }) =>
  op < 0.01 ? null : (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} opacity={op}>
      <polyline points="0,40 18,10 -6,0 16,-34 4,-30" fill="none" stroke="#F4D77E" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );

// bar fase infeksi: awal -> kronis -> AIDS
const SEGX = { awal: [80, 310], kron: [322, 758], aids: [770, 1000] } as const;
const segMid = (k: 'awal' | 'kron' | 'aids') => (SEGX[k][0] + SEGX[k][1]) / 2;
const Seg: React.FC<{ y: number; k: 'awal' | 'kron' | 'aids'; col: string; label: string; op?: number; sc?: number; h?: number }> = ({ y, k, col, label, op = 1, sc = 1, h = 130 }) =>
  op < 0.01 ? null : (
    <g opacity={op} transform={`translate(${segMid(k)} ${y}) scale(${sc})`}>
      <rect x={-(SEGX[k][1] - SEGX[k][0]) / 2} y={-h / 2} width={SEGX[k][1] - SEGX[k][0]} height={h} rx={h / 2.4} fill={col} />
      <text x={0} y={13} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={k === 'aids' ? 52 : 44} fill={INK}>{label}</text>
    </g>
  );

// panah lurus (horizontal atau vertikal), k 0..1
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

// ---- baris empat orang (adegan 1 dan 12): kamu (biru), kuning, teal, pink ----
const ROW = [
  { x: 140, role: 'blue' as ActorRole, hair: undefined as undefined | 'ponytail' },
  { x: 385, role: 'yellow' as ActorRole, hair: undefined },
  { x: 635, role: 'teal' as ActorRole, hair: undefined },
  { x: 895, role: 'pink' as ActorRole, hair: 'ponytail' as const },
];
const RS = 0.88;
const RowPeople: React.FC<{ t: number; a: number; lensK?: number[] }> = ({ t, a, lensK = [0, 0, 0, 0] }) => (
  <>
    {ROW.map((p, i) => {
      const o = pop(t, a + 0.05 + i * 0.14, 0.5);
      if (o < 0.01) return null;
      const cy = gyc(GROUND, RS);
      return (
        <g key={i}>
          <Actor cx={p.x} cy={cy} s={RS * o} op={o} role={p.role} hair={p.hair} />
          {lensK[i] > 0.02 && (
            <g opacity={o}>
              <circle cx={p.x} cy={cy - 120 * RS} r={52 * RS} fill="#fff" opacity={0.38} />
              <FlatVirus cx={p.x} cy={cy - 120 * RS} r={25 * RS * lensK[i]} rot={t * 14} />
            </g>
          )}
        </g>
      );
    })}
  </>
);
const MAG_Y = 985;

// ---- adegan 1 (kalimat 1-2): kaca pembesar menyapu penampilan orang-orang; tidak bisa ----
const Scene1: React.FC<{ t: number }> = ({ t }) => {
  const q = pop(t, 0.5, 0.45) * (1 - pr(t, T(2) + 0.7, T(2) + 1.1));
  const mg = pop(t, 0.7, 0.45);
  const sw = pr(t, 1.0, 3.7, sine);
  const mx = lerp(250, 840, sw);
  const my = MAG_Y + Math.sin(sw * Math.PI * 3) * 14;
  const cr = pop(t, T(2) + 0.1, 0.5);
  const shake = Math.sin(Math.max(0, t - T(2) - 0.3) * 22) * 6 * (1 - pr(t, T(2) + 0.4, T(2) + 1.0));
  return (
    <>
      <Floor />
      <RowPeople t={t} a={0} />
      <L.SpeechBubble cx={230} cy={640} s={1.4 * q} op={q} tail="l" text="?" w={200} />
      <L.Magnifier cx={mx + shake} cy={my} s={0.95 * mg} op={mg} rot={-10} />
      <L.CrossBadge cx={700} cy={700} s={1.35 * cr} op={cr} />
    </>
  );
};

// ---- adegan 2 (kalimat 3): awal infeksi, demam, ruam, nyeri otot ----
const Scene2: React.FC<{ t: number }> = ({ t }) => {
  const a = T(3), c1 = CL(3, 1), c2 = CL(3, 2), c3 = CL(3, 3);
  const s = 1.0, x = 540;
  const hero = pop(t, a + 0.1, 0.5);
  const vk = pr(t, a + 0.5, a + 1.2, back);
  const th = pop(t, c1 + 0.1, 0.5);
  const lvl = 0.2 + 0.75 * pr(t, c1 + 0.2, c1 + 1.5, sine);
  const rash = pr(t, c2, c2 + 0.5, sine);
  const pain = pop(t, c3 + 0.1, 0.4);
  const sick = pr(t, c1, c1 + 1.2, sine);
  const pose: Pose = { head: 14 * sick, lean: 6 * sick, armL: [7 + 10 * sick, -14 * sick, 0], armR: [7 + 10 * sick, -14 * sick, 0] };
  const cy = gyc(GROUND, s);
  const flick = 0.55 + 0.45 * Math.abs(Math.sin(t * 7));
  return (
    <>
      <Floor />
      <Hero x={x} s={s * hero} op={hero} vk={vk} t={t} role="yellow" pose={pose} />
      <Rash x={x} cy={cy} s={s} k={rash} />
      <Thermo x={870} y={900} s={1.15 * th} op={th} lvl={lvl} />
      <PainMark x={x - 150 * s - 8} y={cy - 60 * s} s={1.1} op={pain * flick} flip />
      <PainMark x={x + 150 * s + 8} y={cy - 60 * s} s={1.1} op={pain * (1.15 - flick)} />
    </>
  );
};

// ---- adegan 3 (kalimat 4): sebagian lain tidak merasakan gejala ----
const Scene3: React.FC<{ t: number }> = ({ t }) => {
  const a = T(4), c1 = CL(4, 1);
  const l = pop(t, a + 0.05, 0.5), r = pop(t, a + 0.2, 0.5);
  const vk = pr(t, a + 0.35, a + 1.0, back);
  const lc = gyc(GROUND, 0.95);
  const ic = (i: number) => pr(t, c1 + 0.1 + i * 0.25, c1 + 1.3 + i * 0.25, sine); // ikon gejala melayang ke kanan
  const x0 = 330, x1 = 560;
  const block = pop(t, c1 + 1.5, 0.4);
  const icons = [0, 1, 2].map((i) => {
    const k = ic(i);
    const stop = pr(t, c1 + 1.5, c1 + 1.9);
    const x = lerp(x0, x1, k) - stop * 0 + (i - 1) * 6;
    return { k, x, y: 820 + i * 120, o: Math.min(1, k * 4) * (1 - stop) };
  });
  return (
    <>
      <Floor />
      <Hero x={230} s={0.95 * l} op={l} vk={vk} t={t} role="yellow" pose={{ head: 12, lean: 4 }} />
      <Rash x={230} cy={lc} s={0.95} k={1} />
      <Hero x={830} s={0.95 * r} op={r} vk={vk} t={t} role="teal" />
      <g>
        {icons[0].o > 0.01 && <Thermo x={icons[0].x} y={icons[0].y} s={0.62} op={icons[0].o} lvl={0.8} />}
        {icons[1].o > 0.01 && (
          <g opacity={icons[1].o}>
            {[[-22, -10], [10, -24], [24, 10], [-6, 18]].map(([dx, dy], j) => <circle key={j} cx={icons[1].x + dx} cy={icons[1].y + dy} r={11} fill="#FF6B5E" />)}
          </g>
        )}
        {icons[2].o > 0.01 && (
          <g transform={`translate(${icons[2].x} ${icons[2].y}) scale(0.9)`} opacity={icons[2].o}>
            <polyline points="0,36 18,8 -6,0 16,-30 4,-26" fill="none" stroke="#F4D77E" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </g>
      <L.CrossBadge cx={620} cy={960} s={1.2 * block} op={block} />
    </>
  );
};

// ---- adegan 4 (kalimat 5): HIV dari fase awal ke fase kronis ----
const Scene4: React.FC<{ t: number }> = ({ t }) => {
  const a = T(5), c1 = CL(5, 1);
  const bar = pop(t, a + 0.05, 0.5);
  const hero = pop(t, a + 0.3, 0.5);
  const mv = pr(t, c1 + 0.2, c1 + 1.3, sine);
  const vx = lerp(segMid('awal'), segMid('kron'), mv), vy = 640 - Math.sin(mv * Math.PI) * 70;
  const vp = pop(t, a + 0.3, 0.45);
  const hl = 1 + 0.05 * Math.sin(Math.max(0, t - c1 - 1.2) * 4) * pr(t, c1 + 1.2, c1 + 1.5);
  return (
    <>
      <Floor />
      <Seg y={760} k="awal" col={C_AWAL} label="fase awal" op={bar} />
      <Seg y={760} k="kron" col={C_KRON} label="fase kronis" op={bar * 0.55 + 0.45 * mv} sc={hl} />
            <Virus x={vx} y={vy} r={46 * vp} t={t} />
      <Hero x={540} s={0.95 * hero} op={hero} t={t} role="yellow" vk={1} />
    </>
  );
};

// ---- adegan 5 (kalimat 6): virus tetap aktif, tetapi merasa sehat bertahun-tahun ----
const Scene5: React.FC<{ t: number }> = ({ t }) => {
  const a = T(6), c1 = CL(6, 1);
  const hero = pop(t, a + 0.05, 0.5);
  const s = 0.9, x = 400;
  const cyl = gyc(GROUND, s) - 120 * s;
  const act = 1 + 0.22 * Math.sin(t * 9);
  const wave = (t0: number) => ((t - t0) % 1.0 + 1.0) % 1.0;
  const glad = pr(t, c1, c1 + 0.6, sine);
  const heart = pop(t, c1 + 0.2, 0.5);
  const clk = pop(t, c1 + 0.45, 0.5);
  const spin = pr(t, c1 + 0.6, c1 + 3.4, sine);
  const pose: Pose = { armL: [7 + 140 * glad, 0, 0], armR: [7 + 25 * glad, 0, 0] };
  return (
    <>
      <Floor />
      <Hero x={x} s={s * hero} op={hero} vk={act} t={t} role="yellow" pose={pose} vr={22} />
      {[0, 0.5].map((o) => {
        const k = t < a + 0.6 ? 0 : wave(a + o);
        return t > a + 0.6 && t < c1 + 0.2 ? <circle key={o} cx={x} cy={cyl} r={52 * s + k * 70} fill="none" stroke="#FF9C85" strokeWidth={8 * (1 - k)} opacity={(1 - k) * 0.9} /> : null;
      })}
      <L.Heart cx={x} cy={640} s={1.1 * heart} op={heart} color={PAS} />
      <L.Clock cx={820} cy={850} s={1.35 * clk} op={clk} frac={0} hour={0} minute={3.5 * spin} />
    </>
  );
};

// ---- adegan 6 (kalimat 7): tanpa pengobatan, fase berlangsung sepuluh tahun atau lebih ----
const Scene6: React.FC<{ t: number }> = ({ t }) => {
  const a = T(7), c1 = CL(7, 1);
  const tab = pop(t, a + 0.05, 0.45);
  const cr = pop(t, a + 0.45, 0.45);
  const shake = Math.sin(Math.max(0, t - a - 0.5) * 20) * 5 * (1 - pr(t, a + 0.5, a + 1.0));
  const BW = 70, GAP = 9, X0 = 90;
  const blocks = Array.from({ length: 10 }, (_, i) => pop(t, c1 + 0.15 + i * 0.26, 0.3));
  const more = pr(t, c1 + 0.15 + 10 * 0.26 + 0.2, c1 + 0.15 + 10 * 0.26 + 0.9, out3);
  return (
    <>
      <L.Tablet cx={540} cy={560} s={2.1 * tab} op={tab} rot={-18} />
      <L.CrossBadge cx={690 + shake} cy={470} s={1.1 * cr} op={cr} />
      {blocks.map((o, i) => (
        <rect key={i} x={X0 + i * (BW + GAP)} y={1060 - 60 * o} width={BW} height={120 * o} rx={20} fill={C_KRON} opacity={Math.min(1, o * 3)} />
      ))}
      <Arrow x1={X0 + 10 * (BW + GAP) - 4} y1={1060} x2={1010} y2={1060} k={more} c={C_KRON} w={14} />
    </>
  );
};

// ---- adegan 7 (kalimat 8): ARV teratur menekan HIV, tetap sehat, tidak berkembang jadi AIDS ----
const Scene7: React.FC<{ t: number }> = ({ t }) => {
  const a = T(8), c1 = CL(8, 1);
  const bl = pop(t, a + 0.05, 0.45);
  const hero = pop(t, a + 0.15, 0.5);
  const fly = (t0: number) => pr(t, t0, t0 + 0.9, sine);
  const t1 = a + 0.9, t2 = c1 + 0.5, t3 = c1 + 2.2;
  const taken = (t > t1 + 0.1 ? 1 : 0) + (t > t2 + 0.1 ? 1 : 0) + (t > t3 + 0.1 ? 1 : 0);
  const vk = lerp(1, 0.5, pr(t, c1 + 0.8, c1 + 2.4, sine));
  const glad = pr(t, c1 + 2.8, c1 + 3.4, sine);
  const heart = pop(t, c1 + 3.0, 0.5);
  const kb = pop(t, c1 + 2.9, 0.45);
  const ab = pop(t, c1 + 4.3, 0.45);
  const arr = pr(t, c1 + 4.7, c1 + 5.4, sine);
  const sh = pop(t, c1 + 5.5, 0.4);
  const pose: Pose = { armL: [7 + 140 * glad, 0, 0], armR: [7 + 25 * glad, 0, 0] };
  const hs = 0.78, hx = 280;
  const tabs = [t1, t2, t3].map((t0, i) => {
    const k = fly(t0);
    if (k <= 0.01 || k >= 0.995) return null;
    const x = lerp(hx, hx + 4, k), y = lerp(640, gyc(GROUND, hs) - 250 * hs - 10, k);
    return <L.Tablet key={i} cx={x} cy={y} s={0.9 * (1 - 0.35 * k)} op={1 - pr(t, t0 + 0.7, t0 + 0.9)} rot={-30} />;
  });
  return (
    <>
      <Floor />
      <L.Blister cx={hx} cy={640} s={1.15 * bl} op={bl} taken={taken} />
      {tabs}
      <Hero x={hx} s={hs * hero} op={hero} vk={vk} t={t} role="yellow" pose={pose} />
      <L.Heart cx={hx + 190} cy={gyc(GROUND, hs) - 300 * hs} s={0.8 * heart} op={heart} color={PAS} />
      {/* kronis -> AIDS dihalangi perisai */}
      <g opacity={kb} transform={`translate(790 780) scale(${kb})`}>
        <rect x={-150} y={-70} width={300} height={140} rx={50} fill={C_KRON} />
        <text x={0} y={14} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={44} fill={INK}>fase kronis</text>
      </g>
      <Virus x={700} y={668} r={32 * vk * kb} t={t} />
      <g opacity={ab} transform={`translate(790 1260) scale(${ab})`}>
        <rect x={-150} y={-70} width={300} height={140} rx={50} fill={C_AIDS} />
        <text x={0} y={18} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={54} fill={INK}>AIDS</text>
      </g>
      <Arrow x1={790} y1={870} x2={790} y2={1010} k={arr} c="#EAF2FB" />
      <L.Shield cx={790} cy={1065} s={0.62 * sh} op={sh} />
    </>
  );
};

// ---- adegan 8 (kalimat 9): lalu, bagaimana dengan AIDS? ----
const Scene8: React.FC<{ t: number }> = ({ t }) => {
  const a = T(9);
  const box = pop(t, a + 0.1, 0.5);
  const q = pop(t, a + 0.55, 0.45);
  const bob = Math.sin(Math.max(0, t - a - 0.8) * 5) * 8;
  return (
    <>
      <g opacity={box} transform={`translate(540 960) scale(${box})`}>
        <rect x={-330} y={-150} width={660} height={300} rx={110} fill={C_AIDS} />
        <text x={0} y={40} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={150} fill={INK}>AIDS</text>
      </g>
      <L.SpeechBubble cx={800} cy={600 + bob} s={1.5 * q} op={q} tail="l" text="?" w={200} />
    </>
  );
};

// ---- adegan 9 (kalimat 10): AIDS = tahap lanjut; sistem kekebalan sangat lemah ----
const CD4X = [160, 350, 540, 730, 920];
const Scene9: React.FC<{ t: number }> = ({ t }) => {
  const a = T(10), c1 = CL(10, 1);
  const bar = pop(t, a + 0.05, 0.45);
  const mv = pr(t, a + 0.6, a + 1.7, sine);
  const vx = lerp(segMid('kron'), segMid('aids'), mv), vy = 690 - Math.sin(mv * Math.PI) * 60;
  const hl = 1 + 0.1 * pr(t, a + 1.7, a + 2.1, back);
  const cells = CD4X.map((x, i) => {
    const o = pop(t, a + 1.3 + i * 0.15, 0.4);
    const fade = pr(t, c1 + 0.5 + i * 0.5, c1 + 1.0 + i * 0.5, sine);
    const keep = i === 4;
    return { x, o, fade: keep ? 0.78 * fade : fade };
  });
  return (
    <>
      <Seg y={800} k="awal" col={C_AWAL} label="fase awal" op={bar * 0.5} />
      <Seg y={800} k="kron" col={C_KRON} label="fase kronis" op={bar * 0.5} />
      <Seg y={800} k="aids" col={C_AIDS} label="AIDS" op={bar} sc={hl} />
      <Virus x={vx} y={vy} r={42 * bar} t={t} />
      {cells.map((c, i) =>
        c.o < 0.01 ? null : <FlatCell key={i} cx={c.x} cy={1160} r={62 * c.o * (1 - 0.45 * c.fade)} color={SHAPE_COL.cd4} nuc={SHAPE_COL.cd4Dark} op={Math.min(1, c.o * 3) * (1 - 0.8 * c.fade)} rec={0.5} recN={12} />,
      )}
    </>
  );
};

// ---- adegan 10 (kalimat 11): infeksi oportunistik, CD4 di bawah 200 ----
const Scene10: React.FC<{ t: number }> = ({ t }) => {
  const a = T(11), c1 = CL(11, 1), c2 = CL(11, 2), c3 = CL(11, 3);
  const hero = pop(t, a + 0.05, 0.5);
  const vk = pr(t, a + 0.2, a + 0.8, back);
  const side = pr(t, c3 - 0.1, c3 + 0.5, sine); // beralih ke grafik
  const mic = [0, 1, 2].map((i) => {
    const k = pr(t, c1 + 0.15 + i * 0.35, c1 + 2.4 + i * 0.35, sine);
    const o = pop(t, c1 + 0.1 + i * 0.3, 0.4);
    return { x: lerp(980, 470 + i * 8, k), y: 1010 + i * 130 + Math.sin(t * 5 + i) * 8, o: o * (1 - 0.75 * side) };
  });
  const lean = pr(t, c2 + 1.0, c2 + 2.2, sine);
  const pose: Pose = { head: 16 * lean, lean: 8 * lean, armL: [7 + 14 * lean, -20 * lean, 0], armR: [7 + 14 * lean, -20 * lean, 0] };
  const chart = pop(t, c3 + 0.2, 0.5);
  const prog = pr(t, c3 + 0.5, c3 + 2.1, sine);
  return (
    <>
      <Floor />
      <g opacity={1 - 0.7 * side}>
        <Hero x={260} s={0.8 * hero} op={hero} vk={vk} t={t} role="yellow" pose={pose} />
      </g>
      {mic.map((m, i) => m.o > 0.01 && <L.Microbe key={i} cx={m.x} cy={m.y} s={0.62 * m.o} op={Math.min(1, m.o * 2)} />)}
      <L.LineChart cx={660} cy={880} s={1.0 * chart} op={chart} w={640} h={420} points={[0.92, 0.82, 0.66, 0.5, 0.36, 0.22, 0.12]} threshold={0.3} progress={prog} color={SHAPE_COL.cd4} smooth />
    </>
  );
};

// ---- adegan 11 (kalimat 12): HIV tidak selalu terlihat dari penampilan ----
const Scene11: React.FC<{ t: number }> = ({ t }) => {
  const a = T(12), c1 = CL(12, 1);
  const lk = [0, 1, 2, 3].map((i) => (i === 2 || i === 3 ? pop(t, c1 + 0.1 + (i - 2) * 0.25, 0.45) : 0));
  const mg = pop(t, a + 0.1, 0.45);
  const sw = pr(t, a + 0.4, c1 + 1.2, sine);
  const mx = lerp(250, 720, sw);
  const cr = pop(t, c1 + 0.9, 0.45);
  return (
    <>
      <Floor />
      <RowPeople t={t} a={a - 0.1} lensK={lk} />
      <L.Magnifier cx={mx} cy={MAG_Y} s={0.95 * mg} op={mg} rot={-10} />
      <L.CrossBadge cx={620} cy={700} s={1.35 * cr} op={cr} />
    </>
  );
};

// ---- adegan 12 (kalimat 13): hidup dengan HIV tanpa gejala selama bertahun-tahun ----
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR'];
const Scene12: React.FC<{ t: number }> = ({ t }) => {
  const a = T(13), c1 = CL(13, 1);
  const hero = pop(t, a + 0.05, 0.5);
  const ok = pop(t, c1 + 0.9, 0.45);
  const cal = pop(t, c1 + 0.2, 0.5);
  const t0 = c1 + 0.9, dt = 1.05;
  const idx = Math.max(0, Math.min(2, Math.floor((t - t0) / dt)));
  const tear = t < t0 ? 0 : Math.min(1, ((t - t0) - idx * dt) / 0.7);
  const wave = pr(t, c1 + 0.5, c1 + 1.1, sine);
  return (
    <>
      <Floor />
      <Hero x={310} s={0.88 * hero} op={hero} t={t} role="yellow" pose={{ armL: [7 + 30 * wave, 0, 0], armR: [7 + 130 * wave, -10 * wave, 0] }} />
      <L.CheckBadge cx={530} cy={930} s={0.8 * ok} op={ok} />
      <L.TearCalendar cx={800} cy={880} s={1.5 * cal} op={cal} month={MONTHS[idx]} next={MONTHS[idx + 1]} tear={t < t0 ? 0 : tear} />
    </>
  );
};

// ---- adegan 13 (kalimat 14): hanya tes HIV yang bisa mengetahui status ----
const Scene13: React.FC<{ t: number }> = ({ t }) => {
  const a = T(14);
  const hero = pop(t, a + 0.05, 0.5);
  const tube = pop(t, a + 0.3, 0.45);
  const kit = pop(t, a + 0.5, 0.45);
  const dk = pr(t, a + 1.0, a + 2.0, sine);
  const dx = lerp(560, 810, dk), dy = lerp(760, 930, dk) - Math.sin(dk * Math.PI) * 120;
  const lines = t > a + 2.9 ? 2 : t > a + 2.1 ? 1 : 0;
  const lens = pop(t, a + 2.9, 0.5);
  const ok = pop(t, a + 3.1, 0.45);
  return (
    <>
      <Floor />
      <Hero x={250} s={0.88 * hero} op={hero} t={t} role="blue" lens={false} />
      {lens > 0.02 && (
        <g>
          <circle cx={250} cy={gyc(GROUND, 0.88) - 120 * 0.88} r={52 * 0.88 * lens} fill="#fff" opacity={0.38} />
          <FlatVirus cx={250} cy={gyc(GROUND, 0.88) - 120 * 0.88} r={25 * 0.88 * lens} rot={t * 14} />
        </g>
      )}
      <L.BloodTube cx={560} cy={620} s={0.95 * tube} op={tube} level={0.7} rot={-8} />
      <L.TestKit cx={810} cy={1080} s={1.3 * kit} op={kit} lines={lines as 0 | 1 | 2} />
      {dk > 0.01 && dk < 0.99 && <L.BloodDrop cx={dx} cy={dy} s={0.4 * (1 - 0.2 * dk)} />}
      <L.CheckBadge cx={810} cy={760} s={0.8 * ok} op={ok} />
    </>
  );
};

const PILLS: { a: number; b: number; text: string; k: KK; x: number; y: number; size?: number }[] = [
  { a: T(3) + 0.1, b: CL(3, 1) - 0.1, text: 'awal infeksi', k: 'neutral', x: 540, y: 560, size: 40 },
  { a: CL(3, 1) + 0.7, b: T(4) - 0.1, text: 'demam', k: 'neutral', x: 850, y: 640, size: 38 },
  { a: CL(3, 2) + 0.2, b: T(4) - 0.1, text: 'ruam', k: 'neutral', x: 230, y: 860, size: 38 },
  { a: CL(3, 3) + 0.4, b: T(4) - 0.1, text: 'nyeri otot', k: 'neutral', x: 540, y: 700, size: 38 },
  { a: CL(4, 1) + 0.2, b: T(5) - 0.1, text: 'tanpa gejala', k: 'neutral', x: 820, y: 640, size: 40 },
  { a: T(7) + 0.7, b: CL(7, 1) - 0.1, text: 'tanpa pengobatan', k: 'neutral', x: 540, y: 800, size: 42 },
  { a: CL(7, 1) + 1.2, b: T(8) - 0.1, text: 'sepuluh tahun', k: 'neutral', x: 400, y: 910, size: 40 },
  { a: CL(7, 1) + 3.3, b: T(8) - 0.1, text: 'atau lebih', k: 'neutral', x: 900, y: 1190, size: 36 },
  { a: T(8) + 0.25, b: CL(8, 1) + 4.5, text: 'ARV', k: 'arv', x: 280, y: 430, size: 44 },
  { a: T(8) + 0.9, b: CL(8, 1) - 0.1, text: 'teratur', k: 'neutral', x: 560, y: 560, size: 38 },
  { a: CL(8, 1) + 3.5, b: T(9) - 0.1, text: 'tetap sehat', k: 'neutral', x: 500, y: 830, size: 36 },
  { a: T(10) + 2.1, b: T(11) - 0.1, text: 'tahap lanjut', k: 'neutral', x: 800, y: 640, size: 38 },
  { a: CL(10, 1) + 0.1, b: T(11) - 0.1, text: 'sistem kekebalan tubuh', k: 'neutral', x: 540, y: 990, size: 36 },
  { a: CL(10, 1) + 1.9, b: T(11) - 0.1, text: 'sangat lemah', k: 'neutral', x: 540, y: 1300, size: 40 },
  { a: CL(11, 2) + 0.2, b: CL(11, 3) + 0.4, text: 'infeksi oportunistik', k: 'neutral', x: 620, y: 780, size: 40 },
  { a: CL(11, 3) + 1.5, b: T(12) - 0.1, text: 'di bawah 200', k: 'neutral', x: 740, y: 1215, size: 36 },
  { a: CL(13, 1) + 0.25, b: T(14) - 0.1, text: 'bertahun-tahun', k: 'neutral', x: 800, y: 600, size: 38 },
  { a: CL(13, 1) + 0.15, b: T(14) - 0.1, text: 'tanpa gejala', k: 'neutral', x: 300, y: 580, size: 36 },
  { a: T(14) + 0.5, b: CL(1, 0) + 999, text: 'tes HIV', k: 'neutral', x: 810, y: 1300, size: 44 },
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
export const S2E11Full: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const t = f / FPS;
  const g = gradAt(t);
  const cue = CUES.find((c) => t >= c.a - 0.05 && t < c.b);
  const ck = cue ? Math.min(1, (t - cue.a + 0.05) / 0.18) : 0;
  const subOn = t < CLOSE - 0.05;
  const scenes = [Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7, Scene8, Scene9, Scene10, Scene11, Scene12, Scene13];
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg,${g[0]} 0%,${g[1]} 55%,${g[2]} 100%)` }}>
      <AbsoluteFill style={{ background: 'radial-gradient(760px 760px at 50% 40%, rgba(120,190,255,0.22), transparent 70%)' }} />
      {t < CLOSE + 0.3 && (
        <AbsoluteFill style={{ transform: `scale(${settle(t)})`, transformOrigin: '50% 45%', opacity: 1 - ez(t, CLOSE - 0.1, CLOSE + 0.4) }}>
          <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', left: 0, top: 0 }}>
            {scenes.map((S, i) => (
              <SceneWrap key={i} i={i} t={t}>
                <S t={t} />
              </SceneWrap>
            ))}
          </svg>
          <Pills t={t} />
          <LegendBox t={t} a={T(3) + 0.3} b={T(3) + 4.8} items={[['#FF9C85', 'Virus HIV']]} />
          <LegendBox t={t} a={T(5) + 0.2} b={T(5) + 4.6} items={[['#FF9C85', 'Virus HIV']]} />
          <LegendBox t={t} a={T(10) + 1.2} b={T(10) + 5.4} items={[['#8FBDF7', 'Sel CD4']]} />
          <LegendBox t={t} a={CL(11, 3) + 0.2} b={T(12) - 0.1} items={[['#8FBDF7', 'Sel CD4'], ['#FF6B4D', '200']]} />
        </AbsoluteFill>
      )}
      {subOn && cue && (
        <div style={{ position: 'absolute', left: 70, width: 940, top: 1462, height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: FONT, fontWeight: 600, fontSize: 42, lineHeight: 1.2, color: '#FFFFFF', textShadow: '0 3px 16px #000000AA', opacity: ck, transform: `translateY(${(1 - ck) * 10}px)` }}>
          <div><Sub text={cue.text} /></div>
        </div>
      )}
      <Closing t={t} />
      <Audio src={staticFile('vo/S2E11.mp3')} />
    </AbsoluteFill>
  );
};
