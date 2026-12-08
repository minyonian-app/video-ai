import React from 'react';
import { AbsoluteFill, Audio, Img, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { FONT, FPS } from '../Board';
import { ez, lerp, win, out3, sine, back, in3 } from '../motion';
import * as L from '../shared/library';
import { LIB_COL } from '../shared/library';
import { FlatVirus, FlatCell, SHAPE_COL, Star } from '../shared/shapes';
import { Actor } from '../shared/actor';
import type { ActorRole, Pose } from '../shared/actor';
import { CUES, CLOSE, SCENE_T, T, TE, CL, EP_DUR } from './timeline';

export const S2E7_FRAMES = Math.ceil(EP_DUR * FPS);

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

Centers for Disease Control and Prevention. Can HIV be transmitted by mosquitoes or other insects? (HIV/AIDS Questions and Answers, arsip).
https://webarchive.library.unt.edu/web/20080917231759/http:/www.cdc.gov/hiv/resources/qa/qa32.htm

Centers for Disease Control and Prevention. How HIV Spreads.
https://www.cdc.gov/hiv/causes/index.html`;

const parseRefs = (raw: string) => {
  const blocks = raw.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const title = blocks[0];
  const items = blocks.slice(1).map((b) => {
    const lines = b.split('\n');
    const m = lines[0].match(/^(\d+)\.\s*(.*)$/);
    return { n: m ? m[1] : '', c: m ? m[2] : lines[0], u: lines.slice(1).join(' ') };
  });
  return { title, items };
};



// ---------------- latar gradien (bergeser halus tiap adegan) ----------------
type Grad = [string, string, string];
const CLOSE_GRAD: Grad = ['#0A2540', '#0F3B66', '#0B4F63'];
const B1: Grad = ['#0A1F3D', '#123A60', '#17506F']; // biru laut
const B2: Grad = ['#0D1B45', '#1E2F6B', '#2B4A85']; // biru tua
const B3: Grad = ['#14183F', '#2A2A6B', '#3B4A8A']; // indigo
const B4: Grad = ['#08283A', '#0F4A5C', '#167A80']; // teal
const BG: Grad[] = [B1, B1, B2, B2, B3, B4, B1, B1, B3, B2, B4, B1];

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



const GRP = ['#F4D77E', '#7ED6A8', '#8FBDF7'];
const Virus: React.FC<{ x: number; y: number; r: number; dim?: number; t: number; seed?: number }> = ({ x, y, r, dim = 1, t, seed = 0 }) =>
  r < 2 || dim < 0.01 ? null : <FlatVirus cx={x} cy={y} r={r} dim={dim} rot={t * 5 + seed * 40} />;
const pr = (t: number, a: number, b: number, e: (x: number) => number = out3) => ez(t, a, b, e);

const SceneWrap: React.FC<{ i: number; t: number; children: React.ReactNode }> = ({ i, t, children }) => {
  const o = win(t, SCENE_T[i], SCENE_T[i + 1] + 0.25, 0.45);
  if (o < 0.005) return null;
  return <g opacity={o}>{children}</g>;
};

// ---------------- tetes cairan (lima cairan, tiap tetes membawa virus) ----------------
const DROP_D = 'M 0 -90 C 40 -34 64 -6 64 30 A 64 64 0 0 1 -64 30 C -64 -6 -40 -34 0 -90 Z';
const FL = { darah: '#F0616A', mani: '#F2F4F8', vagina: '#F4A6C8', dubur: '#FFC38A', asi: '#FFE9A8', bening: '#8FD3F0' };
const FLUIDS = [FL.darah, FL.mani, FL.vagina, FL.dubur, FL.asi];
const Drop: React.FC<{ x: number; y: number; s?: number; color: string; op?: number; virus?: boolean; rot?: number; t?: number }> = ({ x, y, s = 1, color, op = 1, virus = true, rot = 0, t = 0 }) =>
  s < 0.02 || op < 0.01 ? null : (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={op}>
      <path d={DROP_D} fill={color} />
      <ellipse cx={-30} cy={22} rx={9} ry={18} fill="#fff" opacity={0.35} transform="rotate(20 -30 22)" />
      {virus && <FlatVirus cx={4} cy={30} r={25} rot={t * 24} />}
    </g>
  );
const bob = (t: number, i: number, a = 6) => Math.sin(t * 2.4 + i * 1.3) * a;
const pop = (t: number, a: number, d = 0.4) => pr(t, a, a + d, back);


// ---------------- komponen kecil episode ini ----------------
const FOOD = ['#F4D77E', '#7ED6A8', '#FFB07A'];
const Plate: React.FC<{ x: number; y: number; s?: number; op?: number; food?: boolean }> = ({ x, y, s = 1, op = 1, food = true }) =>
  s < 0.02 || op < 0.01 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
      <ellipse cx={0} cy={10} rx={130} ry={34} fill="#B3C7DC" />
      <ellipse cx={0} cy={0} rx={130} ry={34} fill="#FFFFFF" />
      <ellipse cx={0} cy={-2} rx={86} ry={20} fill="#DDEBFF" />
      {food && (
        <>
          <ellipse cx={-26} cy={-10} rx={34} ry={20} fill={FOOD[0]} />
          <circle cx={22} cy={-12} r={16} fill={FOOD[1]} />
          <circle cx={44} cy={-6} r={11} fill={FOOD[2]} />
        </>
      )}
    </g>
  );
