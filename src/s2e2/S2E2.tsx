import React from 'react';
import { AbsoluteFill, Audio, Img, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import { FONT, FPS } from '../Board';
import { ez, lerp, win, out3, sine, back, in3 } from '../motion';
import * as L from '../shared/library';
import { LIB_COL } from '../shared/library';
import { FlatVirus, FlatCell, SHAPE_COL } from '../shared/shapes';
import { Actor, ActorSide, Chair, POSES_FRONT, POSES_SIDE, NEUTRAL, NEUTRAL_SIDE } from '../shared/actor';
import type { ActorRole, ActorHair, Pose, SidePose } from '../shared/actor';
import { CUES, CLOSE, SCENE_T, T, CL, EP_DUR } from './timeline';

export const S2E2_FRAMES = Math.ceil(EP_DUR * FPS);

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

Kementerian Kesehatan RI. Peraturan Menteri Kesehatan Nomor 3 Tahun 2026 tentang Penanggulangan Penyakit (Pasal 2 huruf d; Pasal 26 ayat 1).
https://www.peraturan.go.id/files/permenkes-no-3-tahun-2026.pdf

World Health Organization. (2015). Consolidated guidelines on HIV testing services: 5Cs: Consent, confidentiality, counselling, correct results and connection.
https://ncbi.nlm.nih.gov/books/NBK316021/

Prevention Access Campaign. (n.d.). Risk of sexual transmission of HIV from a person living with HIV who has an undetectable viral load: U=U consensus statement.
https://preventionaccess.org/wp-content/uploads/2021/07/UU-Consensus-Statement.pdf

Ginting, A. Pemeriksaan viral load bagi ODHA. Kementerian Kesehatan RI (15 Agustus 2022).
https://keslan.kemkes.go.id/view_artikel/1306/pemeriksaan-viral-load-bagi-odha

ANTARA. Kemenkes pastikan pengobatan HIV/AIDS gratis di faskes pemerintah (2023).
https://jambi.antaranews.com/berita/563478/kemenkes-pastikan-pengobatan-hiv-aids-gratis-di-faskes-pemerintah`;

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
const BG: Grad[] = [B1, B2, B1, B2, B3, B4, B4, B1, B4, B2, B4, B1, B2];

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
  nrti: '#72E3D3', nnrti: '#72E3D3', pep: '#72E3D3', tld: '#72E3D3',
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



const KAMU = '#B9A2F5'; // tokoh "kamu" (peran sama sepanjang episode)
const PAS = '#7ED6A8'; // pasangan
const GRP = ['#F4D77E', '#7ED6A8', '#8FBDF7'];
const Virus: React.FC<{ x: number; y: number; r: number; dim?: number; t: number; seed?: number }> = ({ x, y, r, dim = 1, t, seed = 0 }) =>
  r < 2 || dim < 0.01 ? null : <FlatVirus cx={x} cy={y} r={r} dim={dim} rot={t * 5 + seed * 40} />;
const pr = (t: number, a: number, b: number, e: (x: number) => number = out3) => ez(t, a, b, e);

const SceneWrap: React.FC<{ i: number; t: number; children: React.ReactNode }> = ({ i, t, children }) => {
  const o = win(t, SCENE_T[i], SCENE_T[i + 1] + 0.25, 0.45);
  if (o < 0.005) return null;
  const k = Math.max(0, Math.min(1, (t - SCENE_T[i]) / (SCENE_T[i + 1] - SCENE_T[i])));
  const z = 1 + 0.04 * k;
  return <g opacity={o} transform={`translate(540 960) scale(${z}) translate(-540 -960)`}>{children}</g>;
};

// =============== tokoh: HANYA karakter modular resmi (src/shared/actor.tsx). Gerak = interpolasi sudut sendi antar pose per frame. ===============
type J3 = [number, number, number];
const cl = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const mj = (a: J3, b: J3, k: number): J3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const mixS = (a: SidePose, b: SidePose, k: number): SidePose => {
  const A = { ...NEUTRAL_SIDE, ...a }, B = { ...NEUTRAL_SIDE, ...b };
  return { lean: lerp(A.lean, B.lean, k), head: lerp(A.head, B.head, k), armN: mj(A.armN, B.armN, k), armF: mj(A.armF, B.armF, k), legN: mj(A.legN, B.legN, k), legF: mj(A.legF, B.legF, k) };
};
const mixF = (a: Pose, b: Pose, k: number): Pose => {
  const A = { ...NEUTRAL, ...a }, B = { ...NEUTRAL, ...b };
  return { lean: lerp(A.lean, B.lean, k), head: lerp(A.head, B.head, k), armL: mj(A.armL, B.armL, k), armR: mj(A.armR, B.armR, k), legL: mj(A.legL, B.legL, k), legR: mj(A.legR, B.legR, k) };
};
// siklus jalan: dua ujung langkah (N dan F bertukar), diinterpolasi dengan sinus
const JALAN_B: SidePose = { legN: POSES_SIDE.jalan.legF, legF: POSES_SIDE.jalan.legN, armN: POSES_SIDE.jalan.armF, armF: POSES_SIDE.jalan.armN, lean: 4 };
const jalan = (ph: number) => mixS(POSES_SIDE.jalan, JALAN_B, (Math.sin(ph) + 1) / 2);

const cyOf = (gy: number, s: number, seated = false) => gy - (seated ? 218 : 354) * s;
type SideProps = { x: number; gy: number; s: number; role: ActorRole; pose?: SidePose; face?: 1 | -1; seated?: boolean; chair?: boolean; op?: number };
// orang tampak samping; face = -1 mencerminkan (menghadap kiri). Kursi dan orang duduk berbagi titik pusat panggul.
const Hum: React.FC<SideProps & { hair?: ActorHair }> = ({ x, gy, s, role, pose, face = 1, seated = false, chair = false, op = 1, hair }) => {
  if (op < 0.005 || s < 0.01) return null;
  const cy = cyOf(gy, s, seated);
  return (
    <g transform={face === -1 ? `translate(${2 * x} 0) scale(-1 1)` : undefined}>
      {chair && <Chair cx={x} cy={cy} s={s} op={op} />}
      <ActorSide cx={x} cy={cy} s={s} role={role} pose={pose} op={op} hair={hair} />
    </g>
  );
};
const Fr: React.FC<{ x: number; gy: number; s: number; role: ActorRole; pose?: Pose; op?: number; hair?: ActorHair }> = ({ x, gy, s, role, pose, op = 1, hair }) =>
  op < 0.005 || s < 0.01 ? null : <Actor cx={x} cy={cyOf(gy, s)} s={s} role={role} pose={pose} op={op} hair={hair} />;

// posisi dunia dari titik lokal tampak samping (memperhitungkan lean dan cermin)
const sideW = (x: number, cy: number, s: number, face: number, lean: number, lx: number, ly: number) => {
  const r = (cl(lean, -20, 40) * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r);
  const dx = lx, dy = ly + 50;
  return { x: x + face * s * (dx * c - dy * sn), y: cy + s * (dx * sn + dy * c - 50) };
};
const dirA = (deg: number) => [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
// pusat telapak tangan (sendi sudah dibatasi seperti di actor.tsx)
const handSide = (x: number, gy: number, s: number, pose: SidePose, face: 1 | -1, seated = false, which: 'armN' | 'armF' = 'armN') => {
  const P = { ...NEUTRAL_SIDE, ...pose };
  const a = P[which];
  const a0 = cl(a[0], -60, 165), a1 = cl(a[1], 0, 135);
  const u = dirA(a0), f = dirA(a0 + a1);
  return sideW(x, cyOf(gy, s, seated), s, face, P.lean, 4 + 108 * u[0] + 120 * f[0], -196 + 108 * u[1] + 120 * f[1]);
};
// IK dua ruas: sudut [bahu, siku, 0] supaya telapak tangan mencapai target (batas sendi diterapkan sesudahnya oleh actor.tsx)
const ikSide = (x: number, gy: number, s: number, pose: SidePose, face: 1 | -1, seated: boolean, target: { x: number; y: number }): J3 => {
  const cy = cyOf(gy, s, seated);
  const lean = cl(({ ...NEUTRAL_SIDE, ...pose }).lean, -20, 40);
  const r = (-lean * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r);
  const lx0 = ((target.x - x) * face) / s, ly0 = (target.y - cy) / s + 50;
  const lx = lx0 * c - ly0 * sn, ly = lx0 * sn + ly0 * c - 50;
  const vx = lx - 4, vy = ly + 196;
  const L1 = 108, L2 = 120;
  const d = cl(Math.hypot(vx, vy), Math.abs(L1 - L2) + 2, L1 + L2 - 0.5);
  const phi = (Math.atan2(vx, vy) * 180) / Math.PI;
  const al = (Math.acos(cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)) * 180) / Math.PI;
  const ga = (Math.acos(cl((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)) * 180) / Math.PI;
  return [phi - al, 180 - ga, 0];
};
const GY = 1250; // garis tanah di dalam grup adegan (digeser +190 => garis tanah layar GROUND)
const GROUND = 1440; // garis tanah semua adegan; lantai = area gelap dari sini ke tepi bawah layar
const Floor: React.FC<{ op?: number }> = ({ op = 1 }) => <rect x={-300} y={GROUND} width={1700} height={900} fill="#030E26" opacity={0.34 * op} />;
// adegan di lantai: lantai gelap digambar dulu, isi adegan memakai koordinat GY=1250 lalu digeser ke GROUND
const Stage: React.FC<{ op?: number; children: React.ReactNode }> = ({ op = 1, children }) => (
  <>
    <Floor op={op} />
    <g transform={`translate(0 ${GROUND - GY})`}>{children}</g>
  </>
);
// orang di kejauhan / kerumunan: setengah badan di dalam gelembung bulat
let halfId = 0;
const Half: React.FC<{ x: number; y: number; r?: number; role: ActorRole; hair?: ActorHair; pose?: Pose; op?: number }> = ({ x, y, r = 100, role, hair, pose, op = 1 }) => {
  const id = React.useMemo(() => `half${halfId++}`, []);
  if (op < 0.005) return null;
  const s = r / 235;
  return (
    <g opacity={op}>
      <circle cx={x} cy={y} r={r} fill="#EAF2FB" opacity={0.16} />
      <clipPath id={id}><circle cx={x} cy={y} r={r - 2} /></clipPath>
      <g clipPath={`url(#${id})`}><Actor cx={x} cy={y + r * 0.88} s={s} role={role} hair={hair} pose={pose} /></g>
    </g>
  );
};
const kfPath = (ph: number, k: [number, { x: number; y: number }][]) => {
  if (ph <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (ph <= k[i][0]) {
      const [a, pa] = k[i - 1], [b, pb] = k[i];
      const u = b === a ? 1 : sine((ph - a) / (b - a));
      return { x: lerp(pa.x, pb.x, u), y: lerp(pa.y, pb.y, u) };
    }
  }
  return k[k.length - 1][1];
};
const seg = (ph: number, a: number, b: number) => sine(cl((ph - a) / (b - a), 0, 1));
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
// kalender sobek: n halaman terkelupas berturut-turut mulai dari bulan m0
const TearCal: React.FC<{ t: number; a: number; gap: number; n: number; m0?: number; cx: number; cy: number; s: number; op?: number }> = ({ t, a, gap, n, m0 = 0, cx, cy, s, op = 1 }) => {
  const ks = Array.from({ length: n }, (_, i) => cl((t - (a + i * gap)) / 0.5, 0, 1));
  const done = ks.filter((k) => k >= 1).length;
  const cur = Math.min(done, n);
  return <L.TearCalendar cx={cx} cy={cy} s={s} op={op} month={MONTHS[(m0 + cur) % 12]} next={MONTHS[(m0 + cur + 1) % 12]} tear={cur < n ? ks[cur] : 0} />;
};
// ======== adegan dengan karakter modular (src/shared/actor.tsx). Skala mikro (virus, darah, grafik) tetap library. ========
const S = 0.9; // skala standar tokoh
const bump = (t: number, a: number, d = 0.7) => Math.sin(Math.PI * cl((t - a) / d, 0, 1));
const REACH: SidePose = { armN: [85, 15, 0] };
const READ: SidePose = { armN: [60, 112, 0], head: 22, lean: 8 };

// ---- Adegan 1 (kalimat 1-3): dokter menyerahkan hasil tes ke "kamu" (positif HIV); kamu menunduk membaca, pertanyaan muncul; dokter menunjuk ke klinik, kamu perlahan tegak
const Scene1: React.FC<{ t: number }> = ({ t }) => {
  const s2 = T(2), s3 = T(3);
  const pop = pr(t, 0.1, 0.7, back);
  const kx = 300, dx = 720;
  const dP = mixS(mixS(mixS({}, REACH, pr(t, 0.3, 1.0, sine)), {}, pr(t, s2 + 0.5, s2 + 1.1, sine)), POSES_SIDE.menunjukAtas, pr(t, s3 + 0.2, s3 + 0.9, sine));
  const kP = mixS(mixS(mixS({}, REACH, pr(t, s2, s2 + 0.5, sine)), READ, pr(t, s2 + 0.5, s2 + 1.2, sine)), { armN: [22, 40, 0], head: 4 }, pr(t, s3 + 0.5, s3 + 1.5, sine));
  const taken = t >= s2 + 0.5;
  const hd = handSide(dx, GY, S, dP, -1);
  const hk = handSide(kx, GY, S, kP, 1);
  const h = taken ? hk : hd;
  const bub = pr(t, 1.1, 1.6, back) * (1 - pr(t, s2 + 0.1, s2 + 0.4));
  const q = [0, 1, 2].map((i) => pr(t, s2 + 0.9 + i * 0.25, s2 + 1.35 + i * 0.25, back) * (1 - pr(t, s3 + 0.1, s3 + 0.5)));
  const cl1 = pr(t, s3 + 0.6, s3 + 1.3, back);
  return (
    <Stage op={pop}>
      <Hum x={kx} gy={GY} s={S} role="blue" pose={kP} op={pop} />
      <Hum x={dx} gy={GY} s={S} role="purple" pose={dP} face={-1} op={pop} />
      <L.Document cx={h.x + (taken ? 8 : -8)} cy={h.y} s={0.55 * pop} op={pop} rot={taken ? 8 : -6} />
      <L.SpeechBubble cx={dx - 20} cy={470} s={0.95 * bub} op={bub} text="positif HIV" w={400} tail="r" />
      {[[170, 500, 'l'], [340, 410, 'r'], [490, 510, 'r']].map(([x, y, tl], i) => (
        <L.SpeechBubble key={i} cx={x as number} cy={y as number} s={0.8 * q[i]} op={q[i]} text="?" w={140} tail={tl as 'l' | 'r'} />
      ))}
      <L.Hospital cx={880} cy={420} s={0.66 * cl1} op={cl1} />
    </Stage>
  );
};

// ---- Adegan 2 (kalimat 4): kamu berdiri di meja dengan botol obat ARV, memasukkan obat ke mulut, minum dari gelas (sekali); kalender di atas meja tetap terisi tiap hari
const Scene2: React.FC<{ t: number }> = ({ t }) => {
  const a = T(4), b = T(5);
  const enter = pr(t, a - 0.2, a + 0.5, back);
  const ph = cl((t - (a + 0.5)) / (b - a - 0.9), 0, 1);
  const X = 430;
  const cy = cyOf(GROUND, S);
  const table = 1090;
  const bot = { x: 560, y: table - 62 };
  const g0 = { x: 660, y: table - 48 };
  const Bt = { x: bot.x - 10, y: bot.y - 14 };
  const Gt = { x: g0.x - 6, y: g0.y - 4 };
  const mouth = sideW(X, cy, S, 1, 4, 80, -282);
  const R = { x: X + 60, y: cy + 10 };
  const lips = sideW(X, cy, S, 1, 4, 72, -276);
  const th = (-32 * Math.PI) / 180;
  const gMouth = { x: lips.x - 48 * Math.sin(th), y: lips.y + 48 * Math.cos(th) };
  const hDrink = { x: gMouth.x - 6, y: gMouth.y - 4 };
  const hand = kfPath(ph, [[0, R], [0.16, Bt], [0.28, Bt], [0.48, mouth], [0.56, mouth], [0.68, Gt], [0.74, Gt], [0.86, hDrink], [0.91, hDrink], [0.97, Gt], [1, R]]);
  const headBack = seg(ph, 0.8, 0.86) - seg(ph, 0.91, 0.96);
  const base: SidePose = { lean: 4, head: -14 * headBack };
  const pose: SidePose = { ...base, armN: ikSide(X, GROUND, S, base, 1, false, hand) };
  const holdGlass = ph > 0.74 && ph < 0.97;
  const glassPos = holdGlass ? { x: hand.x + 6, y: hand.y + 4 } : g0;
  const tilt = -32 * (seg(ph, 0.82, 0.87) - seg(ph, 0.91, 0.95));
  const water = ph < 0.86 ? 0.85 : 0.5;
  const pillVis = ph > 0.26 && ph < 0.54;
  const marks = Array.from({ length: Math.floor(pr(t, a + 0.4, b - 0.4, sine) * 6) }, (_, i) => i);
  return (
    <>
      <Floor op={enter} />
      <L.Calendar cx={820} cy={640} s={1.15 * enter} op={enter} marks={marks} markColor="#72E3D3" />
      <g>
      <g opacity={enter}>
        <rect x={500} y={table} width={600} height={24} rx={12} fill="#D6E6F5" />
        <rect x={526} y={table + 24} width={20} height={GROUND - table - 24} rx={9} fill={LIB_COL.track} />
        <rect x={1054} y={table + 24} width={20} height={GROUND - table - 24} rx={9} fill={LIB_COL.track} />
      </g>
      <L.PillBottle cx={bot.x} cy={bot.y} s={0.7 * enter} op={enter} />
      {!holdGlass && <L.Glass cx={glassPos.x} cy={glassPos.y} s={0.8 * enter} rot={tilt} fill={water} op={enter} />}
      <Hum x={X} gy={GROUND} s={S * enter} role="blue" pose={pose} op={enter} />
      {holdGlass && <L.Glass cx={glassPos.x} cy={glassPos.y} s={0.8 * enter} rot={tilt} fill={water} op={enter} />}
      {pillVis && <L.Tablet cx={hand.x + 16} cy={hand.y - 8} s={0.2} rot={-30} op={enter} />}
      </g>
    </>
  );
};

// ---- Adegan 3 (kalimat 5): jumlah virus dipantau berkala, dihitung per bulan: tabung darah diperiksa kaca pembesar (botol ARV di sampingnya), kalender sobek satu bulan tiap pemeriksaan
const Scene3: React.FC<{ t: number }> = ({ t }) => {
  const s5 = T(5);
  const pop = pr(t, s5 - 0.3, s5 + 0.4, back);
  const mg = pr(t, s5 + 0.2, s5 + 0.8, back);
  const starts = [0, 1, 2].map((i) => s5 + 0.9 + i * 0.75);
  const checks = starts.map((a) => pr(t, a + 0.35, a + 0.75, back));
  const dP = mixS({}, { armN: [78, 20, 0], head: 6 }, pr(t, s5 + 0.2, s5 + 0.8, sine));
  const bob = Math.sin(Math.max(0, t - s5 - 0.8) * 5.5) * 12;
  const mx = 480;
  return (
    <Stage op={pop}>
      <Hum x={170} gy={GY} s={S} role="purple" pose={dP} op={pop} />
      <L.BloodTube cx={mx} cy={1000} s={1.5 * pop} op={pop} level={0.7} />
      <L.PillBottle cx={640} cy={1110} s={1.15 * pop} op={pop} />
      <g opacity={mg}>
        <L.Magnifier cx={mx + 40} cy={880 + bob} s={1.25 * mg} />
        <defs><clipPath id="lensA"><circle cx={mx + 40} cy={880 + bob} r={92 * 1.25 * mg} /></clipPath></defs>
        <g clipPath="url(#lensA)"><Virus x={mx + 40} y={880 + bob} r={32 * mg} t={t} /></g>
      </g>
      <TearCal t={t} a={starts[0] + 0.3} gap={0.75} n={3} cx={850} cy={760} s={1.5 * pop} op={pop} />
      {checks.map((k, i) => (
        <L.CheckBadge key={i} cx={750 + i * 100} cy={1010} s={0.36 * k} op={k} />
      ))}
    </Stage>
  );
};

// ---- Adegan 4 (kalimat 6): virus bereplikasi (satu membelah jadi banyak totol), begitu botol ARV tiba replikasi berhenti (pause) tapi virus tidak hilang; "menghapus" disilang
const Scene4: React.FC<{ t: number }> = ({ t }) => {
  const s6 = T(6), c1 = CL(6, 1);
  const tp = s6 + 2.0; // ARV tiba, replikasi di-pause
  const N = 26;
  const pos = (i: number) => {
    const ang = i * 2.399963, rr = Math.sqrt((i + 0.5) / N);
    return { x: 520 + rr * 330 * Math.cos(ang), y: 960 + rr * 250 * Math.sin(ang) };
  };
  const ts = (i: number) => s6 + 0.1 + 0.42 * Math.log2(i + 1);
  const drop = pr(t, tp - 0.7, tp, in3);
  const pauseK = pr(t, tp + 0.1, tp + 0.6, back);
  const dimK = 1 - 0.28 * pr(t, tp, tp + 0.8);
  const ghost = pr(t, c1 - 0.1, c1 + 0.5, back);
  const cross = pr(t, c1 + 0.3, c1 + 0.9, back);
  const frozen = Math.min(t, tp);
  return (
    <>
      {Array.from({ length: N }, (_, i) => {
        if (ts(i) > tp) return null;
        const own = pos(i);
        const par = pos(i === 0 ? 0 : Math.floor((i - 1) / 2));
        const k = pr(t, ts(i), ts(i) + 0.45, back);
        const e = pr(t, ts(i), ts(i) + 0.45, sine);
        return <Virus key={i} x={lerp(par.x, own.x, e)} y={lerp(par.y, own.y, e)} r={34 * Math.min(1, k)} dim={dimK} t={frozen} seed={i} />;
      })}
      <L.PillBottle cx={540} cy={lerp(380, 600, drop)} s={1.3} op={pr(t, tp - 0.9, tp - 0.6)} />
      <g opacity={pauseK} transform={`translate(880 640) scale(${pauseK})`}>
        <circle r={58} fill="#72E3D3" />
        <rect x={-22} y={-26} width={16} height={52} rx={6} fill="#173A5E" />
        <rect x={6} y={-26} width={16} height={52} rx={6} fill="#173A5E" />
      </g>
      <circle cx={880} cy={1230} r={64} fill="none" stroke="#EAF2FB" strokeWidth={10} strokeDasharray="14 18" strokeLinecap="round" opacity={0.8 * ghost} />
      <L.CrossBadge cx={880} cy={1230} s={0.8 * cross} op={cross} />
    </>
  );
};

// ---- Adegan 5 (kalimat 7): satu sampai enam bulan: kalender sobek bulan demi bulan (JAN sampai JUN), lalu grafik virus turun sampai di bawah batas deteksi (tetap di atas sumbu)
const Scene5: React.FC<{ t: number }> = ({ t }) => {
  const s7 = T(7), c1 = CL(7, 1);
  const cal = pr(t, s7 - 0.2, s7 + 0.5, back) * (1 - pr(t, c1 - 0.3, c1 + 0.3));
  const ch = pr(t, c1 - 0.1, c1 + 0.6, back);
  const prog = pr(t, c1 + 0.3, c1 + 2.0, sine);
  return (
    <>
      <TearCal t={t} a={s7 + 0.5} gap={0.36} n={5} cx={540} cy={900} s={2.1 * cal} op={cal} />
      <L.LineChart cx={540} cy={920} s={ch} op={ch} w={860} h={460} color="#F4D77E" threshold={0.2} points={[0.92, 0.78, 0.6, 0.42, 0.26, 0.14, 0.1, 0.09, 0.09]} progress={prog} smooth />
    </>
  );
};

// ---- Adegan 6 (kalimat 8): enam bulan ARV rutin (botol) + tidak terdeteksi (tabung darah penuh, virus sangat kecil); virus tidak menyeberang ke pasangan; syaratnya ARV tetap diminum
const Scene6: React.FC<{ t: number }> = ({ t }) => {
  const s8 = T(8), c1 = CL(8, 1), c2 = CL(8, 2);
  const bl = pr(t, s8, s8 + 0.6, back) * (1 - pr(t, c1 - 0.3, c1 + 0.2));
  const hop = 1 + 0.08 * bump(t, s8 + 1.0, 0.5) + 0.08 * bump(t, s8 + 2.2, 0.5) + 0.08 * bump(t, s8 + 3.4, 0.5);
  const tube = pr(t, s8 + 1.2, s8 + 1.8, back) * (1 - pr(t, c1 - 0.3, c1 + 0.2));
  const ok = pr(t, c1 - 1.0, c1 - 0.5, back) * (1 - pr(t, c1 - 0.3, c1 + 0.2));
  const pA = pr(t, c1, c1 + 0.6, back);
  const pB = pr(t, c1 + 0.2, c1 + 0.8, back);
  const arrow = pr(t, c1 + 0.7, c1 + 1.5, sine);
  const cross = pr(t, c1 + 1.5, c1 + 2.0, back);
  const bl2 = pr(t, c2 - 0.1, c2 + 0.5, back);
  const hold = pr(t, c2 + 0.2, c2 + 0.8);
  const ss = 0.78;
  const tS = s8 + 2.6, tE = c1 - 1.0;
  const ly = lerp(790, 1050, cl((t - tS) / (tE - tS), 0, 1));
  const mgS = pr(t, s8 + 2.1, s8 + 2.7, back) * (1 - pr(t, c1 - 0.3, c1 + 0.2));
  const VY = [{ x: 760, y: 880 }, { x: 744, y: 965 }, { x: 778, y: 1040 }];
  return (
    <Stage op={Math.max(pA, 0)}>
      <L.PillBottle cx={300} cy={940} s={1.9 * bl * hop} op={bl} />
      <L.BloodTube cx={760} cy={920} s={1.4 * tube} op={tube} level={0.78} />
      {VY.map((v, i) => <Virus key={i} x={v.x} y={v.y} r={12 * tube * (1 - seg(ly, v.y - 75, v.y - 25))} dim={0.9} t={t} seed={i} />)}
      <g opacity={mgS}>
        <L.Magnifier cx={760} cy={ly} s={1.1 * mgS} />
        <defs><clipPath id="lensB"><circle cx={760} cy={ly} r={92 * 1.1} /></clipPath></defs>
        <g clipPath="url(#lensB)">
          <rect x={660} y={ly - 110} width={200} height={220} fill={LIB_COL.blood} opacity={0.9} />
          {VY.map((v, i) => <Virus key={i} x={760 + (v.x - 760) * 1.8} y={ly + (v.y - ly) * 1.8} r={21 * (1 - seg(ly, v.y - 75, v.y - 25))} dim={0.9} t={t} seed={i} />)}
        </g>
      </g>
      <L.CheckBadge cx={760} cy={1190} s={0.7 * ok} op={ok} />
      <Fr x={240} gy={GY} s={ss * pA} role="blue" op={pA} />
      <Virus x={240} y={GY - 494 * ss} r={28 * pA} t={t} />
      <Fr x={840} gy={GY} s={ss * pB} role="pink" op={pB} pose={mixF({}, { head: 8 }, hold)} />
      <line x1={410} y1={860} x2={lerp(410, 670, arrow)} y2={860} stroke="#EAF2FB" strokeWidth={14} strokeLinecap="round" strokeDasharray="6 22" opacity={0.85 * arrow * (1 - 0.5 * hold)} />
      <L.CrossBadge cx={540} cy={860} s={0.9 * cross} op={cross} />
      <L.PillBottle cx={540} cy={1130} s={0.9 * bl2} op={bl2} />
    </Stage>
  );
};

// ---- Adegan 7 (kalimat 9): U = U dengan penjelasan istilah (Inggris dan Indonesia)
const Scene7: React.FC<{ t: number }> = ({ t }) => {
  const s9 = T(9);
  const k = pr(t, s9 + 0.1, s9 + 0.8, back);
  const k2 = pr(t, s9 + 0.9, s9 + 1.5, out3);
  const k3 = pr(t, s9 + 1.4, s9 + 2.0, out3);
  return (
    <>
      <text x={540} y={880} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={200} fill="#72E3D3" opacity={k} transform={`translate(0 ${(1 - k) * 24})`}>
        U = U
      </text>
      <text x={540} y={1010} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={50} fill="#EAF2FB" opacity={k2} transform={`translate(0 ${(1 - k2) * 16})`}>
        Undetectable = Untransmittable
      </text>
      <text x={540} y={1090} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={46} fill="#8FBDF7" opacity={k3} transform={`translate(0 ${(1 - k3) * 16})`}>
        Tidak Terdeteksi = Tidak Menularkan
      </text>
    </>
  );
};

// ---- Adegan 8 (kalimat 10): fasilitas pemerintah (klinik); ARV gratis: botol ARV berpindah dari klinik ke tangan kamu, koin disilang
const Scene8: React.FC<{ t: number }> = ({ t }) => {
  const s10 = T(10), c1 = CL(10, 1);
  const cl = pr(t, s10, s10 + 0.7, back);
  const me = pr(t, s10 + 0.3, s10 + 0.9, back);
  const kx = 850;
  const kP = mixS({}, { armN: [80, 20, 0], head: 4 }, pr(t, c1, c1 + 0.5, sine));
  const hand = handSide(kx, GY, S, kP, -1);
  const fl = pr(t, c1 + 0.3, c1 + 1.5, sine);
  const coin = pr(t, c1 + 0.2, c1 + 0.8, back);
  const cross = pr(t, c1 + 1.0, c1 + 1.6, back);
  return (
    <Stage op={me}>
      <L.Hospital cx={250} cy={1096} s={1.0 * cl} op={cl} />
      <Hum x={kx} gy={GY} s={S} role="blue" pose={kP} face={-1} op={me} />
      {fl > 0.01 && <L.PillBottle cx={lerp(430, hand.x - 20, fl)} cy={lerp(1130, hand.y - 10, fl) - 80 * Math.sin(fl * Math.PI)} s={0.5} />}
      <L.Coin cx={540} cy={640} s={0.85 * coin} op={coin} />
      <L.CrossBadge cx={540} cy={640} s={0.75 * cross} op={cross} />
    </Stage>
  );
};

// ---- Adegan 9 (kalimat 11): status dirahasiakan: kertas hasil tes digembok, pengamat (setengah badan di gelembung) tidak boleh melihat; lalu prinsip layanan tes (alat tes + centang)
const Scene9: React.FC<{ t: number }> = ({ t }) => {
  const s11 = T(11), c1 = CL(11, 1);
  const me = pr(t, s11 - 0.2, s11 + 0.4, back);
  const doc = pr(t, s11 + 0.1, s11 + 0.7, back);
  const drop = pr(t, s11 + 0.7, s11 + 1.3, in3);
  const o1 = pr(t, s11 + 0.4, s11 + 0.8, back) * (1 - pr(t, c1 - 0.1, c1 + 0.2));
  const o2 = pr(t, s11 + 0.55, s11 + 0.95, back) * (1 - pr(t, c1 + 0.05, c1 + 0.35));
  const cross = pr(t, s11 + 1.3, s11 + 1.8, back) * (1 - pr(t, c1 - 0.2, c1 + 0.3));
  const kit = pr(t, c1, c1 + 0.7, back);
  const ok = pr(t, c1 + 0.9, c1 + 1.5, back);
  return (
    <Stage op={me}>
      <Fr x={220} gy={GY} s={0.8 * me} role="blue" op={me} pose={POSES_FRONT.tanganDiDada} />
      <L.Document cx={520} cy={930} s={1.8 * doc} op={doc} rot={-4} />
      <L.Lock cx={590} cy={lerp(600, 1000, drop)} s={1.5} op={pr(t, s11 + 0.6, s11 + 0.9)} open={drop < 0.95} />
      <Half x={800} y={640} r={95} role="teal" pose={{ head: 14 }} op={o1} />
      <Half x={960} y={700} r={95} role="teal" hair="bob" pose={{ head: -14 }} op={o2} />
      <L.CrossBadge cx={880} cy={800} s={0.6 * cross} op={cross} />
      <L.TestKit cx={880} cy={950} s={1.0 * kit} op={kit} lines={1} />
      <L.CheckBadge cx={880} cy={690} s={0.55 * ok} op={ok} />
    </Stage>
  );
};

// ---- Adegan 10 (kalimat 12): stigma dan diskriminasi dihapus: orang-orang (setengah badan di gelembung) menuding kamu, tudingan disilang, gelembung hilang satu per satu, kamu menegakkan kepala, hati muncul
const Scene10: React.FC<{ t: number }> = ({ t }) => {
  const s12 = T(12), c1 = s12 + 1.7;
  const me = pr(t, s12 - 0.2, s12 + 0.4, back);
  const point = [0, 1, 2].map((i) => pr(t, s12 + 0.3 + i * 0.25, s12 + 0.75 + i * 0.25, back) * (1 - pr(t, c1 + 0.3 + i * 0.4, c1 + 0.7 + i * 0.4)));
  const cross = pr(t, c1 - 0.2, c1 + 0.4, back) * (1 - pr(t, c1 + 1.2, c1 + 1.6));
  const kP = mixF({ head: 14, lean: 6 }, {}, pr(t, c1 + 1.5, c1 + 2.5, sine));
  const heart = pr(t, c1 + 2.2, c1 + 2.8, back);
  const pt: Pose = { armR: [80, -4, 0], head: -6 };
  return (
    <Stage op={me}>
      <Fr x={780} gy={GY} s={0.9 * me} role="blue" op={me} pose={kP} />
      <Half x={150} y={680} r={105} role="teal" pose={pt} op={point[0]} />
      <Half x={330} y={560} r={105} role="yellow" hair="bun" pose={pt} op={point[1]} />
      <Half x={510} y={690} r={105} role="teal" hair="bob" pose={pt} op={point[2]} />
      <L.CrossBadge cx={520} cy={900} s={0.7 * cross} op={cross} />
      <L.Heart cx={780} cy={470} s={0.8 * heart} op={heart} color="#7ED6A8" />
    </Stage>
  );
};

// ---- Adegan 11 (kalimat 13): minum ARV rutin (kalender terisi hari demi hari, botol ARV) -> hidup normal: kamu makan bersama pasangan dan keluarga di meja makan
const Scene11: React.FC<{ t: number }> = ({ t }) => {
  const s13 = T(13), c1 = CL(13, 1);
  const pop = pr(t, s13 - 0.2, s13 + 0.4, back);
  const out = 1 - pr(t, c1 - 0.2, c1 + 0.3);
  const n = Math.floor(pr(t, s13 + 0.5, c1 - 0.3, sine) * 10.5);
  const marks = Array.from({ length: n }, (_, i) => i);
  const hop = 1 + 0.1 * bump(t, s13 + 0.5 + (n > 0 ? 0 : 0), 0.4);
  const tbl = pr(t, c1, c1 + 0.7, back);
  const sway = (ph: number) => 8 * Math.sin(Math.max(0, t - c1 - 0.8) * 5 + ph);
  const hrt = pr(t, c1 + 1.5, c1 + 2.1, back);
  const ss = 0.82, cyP = 1135, gyP = cyP + 354 * ss;
  return (
    <Stage op={pop}>
      <g opacity={out}>
        <L.Calendar cx={680} cy={800} s={1.6 * pop} op={pop} marks={marks} markColor="#72E3D3" />
        <L.PillBottle cx={290} cy={1010} s={1.7 * pop * hop} op={pop} />
      </g>
      <defs><clipPath id="tbl11"><rect x={0} y={0} width={1080} height={1095} /></clipPath></defs>
      <g clipPath="url(#tbl11)" opacity={tbl}>
        <Fr x={330} gy={gyP} s={ss * tbl} role="pink" pose={{ head: sway(0) }} />
        <Fr x={540} gy={gyP} s={ss * tbl} role="blue" pose={{ head: sway(2) }} />
        <Fr x={750} gy={gyP} s={ss * tbl} role="yellow" hair="bun" pose={{ head: sway(4) }} />
      </g>
      <L.DiningTable cx={540} cy={1095} s={1.5 * tbl} op={tbl} w={680} />
      <L.Heart cx={540} cy={560} s={0.8 * hrt} op={hrt} color="#7ED6A8" />
    </Stage>
  );
};

// ---- Adegan 12 (kalimat 14): hasil positif bukan akhir: kamu perlahan menegakkan badan, kalender terus berganti bulan (hidup berlanjut)
const Scene12: React.FC<{ t: number }> = ({ t }) => {
  const s14 = T(14);
  const pop = pr(t, s14 - 0.2, s14 + 0.5, back);
  const k = pr(t, s14 + 0.4, s14 + 1.8, sine);
  const pose = mixS(POSES_SIDE.membungkuk, { lean: 0, head: -8, armN: [14, 10, 0], armF: [10, 8, 0] }, k);
  return (
    <Stage op={pop}>
      <Hum x={330} gy={GY} s={S} role="blue" pose={pose} op={pop} />
      <TearCal t={t} a={s14 + 0.7} gap={0.6} n={4} m0={6} cx={800} cy={740} s={1.8 * pop} op={pop} />
    </Stage>
  );
};

// ---- Adegan 13 (kalimat 15): awal perawatan (dokter + klinik + botol ARV), lalu tidak sendirian: keluarga dan teman melangkah ke samping, tangan di bahu
const Scene13: React.FC<{ t: number }> = ({ t }) => {
  const s15 = T(15), c1 = CL(15, 1);
  const me = pr(t, s15 - 0.2, s15 + 0.4, back);
  const cl = pr(t, s15, s15 + 0.7, back) * (1 - pr(t, c1 + 0.3, c1 + 0.8));
  const tb = pr(t, s15 + 0.6, s15 + 1.4, sine) * (1 - pr(t, c1 - 0.2, c1 + 0.2));
  const gr = pr(t, c1 - 0.1, c1 + 0.5, back);
  const near = pr(t, c1 + 0.3, c1 + 1.5, sine);
  const bob = near > 0.01 && near < 0.99 ? Math.abs(Math.sin(near * 16)) * 10 : 0;
  const touch = pr(t, c1 + 1.4, c1 + 2.0, sine);
  const aP = mixF({}, { armR: [75, -10, 0] }, touch);
  const bP = mixF({}, { armL: [75, -10, 0] }, touch);
  const kP = mixF({}, { head: 6 }, bump(t, c1 + 1.5, 1.0));
  const heart = pr(t, c1 + 1.8, c1 + 2.4, back);
  return (
    <Stage op={me}>
      <Fr x={540} gy={GY} s={0.9 * me} role="blue" op={me} pose={kP} />
      <L.Hospital cx={200} cy={720} s={0.72 * cl} op={cl} />
      <Fr x={870} gy={GY} s={0.85 * cl} role="purple" op={cl} />
      <L.PillBottle cx={lerp(360, 640, tb)} cy={lerp(820, 900, tb)} s={0.7} op={pr(t, s15 + 0.6, s15 + 0.9) * (1 - pr(t, c1 - 0.2, c1 + 0.2))} />
      <Fr x={lerp(-80, 214, near)} gy={GY - bob} s={0.9 * gr} role="yellow" hair="bun" op={gr} pose={aP} />
      <Fr x={lerp(1160, 866, near)} gy={GY - bob} s={0.9 * gr} role="teal" op={gr} pose={bP} />
      <L.Heart cx={540} cy={470} s={0.8 * heart} op={heart} color="#7ED6A8" />
    </Stage>
  );
};

const PILLS: { a: number; b: number; text: string; k: KK; x: number; y: number; size?: number }[] = [
  { a: CL(7, 1) + 1.4, b: T(8) - 0.2, text: 'tidak terdeteksi', k: 'neutral', x: 540, y: 1320, size: 44 },
  { a: CL(8, 1) + 0.5, b: CL(8, 2) + 1.7, text: 'tidak menularkan', k: 'arv', x: 540, y: 780, size: 46 },
  { a: CL(10, 1) + 1.0, b: T(11) - 0.2, text: 'ARV gratis', k: 'arv', x: 540, y: 1300, size: 46 },
];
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
export const S2E2Full: React.FC = () => {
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
          <LegendBox t={t} a={T(5) + 0.3} b={T(6) - 0.2} items={[['#FF9C85', 'Virus HIV']]} />
          <LegendBox t={t} a={T(6) + 0.2} b={T(7) - 0.2} items={[['#FF9C85', 'Virus HIV'], ['#FFA27B', 'Obat ARV']]} />
          <LegendBox t={t} a={CL(7, 1) + 0.3} b={T(8) - 0.2} items={[['#F4D77E', 'Jumlah virus'], ['#FF6B4D', 'Batas deteksi']]} />
          <LegendBox t={t} a={CL(8, 1) + 0.3} b={CL(8, 2) - 0.2} items={[['#FF9C85', 'Virus HIV']]} />
        </AbsoluteFill>
      )}
      {subOn && cue && (
        <div style={{ position: 'absolute', left: 70, width: 940, top: 1462, height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: FONT, fontWeight: 600, fontSize: 42, lineHeight: 1.2, color: '#FFFFFF', textShadow: '0 3px 16px #000000AA', opacity: ck, transform: `translateY(${(1 - ck) * 10}px)` }}>
          <div><Sub text={cue.text} /></div>
        </div>
      )}
      <Closing t={t} />
      <Audio src={staticFile("vo/S2E2.mp3")} />
    </AbsoluteFill>
  );
};