const Spoon: React.FC<{ x: number; y: number; rot?: number; s?: number; op?: number }> = ({ x, y, rot = 0, s = 1, op = 1 }) =>
  s < 0.02 || op < 0.01 ? null : (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={op}>
      <rect x={-8} y={0} width={16} height={120} rx={8} fill="#EAF2FB" />
      <ellipse cx={0} cy={-18} rx={26} ry={36} fill="#EAF2FB" />
      <ellipse cx={-8} cy={-26} rx={7} ry={15} fill="#fff" opacity={0.6} />
    </g>
  );
const Glass: React.FC<{ x: number; y: number; s?: number; op?: number }> = ({ x, y, s = 1, op = 1 }) =>
  s < 0.02 || op < 0.01 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
      <path d="M -34 -80 H 34 L 28 0 Q 27 8 18 8 H -18 Q -27 8 -28 0 Z" fill={LIB_COL.glass} opacity={0.85} />
      <path d="M -31 -36 H 31 L 28 0 Q 27 8 18 8 H -18 Q -27 8 -28 0 Z" fill="#72B9F0" opacity={0.8} />
    </g>
  );
const Dpl: React.FC<{ x: number; y: number; s?: number; color: string; op?: number; virus?: boolean; t?: number }> = (p) => <Drop {...p} />;
const bez = (u: number, p0: number[], c: number[], p2: number[]) => [
  (1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * c[0] + u * u * p2[0],
  (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * c[1] + u * u * p2[1],
];
const Badge: React.FC<{ kind: 'ok' | 'no'; x: number; y: number; s?: number; k: number }> = ({ kind, x, y, s = 0.6, k }) =>
  k < 0.02 ? null : kind === 'ok' ? <L.CheckBadge cx={x} cy={y} s={s * k} op={k} /> : <L.CrossBadge cx={x} cy={y} s={s * k} op={k} />;
// ================= komponen episode ini (tokoh manusia = karakter modular src/shared/actor.tsx) =================
const SAL = '#CFE8F7'; // air liur (bening, tanpa virus)
const BLOOD = '#F0616A';
const rad = (d: number) => (d * Math.PI) / 180;
const GROUND = 1440; // garis tanah baku
const Floor: React.FC = () => <rect x={-300} y={GROUND} width={1700} height={900} fill="#030E26" opacity={0.34} />;
const cyOf = (gy: number, s: number) => gy - 354 * s;
// tokoh tampak depan; gy = garis tanah
const Fr: React.FC<{ x: number; gy?: number; s: number; role: ActorRole; pose?: Pose; op?: number }> = ({ x, gy = GROUND, s, role, pose, op = 1 }) =>
  op < 0.005 || s < 0.01 ? null : <Actor cx={x} cy={cyOf(gy, s)} s={s} role={role} pose={pose} op={op} />;
const chest = (x: number, gy: number, s: number) => [x, cyOf(gy, s) - 120 * s];
const headTop = (gy: number, s: number) => cyOf(gy, s) - 312 * s;
// titik gigitan di sisi luar lengan atas (lengan tetap di samping badan); side 'R' = lengan di kanan layar
const armEdge = (x: number, gy: number, s: number, side: 'L' | 'R') => [x + (side === 'R' ? 1 : -1) * s * 118, cyOf(gy, s) - 140 * s];
// lensa virus di dada tokoh (virus di dalam tubuh)
const Lens: React.FC<{ x: number; gy?: number; s: number; op?: number }> = ({ x, gy = GROUND, s, op = 1 }) => {
  const [cx, cy] = chest(x, gy, s);
  return op < 0.02 ? null : <L.BodyLens cx={cx} cy={cy} s={1.35 * s * op} op={op} />;
};
// nyamuk: flip = menghadap kiri. wing = fase kepak (cepat saat terbang)
const Mq: React.FC<{ x: number; y: number; s?: number; rot?: number; flip?: boolean; belly?: number; prob?: number; t: number; fly?: boolean; op?: number }> = ({ x, y, s = 1, rot = 0, flip = false, belly = 0, prob = 1, t, fly = true, op = 1 }) =>
  s < 0.02 || op < 0.01 ? null : (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} opacity={op}>
      <L.Mosquito cx={0} cy={0} s={s} rot={rot} belly={belly} prob={prob} wing={fly ? t * 46 : 0.3} />
    </g>
  );
// ujung belalai (koordinat kanvas)
const tipOf = (x: number, y: number, s: number, rot: number, flip: boolean, prob = 1) => {
  const L_ = s * (72 + 90 * prob);
  return [x + (flip ? -1 : 1) * L_ * Math.cos(rad(rot)), y + L_ * Math.sin(rad(rot))];
};
// posisi badan nyamuk supaya ujung belalai tepat di (tx,ty)
const bodyFor = (tx: number, ty: number, s: number, rot: number, flip: boolean) => {
  const L_ = s * 162;
  return [tx - (flip ? -1 : 1) * L_ * Math.cos(rad(rot)), ty - L_ * Math.sin(rad(rot))];
};
const S0 = 0.95; // skala tokoh dua orang
const MS = 1.4; // skala nyamuk utama
const YX = 170, BX = 910; // orang dengan HIV (kuning) kiri, kamu (biru) kanan
const BR = 20; // sudut gigitan di sisi lengan
const MQS = 0.5; // nyamuk terbang (kecil)
const MFS = 0.5; // nyamuk mendarat di kulit
// titik belalai masuk di puncak bahu (permukaan kulit mendatar); side 'R' = bahu di kanan layar
const feedTip = (x: number, s: number, side: 'L' | 'R') => [x + (side === 'R' ? 1 : -1) * s * 74, cyOf(GROUND, s) - 222 * s];
// nyamuk mendarat: kaki di kulit, belalai miring masuk. (x,y) = titik belalai masuk; flip = menghadap kiri
const Mf: React.FC<{ x: number; y: number; s?: number; flip?: boolean; depth?: number; dmax?: number; belly?: number; t: number; op?: number }> = ({ x, y, s = MFS, flip = false, depth = 0, dmax, belly = 0, t, op = 1 }) =>
  op < 0.01 ? null : (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} opacity={op}>
      <L.MosquitoFeed cx={0} cy={0} s={s} depth={depth} dmax={dmax} belly={belly} wing={t * 34} />
    </g>
  );
// pusat badan nyamuk terbang yang akan mendarat di titik (tx,ty)
const flyAt = (tx: number, ty: number, flip: boolean, s = MQS) => bodyFor(tx, ty, s, 35, flip);

// ---- Adegan 1 (kalimat 1): nyamuk menggigit lengan orang dengan HIV (perut terisi darah), lalu terbang dan menggigit lengan kamu
const Scene1: React.FC<{ t: number }> = ({ t }) => {
  const c1 = CL(1, 1);
  const pp = pr(t, 0.0, 0.6, back);
  const [ytx, yty] = feedTip(YX, S0, 'R');
  const [btx, bty] = feedTip(BX, S0, 'L');
  const [gx, gy] = flyAt(ytx, yty, true);
  const [lx, ly] = flyAt(btx, bty, false);
  const fin = pr(t, 0, 1.2, sine);
  const mv = pr(t, c1, c1 + 1.1, sine);
  const arc = Math.sin(mv * Math.PI) * 190;
  const x = t < c1 ? lerp(560, gx, fin) : lerp(gx, lx, mv);
  const y = t < c1 ? lerp(520, gy, fin) : lerp(gy, ly, mv) - arc;
  const flip = !(t >= c1 && mv > 0.5);
  const belly = pr(t, 1.5, 2.6, sine);
  const dY = pr(t, 1.2, 1.6) * (1 - pr(t, c1 - 0.5, c1 - 0.15));
  const lY = t < c1 ? pr(fin, 0.9, 1) : 1 - pr(mv, 0, 0.1);
  const lB = pr(mv, 0.9, 1);
  const dB = pr(t, c1 + 1.15, c1 + 1.5);
  return (
    <>
      <Floor />
      <Fr x={YX} s={S0 * pp} role="yellow" op={pp} />
      <Lens x={YX} s={S0} op={pp} />
      <Fr x={BX} s={S0 * pp} role="blue" op={pp} />
      <Mq x={x} y={y} s={MQS} rot={35} flip={flip} belly={t < c1 ? belly : 1} t={t} fly op={1 - Math.max(lY, lB)} />
      <Mf x={ytx} y={yty} flip depth={dY} belly={belly} t={t} op={lY} />
      <Mf x={btx} y={bty} depth={dB} belly={1} t={t} op={lB} />
    </>
  );
};

// ---- Adegan 2 (kalimat 2-3): virus mencoba berpindah lewat nyamuk ke "kamu"; "Tidak." = terpental kembali
const Scene2: React.FC<{ t: number }> = ({ t }) => {
  const [bx, by] = armEdge(BX, GROUND, S0, 'L');
  const [btx, bty] = feedTip(BX, S0, 'L');
  const [cx0, cy0] = chest(YX, GROUND, S0);
  const go = pr(t, T(2) + 0.15, T(2) + 1.9, sine) * 0.8;
  const back_ = pr(t, T(3) + 0.1, T(3) + 1.0, sine);
  const u = go * (1 - back_);
  const [vx, vy] = bez(u, [cx0, cy0], [540, 600], [BX - 250, by - 100]);
  const q = pop(t, T(2) + 0.9, 0.4) * (1 - pr(t, T(3), T(3) + 0.3));
  const cr = pop(t, T(3) + 0.05, 0.4) * (1 - pr(t, T(4) - 0.5, T(4) - 0.1));
  const tilt = pr(t, T(2) + 0.6, T(2) + 1.2, sine) * (1 - pr(t, T(3), T(3) + 0.5, sine));
  return (
    <>
      <Floor />
      <Fr x={YX} s={S0} role="yellow" />
      <Lens x={YX} s={S0} />
      <Fr x={BX} s={S0} role="blue" pose={{ head: 14 * tilt }} />
      <Mf x={btx} y={bty} depth={0.9} belly={1} t={t} />
      <L.SpeechBubble cx={BX - 40} cy={headTop(GROUND, S0) - 130} s={0.85 * q} op={q} text="?" w={200} tail="r" />
      <FlatVirus cx={vx} cy={vy} r={28} rot={t * 30} />
      <Badge kind="no" x={vx} y={vy - 95} s={0.7} k={cr} />
    </>
  );
};

// ---- Adegan 3 (kalimat 4-5): alasan pertama. Zoom kamera MAKRO: belalai menembus kulit, menyuntikkan air liur sendiri, bukan darah korban sebelumnya
const SURF = 990; // permukaan kulit di adegan makro
const VESSEL_Y = 1260;
const Scene3: React.FC<{ t: number }> = ({ t }) => {
  const cA = T(5) - 0.15, cB = T(5) + 1.0; // jendela zoom
  const zoom = pr(t, cA, cB, sine);
  const wideOp = 1 - pr(t, cA + 0.35, cB - 0.1);
  const macroOp = pr(t, cA + 0.4, cB);
  // ---- tampak lebar (lanjutan adegan 2): kamu digigit di sisi lengan
  const [bx, by] = feedTip(BX, S0, 'L');
  const zs = lerp(1, 5.2, zoom * zoom);
  // ---- tampak makro
  const pierce = pr(t, CL(5, 1) - 0.1, CL(5, 1) + 0.85, sine);
  const SM = 1.5, DM = 150; // skala nyamuk makro, kedalaman belalai (satuan lokal)
  const dpx = DM * SM * pierce; // kedalaman belalai (px kanvas)
  const tipY = SURF + dpx;
  const tipX = 540 + dpx / Math.tan(rad(58));
  const c2 = CL(5, 2);
  const c3 = CL(5, 3);
  const drops = [0, 1, 2, 3].map((i) => {
    const u = (t - (c2 + 0.1 + i * 0.5)) / 0.9;
    return u < 0 || u > 1 ? null : { u, i };
  });
  const lab = pr(t, c2 + 0.1, c2 + 0.5) * (1 - pr(t, c3 - 0.2, c3 + 0.1));
  const rd = pop(t, c3, 0.5);
  const crs = pop(t, c3 + 0.9, 0.4);
  const dent = 10 * pierce;
  const skinTop = `M -60 ${SURF} L 470 ${SURF} Q 540 ${SURF + dent * 1.6} 610 ${SURF} L 1140 ${SURF} L 1140 1420 L -60 1420 Z`;
    return (
    <>
      <g opacity={wideOp} transform={`translate(${bx} ${by}) scale(${zs}) translate(${-bx} ${-by})`}>
        <Floor />
        <Fr x={BX} s={S0} role="blue" />
        <Mf x={bx} y={by} depth={0.9} belly={1} t={t} />
      </g>
      <g opacity={macroOp} transform={`translate(540 1100) scale(${lerp(0.45, 1, zoom)}) translate(-540 -1100)`}>
        <path d={skinTop} fill="#E7A98B" />
        <path d={`M -60 ${SURF} L 470 ${SURF} Q 540 ${SURF + dent * 1.6} 610 ${SURF} L 1140 ${SURF} L 1140 1075 Q 540 1095 -60 1075 Z`} fill="#F3CDAE" />
        {[120, 300, 760, 960].map((x, i) => (
          <circle key={i} cx={x} cy={1150 + (i % 2) * 60} r={7} fill="#D78F70" opacity={0.7} />
        ))}
        <rect x={-60} y={VESSEL_Y - 62} width={1200} height={124} fill="#C9434D" />
        <rect x={-60} y={VESSEL_Y - 50} width={1200} height={100} fill={BLOOD} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <ellipse key={i} cx={((i * 220 + t * 70) % 1320) - 100} cy={VESSEL_Y + ((i % 3) - 1) * 18} rx={34} ry={20} fill="#FF9AA0" opacity={0.85} />
        ))}
        {drops.map((d) =>
          d ? (
            <g key={d.i} opacity={Math.sin(d.u * Math.PI)}>
              <circle cx={lerp(540, tipX, Math.min(1, d.u * 1.4))} cy={lerp(SURF, tipY, Math.min(1, d.u * 1.4))} r={15} fill={SAL} />
              {d.u > 0.7 &&
                [-1, 0, 1].map((k) => (
                  <circle key={k} cx={tipX + k * 46 * (d.u - 0.7) * 3.3} cy={tipY + 20 + (1 - Math.abs(k)) * 40 * (d.u - 0.7) * 3.3} r={20} fill={SAL} />
                ))}
            </g>
          ) : null,
        )}
        <Mf x={540} y={SURF} s={SM} depth={pierce} dmax={DM} belly={0.35} t={t} />
        <SvgPill x={800} y={1130} text="air liur" k="neutral" size={38} op={lab} />
        <g opacity={rd}>
          <g transform={`translate(230 520) scale(${1.3 * rd})`}>
            <path d={DROP_D} fill={BLOOD} />
            <FlatVirus cx={4} cy={30} r={25} rot={t * 24} />
          </g>
          <Badge kind="no" x={230} y={535} s={1.1} k={crs} />
        </g>
      </g>
    </>
  );
};

// ---- Adegan 4 (kalimat 6): belalai hanya menyisakan darah sangat kecil (tetes mengecil jauh di bawah ukuran semula)
const Scene4: React.FC<{ t: number }> = ({ t }) => {
  const s = 1.1;
  const fin = pop(t, T(6), 0.6);
  const mx = 330, my = 900;
  const [tx, ty] = tipOf(mx, my, s, 0, false);
  const c = CL(6, 1);
  const shrink = pr(t, c + 0.4, c + 3.0, sine);
  const dropS = lerp(1, 0.1, shrink);
  const ghost = pop(t, c, 0.5) * (1 - pr(t, TE(6) - 0.3, TE(6) + 0.2));
  const mag = pop(t, c + 2.6, 0.5);
  const dx = tx + 6, dy = ty + 12;
  return (
    <>
      <Mq x={mx} y={my} s={s * fin} rot={0} belly={0.35} t={t} fly={false} op={fin} />
      <g opacity={0.35 * ghost} transform={`translate(${dx} ${dy + 100}) scale(1.2)`}>
        <path d={DROP_D} fill="none" stroke="#fff" strokeWidth={5} strokeDasharray="14 12" />
      </g>
      <g transform={`translate(${dx} ${dy + 100 * dropS}) scale(${1.2 * dropS})`}>
        <path d={DROP_D} fill={BLOOD} />
        <FlatVirus cx={4} cy={30} r={25} rot={t * 24} dim={1 - 0.4 * shrink} />
      </g>
      <g opacity={mag}>
        <L.Magnifier cx={dx + 2} cy={dy + 52} s={0.8 * mag} />
      </g>
    </>
  );
};

// ---- Adegan 5 (kalimat 7): setelah makan nyamuk istirahat di daun untuk mencerna (jam berjalan), tidak langsung menggigit orang lain
const Scene5: React.FC<{ t: number }> = ({ t }) => {
  const c1 = CL(7, 1), c2 = CL(7, 2);
  const land = pr(t, T(7), T(7) + 1.0, sine);
  const digest = pr(t, c1, TE(7) - 2.2, sine);
  const clk = pop(t, c1 - 0.2, 0.5);
  const lav = pop(t, c2 - 0.1, 0.5);
  const arrow = pop(t, c2 + 0.3, 0.5);
  const cr = pop(t, c2 + 0.9, 0.5);
  const bs = 0.9;
  const [sx, sy] = chest(880, GROUND, bs);
  const [ltx, lty] = [400, 1192];
  const [lfx, lfy] = flyAt(ltx, lty, false, 0.7);
  return (
    <>
      <Floor />
      <g transform="translate(320 1250) rotate(-6)">
        <ellipse cx={0} cy={0} rx={290} ry={52} fill="#5FBF8F" />
        <path d="M -260 2 Q 0 -6 260 2" fill="none" stroke="#3FAF7C" strokeWidth={8} />
      </g>
      <Mq x={lerp(220, lfx, land)} y={lerp(720, lfy, land)} s={0.7} rot={35} belly={lerp(1, 0.15, digest)} t={t} fly op={1 - pr(land, 0.9, 1)} />
      <Mf x={ltx} y={lty} s={0.7} belly={lerp(1, 0.15, digest)} t={t} op={pr(land, 0.9, 1)} />
      <g opacity={clk}>
        <L.Clock cx={620} cy={700} s={1.15 * clk} frac={digest * 0.8 + 0.1} hour={3} />
      </g>
      <Fr x={880} s={bs * lav} role="blue" op={lav} pose={{ head: 8 }} />
      <g opacity={arrow}>
        <path d={`M 470 1010 Q 650 790 ${sx - 90} ${sy - 80}`} fill="none" stroke="#EAF2FB" strokeWidth={9} strokeDasharray="22 16" strokeLinecap="round" />
      </g>
      <Badge kind="no" x={650} y={880} s={0.75} k={cr} />
    </>
  );
};

// ---- Adegan 6 (kalimat 8): HIV tidak berkembang biak dan tidak bertahan hidup di dalam serangga (nyamuk melayang naik turun)
const Scene6: React.FC<{ t: number }> = ({ t }) => {
  const s = 1.6;
  const mx = 450, my0 = 960;
  const big = pop(t, T(8), 0.6);
  const hov = 44 * Math.sin(t * 2.6);
  const sway = 5 * Math.sin(t * 2.6 + 1);
  const my = my0 + hov;
  const star = pop(t, CL(8, 1), 0.5) * (1 - pr(t, CL(8, 2) - 0.2, CL(8, 2) + 0.2));
  const c3 = CL(8, 2);
  const vin = pop(t, c3 + 0.2, 0.5);
  const tryA = pr(t, c3 + 1.2, c3 + 2.0, sine);
  const tryB = pr(t, c3 + 2.0, c3 + 2.6, in3);
  const cr = pop(t, c3 + 2.5, 0.4);
  const die = pr(t, c3 + 2.9, TE(8) - 0.2, sine);
  const bx = mx - 76 * s, by = my + 5 * s;
  return (
    <>
      <Mq x={mx} y={my} s={s * big} rot={sway} belly={1} t={t} fly op={big} />
      <g opacity={star}>
        <Star cx={mx} cy={600 + 14 * Math.sin(t * 6)} r={80} fill={SHAPE_COL.receptor} />
      </g>
      {[0, 1].map((i) => (
        <g key={i} opacity={tryA * (1 - tryB) * 0.6}>
          <FlatVirus cx={bx + (i ? 56 : -56) * tryA} cy={by + (i ? -30 : 36) * tryA} r={30 * tryA} />
        </g>
      ))}
      <Virus x={bx} y={by} r={34 * vin * (1 - 0.35 * die)} dim={1 - 0.7 * die} t={t} />
      <Badge kind="no" x={bx + 10} y={by - 170 - hov * 0.2} s={0.9} k={cr} />
    </>
  );
};

// ---- bagian bersama adegan 7-8: daerah banyak nyamuk dan banyak kasus HIV (kerumunan = setengah badan dalam gelembung, virus di dada)
const CROWD_X = [130, 335, 540, 745, 950];
const BUB_Y = 1170, BUB_R = 96;
const SWARM = [
  [180, 720, 0.85, 0], [340, 580, 0.8, 1.1], [540, 700, 0.95, 2.2], [720, 570, 0.8, 3.3], [900, 720, 0.85, 4.4], [420, 880, 0.8, 5.5], [800, 900, 0.8, 6.6],
];
const SwarmArea: React.FC<{ t: number; a: number }> = ({ t, a }) => (
  <>
    <defs>
      {CROWD_X.map((x, i) => (
        <clipPath key={i} id={`crowd7_${i}`}>
          <circle cx={x} cy={BUB_Y} r={BUB_R} />
        </clipPath>
      ))}
    </defs>
    {CROWD_X.map((x, i) => {
      const k = pop(t, a + i * 0.25, 0.5);
      const cs = 0.46;
      const cy = BUB_Y + 62;
      return (
        <g key={i} opacity={k}>
          <circle cx={x} cy={BUB_Y} r={BUB_R * (0.85 + 0.15 * k)} fill="#fff" opacity={0.14} />
          <g clipPath={`url(#crowd7_${i})`}>
            <Actor cx={x} cy={cy} s={cs} role="teal" />
            <L.BodyLens cx={x} cy={cy - 120 * cs} s={1.35 * cs} />
          </g>
        </g>
      );
    })}
    {SWARM.map(([x, y, s, ph], i) => {
      const k = pop(t, a + 0.2 + i * 0.12, 0.5);
      return <Mq key={i} x={x + 40 * Math.sin(t * 1.6 + ph)} y={y + 30 * Math.cos(t * 2.1 + ph)} s={s * 0.6 * k} rot={Math.sin(t * 2 + ph) * 8} flip={Math.cos(t * 1.6 + ph) < 0} t={t + ph} op={k} />;
    })}
  </>
);

// ---- Adegan 7 (kalimat 9): bagaimana dengan daerah yang banyak nyamuk dan banyak kasus HIV?
const Scene7: React.FC<{ t: number }> = ({ t }) => {
  const q = pop(t, T(9) + 1.4, 0.5);
  return (
    <>
      <SwarmArea t={t} a={T(9) + 0.05} />
      <L.SpeechBubble cx={540} cy={440} s={1.0 * q} op={q} text="?" w={240} tail="l" />
    </>
  );
};

// ---- Adegan 8 (kalimat 10): CDC tidak menemukan bukti penularan lewat nyamuk atau serangga lain
const Scene8: React.FC<{ t: number }> = ({ t }) => {
  const doc = pop(t, CL(10, 1), 0.6);
  const sx = pr(t, CL(10, 1) + 0.4, CL(10, 1) + 3.4, sine);
  const mag = pop(t, CL(10, 1) + 0.2, 0.4);
  const cr = pop(t, CL(10, 1) + 3.5, 0.45);
  return (
    <>
      <SwarmArea t={t} a={-9} />
      <g opacity={doc}>
        <L.Document cx={540} cy={340} s={1.0 * doc} stamp />
        <SvgPill x={540} y={490} text="Centers for Disease Control and Prevention (CDC)" k="neutral" size={27} op={doc} />
      </g>
      <g opacity={mag}>
        <L.Magnifier cx={lerp(190, 880, sx)} cy={lerp(820, 760, Math.sin(sx * Math.PI))} s={1.0 * mag} />
      </g>
      <g opacity={cr}>
        <path d={`M 520 840 Q 420 960 ${CROWD_X[1] + 10} ${BUB_Y - BUB_R - 6}`} fill="none" stroke="#EAF2FB" strokeWidth={9} strokeDasharray="22 16" strokeLinecap="round" />
        <Badge kind="no" x={430} y={960} s={0.85} k={cr} />
      </g>
    </>
  );
};

// ---- Adegan 9 (kalimat 11): HIV butuh kontak cairan tubuh lewat selaput lendir, luka terbuka, atau langsung ke aliran darah (tiga lapisan selebar layar)
const Scene9: React.FC<{ t: number }> = ({ t }) => {
  const BY = [800, 1010, 1220];
  const H = 150;
  const a = [T(11) + 2.6, CL(11, 1) - 0.5, CL(11, 2) - 0.4];
  const arrive = [T(11) + 3.4, CL(11, 1) + 0.3, CL(11, 2) + 0.3];
  const k = a.map((v) => pr(t, v, v + 0.5, out3));
  const dr = pop(t, T(11) + 0.1, 0.5);
  const e1 = pr(t, arrive[0] - 0.9, arrive[0], sine);
  const e2 = pr(t, arrive[1] - 0.9, arrive[1], sine);
  const e3 = pr(t, arrive[2] - 0.9, arrive[2], sine);
  const px = 560;
  const py = lerp(lerp(lerp(560, BY[0], e1), BY[1], e2), BY[2], e3);
  const hit = arrive.map((v) => Math.sin(Math.min(1, Math.max(0, (t - v) / 0.5)) * Math.PI));
  return (
    <>
      <g opacity={k[0]}>
        <path d={`M -40 ${BY[0] - 40} Q 90 ${BY[0] - 80} 220 ${BY[0] - 40} T 480 ${BY[0] - 40} T 740 ${BY[0] - 40} T 1000 ${BY[0] - 40} T 1160 ${BY[0] - 40} L 1160 ${BY[0] + H - 50} L -40 ${BY[0] + H - 50} Z`} fill="#F4A6C8" />
        <ellipse cx={200} cy={BY[0] - 14} rx={90} ry={9} fill="#fff" opacity={0.28} />
        <ellipse cx={760} cy={BY[0] - 2} rx={110} ry={9} fill="#fff" opacity={0.22} />
      </g>
      <g opacity={k[1]}>
        <path d={`M -40 ${BY[1] - 40} H 480 L 540 ${BY[1] + 30} L 600 ${BY[1] - 40} H 1160 V ${BY[1] + H - 50} H -40 Z`} fill="#E8B896" />
        <path d={`M 480 ${BY[1] - 40} L 540 ${BY[1] + 30} L 600 ${BY[1] - 40} Z`} fill={BLOOD} />
      </g>
      <g opacity={k[2]}>
        <rect x={-40} y={BY[2] - 50} width={1200} height={H} fill="#C9434D" />
        <rect x={-40} y={BY[2] - 38} width={1200} height={H - 24} fill={BLOOD} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <ellipse key={i} cx={((i * 220 + t * 70) % 1320) - 100} cy={BY[2] + 24 + ((i % 3) - 1) * 16} rx={34} ry={20} fill="#FF9AA0" opacity={0.85} />
        ))}
      </g>
      {hit.map((h, i) => (h > 0.02 ? <circle key={i} cx={px} cy={BY[i]} r={50 + 130 * h} fill="#fff" opacity={0.22 * (1 - h)} /> : null))}
      <Drop x={px} y={py - 40 * (1 - Math.max(e1, 0))} s={0.95 * dr} color="#F0616A" op={dr} t={t} />
      <SvgPill x={190} y={BY[0] + 8} text="selaput lendir" k="neutral" size={32} op={k[0]} />
      <SvgPill x={190} y={BY[1] + 8} text="luka terbuka" k="neutral" size={32} op={k[1]} />
      <SvgPill x={190} y={BY[2] + 24} text="aliran darah" k="neutral" size={32} op={k[2]} />
    </>
  );
};

// ---- Adegan 10 (kalimat 12): jarum suntik yang dipakai bergantian memang bisa menularkan (bukan nyamuk); jarum menusuk sisi lengan
const Scene10: React.FC<{ t: number }> = ({ t }) => {
  const SS = 0.9, YX2 = 280, BX2 = 800;
  const c1 = T(12), c2 = CL(12, 1);
  const pp = pop(t, c1 - 0.2, 0.5);
  const [yE, armY] = armEdge(YX2, GROUND, SS, 'R');
  const [bE] = armEdge(BX2, GROUND, SS, 'L');
  const sy = pop(t, c1 + 0.1, 0.5);
  const draw = pr(t, c1 + 0.7, c1 + 1.5, sine);
  const mv = pr(t, c1 + 1.7, c2 - 0.1, sine);
  const inj = pr(t, c2 + 0.2, c2 + 1.0, sine);
  const SYS = 0.9;
  const xA = yE + 150 * SYS, xB = bE - 150 * SYS;
  const x = lerp(xA, xB, mv);
  const y = armY - Math.sin(mv * Math.PI) * 170;
  const sx = -Math.cos(mv * Math.PI); // -1: jarum ke kiri (menusuk orang dengan HIV), +1: ke kanan (menusuk kamu)
  const fill = lerp(0.25, 0.95, draw) * (1 - 0.7 * inj);
  const vk = pr(t, c2 + 0.1, c2 + 1.2, sine);
  const [cbx, cby] = chest(BX2, GROUND, SS);
  const [vx, vy] = [lerp(xB + 140 * SYS, cbx - 40, vk), lerp(y, cby, vk)];
  const ring = Math.sin(pr(t, c2 + 1.1, c2 + 1.8) * Math.PI);
  return (
    <>
      <Floor />
      <Fr x={YX2} s={SS * pp} role="yellow" op={pp} />
      <Lens x={YX2} s={SS} op={pp} />
      <Fr x={BX2} s={SS * pp} role="blue" op={pp} />
      <g opacity={sy} transform={`translate(${x} ${y}) scale(${sx * SYS} ${SYS})`}>
        <L.Syringe cx={0} cy={0} fill={0.06} />
        <rect x={-92} y={-22} width={Math.max(0, 150 * fill - 8)} height={44} rx={11} fill={BLOOD} />
      </g>
      {vk > 0.02 && vk < 0.999 && <FlatVirus cx={vx} cy={vy} r={24} rot={t * 30} />}
      {ring > 0.01 && <circle cx={cbx} cy={cby} r={70 + 90 * ring} fill="#fff" opacity={0.24 * (1 - ring)} />}
    </>
  );
};

// ---- Adegan 11 (kalimat 13): tidak perlu takut pada nyamuk, apalagi menjauhi orang dengan HIV (tangan di bahu)
const HUG_L: [number, number, number] = [75, -10, 0];
const mj = (a: [number, number, number], b: [number, number, number], k: number): [number, number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const Scene11: React.FC<{ t: number }> = ({ t }) => {
  const c2 = CL(13, 1);
  const lv = pop(t, T(13), 0.5);
  const ok = pop(t, T(13) + 0.6, 0.5);
  const g = pop(t, c2 - 0.2, 0.5);
  const near = pr(t, c2 + 0.1, c2 + 1.4, sine);
  const touch = pr(t, c2 + 1.3, c2 + 1.9, sine);
  const bob = near > 0.01 && near < 0.99 ? Math.abs(Math.sin(near * 14)) * 8 : 0;
  const heart = pop(t, c2 + 1.7, 0.5);
  const bx = lerp(250, 385, near), yx = lerp(1020, 695, near);
  const gy = GROUND - bob;
  return (
    <>
      <Floor />
      <Fr x={bx} gy={gy} s={0.88 * lv} role="blue" op={lv} pose={{ armR: mj([7, 0, 0], HUG_L, touch), head: 10 * (1 - near) }} />
      <Fr x={yx} gy={gy} s={0.88 * g} role="yellow" op={g} pose={{ armL: mj([7, 0, 0], HUG_L, touch) }} />
      <Lens x={yx} gy={gy} s={0.88} op={g} />
      <L.Heart cx={540} cy={640} s={0.75 * heart} op={heart} color="#F4A6C8" />
      <Mq x={880 + 30 * Math.sin(t * 1.4)} y={560 + 20 * Math.cos(t * 1.9)} s={0.5 * lv} rot={Math.sin(t * 2) * 6} t={t} op={lv} />
      <Badge kind="ok" x={880} y={430} s={0.7} k={ok} />
    </>
  );
};

// ---- Adegan 12 (kalimat 14): dari gigitan nyamuk, yang perlu dikhawatirkan hanya gatalnya
const Scene12: React.FC<{ t: number }> = ({ t }) => {
  const BS2 = 1.0, X = 700;
  const [ax, ay] = feedTip(X, BS2, 'L');
  const [fx, fy] = flyAt(ax, ay, false);
  const p = pop(t, T(14), 0.5);
  const fin = pr(t, T(14), CL(14, 0) + 0.8, sine);
  const leave = pr(t, CL(14, 1) - 0.3, CL(14, 1) + 1.2, in3);
  const x = lerp(lerp(160, fx, fin), -140, leave), y = lerp(lerp(620, fy, fin), 380, leave);
  const landed = pr(fin, 0.9, 1) * (1 - pr(leave, 0, 0.05));
  const dep = pr(t, CL(14, 0) + 0.8, CL(14, 0) + 1.1) * (1 - pr(t, CL(14, 1) - 0.6, CL(14, 1) - 0.3));
  const bump = pop(t, CL(14, 0) + 1.1, 0.5);
  const wig = Math.sin(t * 22) * 4;
  const itch = pop(t, CL(14, 1) + 0.1, 0.5);
  return (
    <>
      <Floor />
      <Fr x={X} s={BS2 * p} role="blue" op={p} />
      <Mq x={x} y={y} s={MQS} rot={35} belly={0.4} t={t} fly op={1 - landed} />
      <Mf x={ax} y={ay} depth={dep} belly={0.4} t={t} op={landed} />
      <circle cx={ax + 30} cy={ay + 6} r={16 * bump} fill="#FF8A7A" />
      <g opacity={itch} stroke="#FF8A7A" strokeWidth={9} strokeLinecap="round">
        {[0, 1, 2].map((i) => (
          <line key={i} x1={ax - 150 + i * 36 + wig} y1={ay - 56 - (i === 1 ? 16 : 0)} x2={ax - 132 + i * 36 + wig} y2={ay - 26 - (i === 1 ? 16 : 0)} />
        ))}
      </g>
    </>
  );
};

const PILLS: { a: number; b: number; text: string; k: KK; x: number; y: number; size?: number }[] = [];
const Pills: React.FC<{ t: number }> = ({ t }) => (
  <>
    {PILLS.map((p, i) => {
      const o = win(t, p.a, p.b, 0.3);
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
export const S2E7Full: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const t = f / FPS;
  const g = gradAt(t);
  const cue = CUES.find((c) => t >= c.a - 0.05 && t < c.b);
  const ck = cue ? Math.min(1, (t - cue.a + 0.05) / 0.18) : 0;
  const subOn = t < CLOSE - 0.05;
  const scenes = [Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7, Scene8, Scene9, Scene10, Scene11, Scene12];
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
          <LegendBox t={t} a={0.4} b={T(2) + 1.6} items={[['#FF9C85', 'Virus HIV']]} />
          <LegendBox t={t} a={CL(5, 3) + 0.2} b={CL(5, 3) + 2.4} items={[['#FF9C85', 'Virus HIV']]} />
          <LegendBox t={t} a={CL(8, 2) + 0.4} b={CL(8, 2) + 4.6} items={[['#FF9C85', 'Virus HIV']]} />
          <LegendBox t={t} a={T(11) + 0.4} b={T(11) + 4.4} items={[['#FF9C85', 'Virus HIV']]} />
        </AbsoluteFill>
      )}
      {subOn && cue && (
        <div style={{ position: 'absolute', left: 70, width: 940, top: 1462, height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: FONT, fontWeight: 600, fontSize: 42, lineHeight: 1.2, color: '#FFFFFF', textShadow: '0 3px 16px #000000AA', opacity: ck, transform: `translateY(${(1 - ck) * 10}px)` }}>
          <div><Sub text={cue.text} /></div>
        </div>
      )}
      <Closing t={t} />
      <Audio src={staticFile("vo/S2E7.mp3")} />
    </AbsoluteFill>
  );
};
