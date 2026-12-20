import React from 'react';
import { AbsoluteFill, Img, continueRender, delayRender, staticFile } from 'remotion';
import { FONT } from '../Board';
import { FlatCell, FlatVirus, Figure, SHAPE_COL } from '../shared/shapes';
import { Glass, VDot, WATER_CLEAR } from '../ep5/shapes5';
import { Actor, ActorSide, Baby, Chair, POSES_FRONT, POSES_SIDE } from '../shared/actor';
import { BodyLens, Calendar, Capsule, Clock, CrossBadge, Group, LineChart, Person, TestKit, Document, Clinic, Tablet, PersonPose, Heart, MosquitoFeed, Seed, Home, PointHand, BloodTube, Magnifier, Toilet, CheckBadge } from '../shared/library';

// Thumbnail 9:16 (1080x1920) untuk "Apa bedanya HIV dan AIDS?". Tokoh dari src/shared/shapes.tsx, logo asli.
export const THUMB_W = 1080;
export const THUMB_H = 1920;

// Zona aman profil: grid IG/YT memotong 9:16 jadi 3:4 di tengah (1080x1440 => y 240..1680). Semua konten (logo, judul,
// ilustrasi, pill) diskalakan masuk ke y 300..1640 dengan margin >= 40 px dari tepi potong. Tata letak di bawah tetap
// ditulis dalam koordinat kanvas penuh 1080x1920 (susunan sama), lalu ThumbFrame mengecilkannya ke zona aman.
export const SAFE_S = 0.76;
export const SAFE_DX = (THUMB_W * (1 - SAFE_S)) / 2; // tetap di tengah horizontal
export const SAFE_DY = 300 - 90 * SAFE_S; // logo (y=90) jatuh di y=300; dasar ilustrasi (~1850) di ~1638

// Tema latar = gradien dari video (pilih yang sama dengan warna dominan videonya).
export const THEMES = {
  biru: ['#0A1F3D', '#123A60', '#17506F'] as [string, string, string], // biru laut (pembuka/sel)
  indigo: ['#13194A', '#25306E', '#35487F'] as [string, string, string], // indigo (grafik/tanpa pengobatan)
  teal: ['#082C3A', '#0E5A63', '#1C8A85'] as [string, string, string], // hijau teal (ARV/pemulihan)
  biruLembut: ['#14264A', '#2A4F7E', '#3F7C9A'] as [string, string, string], // biru lembut (penutup)
  ungu: ['#14183F', '#2A2A6B', '#3B4A8A'] as [string, string, string], // ungu-indigo (di dalam sel)
};

const useFonts = () => {
  const [handle] = React.useState(() => delayRender('fonts'));
  React.useEffect(() => {
    Promise.all(
      ([[400, 'plus-jakarta-sans-latin-400-normal.woff2'], [600, 'plus-jakarta-sans-latin-600-normal.woff2'], [800, 'plus-jakarta-sans-latin-800-normal.woff2']] as [number, string][]).map(async ([w, file]) => {
        const ff = new FontFace('Plus Jakarta Sans', `url(${staticFile('fonts/' + file)})`, { weight: String(w) });
        await ff.load();
        document.fonts.add(ff);
      }),
    )
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
  }, [handle]);
};

const CORAL = '#FFB7A5';
const RED = '#FF8A7A';
const TEAL = '#72E3D3';
const WHITE = '#FFFFFF';

const Bg: React.FC<{ g: [string, string, string]; glowY?: number }> = ({ g, glowY = 1200 }) => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg,${g[0]} 0%,${g[1]} 55%,${g[2]} 100%)` }}>
    <AbsoluteFill style={{ background: `radial-gradient(800px 800px at 540px ${glowY}px, rgba(120,190,255,0.22), transparent 70%)` }} />
  </AbsoluteFill>
);

// Logo Makna Positif asli (area isi 1067x601 dari 1254x1254), putih transparan.
const Logo: React.FC<{ x: number; y: number; w: number }> = ({ x, y, w }) => {
  const sc = w / 1067;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: 601 * sc, overflow: 'hidden' }}>
      <Img src={staticFile('logo-makna-positif.png')} style={{ position: 'absolute', width: 1254 * sc, height: 1254 * sc, left: -105 * sc, top: -328 * sc }} />
    </div>
  );
};

const Pill: React.FC<{ cx: number; cy: number; text: string; bg: string; fg: string; size?: number }> = ({ cx, cy, text, bg, fg, size = 52 }) => {
  const w = text.length * size * 0.62 + size * 1.6;
  const h = size * 1.9;
  return (
    <div style={{ position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, borderRadius: h / 2, background: bg, color: fg, fontFamily: FONT, fontWeight: 800, fontSize: size, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 26px rgba(0,0,0,0.28)' }}>
      {text}
    </div>
  );
};

const Arrow: React.FC<{ x1: number; x2: number; y: number; color?: string; w?: number }> = ({ x1, x2, y, color = '#EAF2FB', w = 14 }) => (
  <g>
    <line x1={x1} y1={y} x2={x2 - 30} y2={y} stroke={color} strokeWidth={w} strokeLinecap="round" />
    <polygon points={`${x2},${y} ${x2 - 44},${y - 30} ${x2 - 44},${y + 30}`} fill={color} />
  </g>
);

const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={THUMB_W} height={THUMB_H} style={{ position: 'absolute', inset: 0 }}>{children}</svg>
);

const VArrow: React.FC<{ x: number; y1: number; y2: number }> = ({ x, y1, y2 }) => (
  <g>
    <line x1={x} y1={y1} x2={x} y2={y2 - 30} stroke="#EAF2FB" strokeWidth={16} strokeLinecap="round" />
    <polygon points={`${x},${y2} ${x - 32},${y2 - 46} ${x + 32},${y2 - 46}`} fill="#EAF2FB" />
  </g>
);
const Cell: React.FC<{ cx: number; cy: number; r: number; op: number }> = ({ cx, cy, r, op }) => (
  <FlatCell cx={cx} cy={cy} r={r} color={SHAPE_COL.cd4} nuc={SHAPE_COL.cd4Dark} rec={1} op={op} />
);

// ===== TEMPLATE THUMBNAIL (9:16) =====
// Susunan baku: logo Makna Positif di atas -> judul (HANYA judul episode, persis seperti di sheet) -> ilustrasi di bawah.
// Episode baru: buat komposisi baru yang membungkus <ThumbFrame theme=... title=...> dengan ilustrasi sesuai judul.
export const ThumbFrame: React.FC<{ theme: keyof typeof THEMES; title: React.ReactNode; children: React.ReactNode; glowY?: number }> = ({ theme, title, children, glowY = 1150 }) => {
  useFonts();
  return (
    <AbsoluteFill>
      <Bg g={THEMES[theme]} glowY={glowY} />
      <AbsoluteFill style={{ transformOrigin: '0 0', transform: `translate(${SAFE_DX}px, ${SAFE_DY}px) scale(${SAFE_S})` }}>
        <Logo x={390} y={90} w={300} />
        <div style={{ position: 'absolute', left: 0, width: THUMB_W, top: 320, textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 116, lineHeight: 1.12, color: WHITE, whiteSpace: 'nowrap' }}>{title}</div>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Judul: "Apa bedanya HIV dan AIDS?" (kata kunci diberi warna aksen, sama seperti subtitle video)
export const ThumbHivAids: React.FC = () => (
  <ThumbFrame
    theme="indigo"
    title={
      <>
        Apa bedanya
        <br />
        <span style={{ color: CORAL }}>HIV</span> dan <span style={{ color: RED }}>AIDS</span>?
      </>
    }
  >
    <Svg>
      <FlatVirus cx={540} cy={850} r={120} />
      <VArrow x={540} y1={1215} y2={1410} />
      <Cell cx={430} cy={1570} r={62} op={0.4} />
      <Cell cx={570} cy={1520} r={50} op={0.25} />
      <Cell cx={640} cy={1630} r={54} op={0.3} />
      <Cell cx={760} cy={1550} r={42} op={0.18} />
    </Svg>
    <Pill cx={540} cy={1125} text="HIV" bg="#FFA48E" fg="#4A1A10" size={56} />
    <Pill cx={540} cy={1790} text="AIDS" bg="#FF6B5E" fg="#4A0F0C" size={56} />
  </ThumbFrame>
);

// Judul: "Kenapa HIV menyerang CD4?" (tema biru = pembuka video). Virus mendekati sel CD4 berreseptor kuning.
export const ThumbCd4: React.FC = () => (
  <ThumbFrame
    theme="biru"
    title={
      <>
        Kenapa <span style={{ color: CORAL }}>HIV</span>
        <br />
        menyerang <span style={{ color: SHAPE_COL.cd4 }}>CD4</span>?
      </>
    }
  >
    <Svg>
      <FlatCell cx={600} cy={1350} r={210} color={SHAPE_COL.cd4} nuc={SHAPE_COL.cd4Dark} rec={1} />
      <FlatVirus cx={350} cy={980} r={105} rot={20} />
    </Svg>
    <Pill cx={230} cy={1235} text="HIV" bg="#FFA48E" fg="#4A1A10" size={56} />
    <Pill cx={600} cy={1735} text="CD4" bg={SHAPE_COL.cd4} fg="#0B2A55" size={56} />
  </ThumbFrame>
);

// Judul: "Bagaimana HIV memperbanyak diri?" (tema ungu = adegan dalam sel). Satu virus menjadi banyak salinan.
export const ThumbReplikasi: React.FC = () => (
  <ThumbFrame
    theme="ungu"
    title={
      <>
        Bagaimana <span style={{ color: CORAL }}>HIV</span>
        <br />
        memperbanyak
        <br />
        diri?
      </>
    }
  >
    <Svg>
      <FlatVirus cx={540} cy={985} r={115} />
      <VArrow x={540} y1={1200} y2={1340} />
      <FlatVirus cx={345} cy={1520} r={62} rot={15} />
      <FlatVirus cx={540} cy={1520} r={62} rot={-10} />
      <FlatVirus cx={735} cy={1520} r={62} rot={25} />
      <FlatVirus cx={440} cy={1700} r={55} rot={5} />
      <FlatVirus cx={640} cy={1700} r={55} rot={-20} />
    </Svg>
    <Pill cx={225} cy={985} text="HIV" bg="#FFA48E" fg="#4A1A10" size={56} />
  </ThumbFrame>
);

// Judul: "Apa itu viral load? Bagaimana diukurnya?" (tema teal = danau/grafik di video). Satu gelas air berisi virus = sampel yang diukur.
const GLASS_VIRUS = [
  { x: -34, y: 38, r: 13, rot: 10 },
  { x: 30, y: 8, r: 12, rot: -20 },
  { x: 4, y: 78, r: 11, rot: 30 },
];
const GLASS_DOTS = [[-52, 18], [-8, -6], [52, 52], [-40, 84], [36, 88], [-14, 50], [58, 18], [14, 36]];
export const ThumbViralLoad: React.FC = () => (
  <ThumbFrame
    theme="teal"
    title={
      <>
        Apa itu
        <br />
        <span style={{ color: CORAL }}>viral load</span>?
        <br />
        Bagaimana
        <br />
        diukurnya?
      </>
    }
    glowY={1330}
  >
    <Svg>
      <Glass x={540} y={1330} s={3} level={0.82} water={WATER_CLEAR}>
        {GLASS_DOTS.map(([x, y], i) => (
          <VDot key={i} x={x} y={y} r={5} />
        ))}
        {GLASS_VIRUS.map((v, i) => (
          <FlatVirus key={i} cx={v.x} cy={v.y} r={v.r} rot={v.rot} />
        ))}
      </Glass>
    </Svg>
    <Pill cx={540} cy={1815} text="viral load" bg="#FFA48E" fg="#4A1A10" size={56} />
  </ThumbFrame>
);

// Judul: "Bagaimana ARV menghentikan replikasi HIV?" (tema teal = ARV). Kapsul ARV -> satu virus; salinan virus hanya bayangan pucat (replikasi terhenti, virus tidak digambarkan lenyap).
export const ThumbArv: React.FC = () => (
  <ThumbFrame
    theme="teal"
    title={
      <>
        Bagaimana <span style={{ color: TEAL }}>ARV</span>
        <br />
        menghentikan
        <br />
        replikasi <span style={{ color: CORAL }}>HIV</span>?
      </>
    }
    glowY={1250}
  >
    <Svg>
      <Capsule cx={540} cy={1000} s={2.3} rot={-12} />
      <VArrow x={540} y1={1150} y2={1310} />
      <FlatVirus cx={540} cy={1520} r={105} />
      <FlatVirus cx={235} cy={1520} r={70} dim={0.2} rot={20} />
      <FlatVirus cx={845} cy={1520} r={70} dim={0.2} rot={-15} />
    </Svg>
    <Pill cx={540} cy={1790} text="HIV" bg="#FFA48E" fg="#4A1A10" size={56} />
  </ThumbFrame>
);

// Judul: "Apa itu CD4 dan kenapa penting?" (tema indigo = bagian tengah video). Sel CD4 + indikator baterai (analogi video).
export const ThumbApaCd4: React.FC = () => (
  <ThumbFrame
    theme="indigo"
    title={
      <>
        Apa itu <span style={{ color: SHAPE_COL.cd4 }}>CD4</span>
        <br />
        dan kenapa
        <br />
        penting?
      </>
    }
  >
    <Svg>
      <FlatCell cx={540} cy={1130} r={220} color={SHAPE_COL.cd4} nuc={SHAPE_COL.cd4Dark} rec={1} />
      <g transform="translate(540 1675)">
        <rect x={-210} y={-80} width={420} height={160} rx={36} fill="#EAF2FB" opacity={0.18} />
        <rect x={214} y={-28} width={26} height={56} rx={11} fill="#EAF2FB" opacity={0.3} />
        <rect x={-192} y={-62} width={300} height={124} rx={24} fill={TEAL} />
      </g>
    </Svg>
    <Pill cx={540} cy={1500} text="CD4" bg={SHAPE_COL.cd4} fg="#0B2A55" size={56} />
  </ThumbFrame>
);

// Judul: "Kenapa ARV harus diminum rutin?" (tema teal = ARV). Jam (rutin, sehari sekali) + kapsul ARV.
export const ThumbS1E5: React.FC = () => (
  <ThumbFrame
    theme="teal"
    title={
      <>
        Kenapa <span style={{ color: TEAL }}>ARV</span>
        <br />
        harus diminum
        <br />
        rutin?
      </>
    }
    glowY={1250}
  >
    <Svg>
      <Clock cx={540} cy={1150} s={2.5} frac={0} hour={2} />
      <Capsule cx={540} cy={1580} s={2.2} rot={-12} />
    </Svg>
    <Pill cx={540} cy={1790} text="ARV" bg="#72E3D3" fg="#063F38" size={56} />
  </ThumbFrame>
);

// Judul: "Apa yang terjadi kalau ARV dihentikan?" (tema indigo = tanpa pengobatan). Kapsul ARV disilang + virus yang kembali beranak.
export const ThumbS1E7: React.FC = () => (
  <ThumbFrame
    theme="indigo"
    title={
      <>
        Apa yang terjadi
        <br />
        kalau <span style={{ color: TEAL }}>ARV</span>
        <br />
        dihentikan?
      </>
    }
    glowY={1250}
  >
    <Svg>
      <FlatVirus cx={300} cy={1060} r={74} dim={0.75} rot={10} />
      <FlatVirus cx={780} cy={1060} r={74} dim={0.75} rot={50} />
      <FlatVirus cx={540} cy={1130} r={150} rot={20} />
      <Capsule cx={540} cy={1560} s={2.2} rot={-12} />
      <CrossBadge cx={760} cy={1500} s={1.5} />
    </Svg>
    <Pill cx={540} cy={1790} text="dihentikan" bg="#FF9C85" fg="#3B1308" size={56} />
  </ThumbFrame>
);

// Judul: "Apa itu window period HIV?" (tema biru). Virus di hari 0 -> bar tiga warna (merah belum terdeteksi, kuning kurang akurat, hijau akurat memudar) + jam.
export const ThumbS1E8: React.FC = () => (
  <ThumbFrame
    theme="biru"
    title={
      <>
        Apa itu
        <br />
        window period
        <br />
        <span style={{ color: CORAL }}>HIV</span>?
      </>
    }
    glowY={1250}
  >
    <Svg>
      <defs>
        <linearGradient id="gFade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#7ED6A8" stopOpacity="1" />
          <stop offset="1" stopColor="#7ED6A8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <Clock cx={650} cy={1180} s={1.9} frac={0.55} hour={3} />
      <rect x={250} y={1520} width={220} height={70} rx={35} fill="#FF6B4D" />
      <rect x={440} y={1520} width={330} height={70} rx={35} fill="#F4D77E" />
      <rect x={740} y={1520} width={340} height={70} fill="url(#gFade)" />
      <FlatVirus cx={170} cy={1555} r={70} rot={20} />
    </Svg>
    <Pill cx={540} cy={1730} text="masa jendela" bg="#F4D77E" fg="#4A3606" size={56} />
  </ThumbFrame>
);

// Judul: "Apa arti viral load tidak terdeteksi?" (tema biru tua/indigo). Grafik viral load turun di bawah batas alat (tetap di atas sumbu), virus kecil tetap ada.
export const ThumbS1E9: React.FC = () => (
  <ThumbFrame
    theme="indigo"
    title={
      <>
        Apa arti
        <br />
        <span style={{ color: CORAL }}>viral load</span>
        <br />
        tidak
        <br />
        terdeteksi?
      </>
    }
    glowY={1330}
  >
    <Svg>
      {/* grafik sendiri: kurva turun melengkung mulus (peluruhan eksponensial), bukan garis patah */}
      <g transform="translate(540 1330)">
        <rect x={-450} y={-280} width={900} height={560} rx={36} fill="#fff" fillOpacity={0.12} />
        <line x1={-406} y1={240} x2={406} y2={240} stroke="#fff" strokeOpacity={0.35} strokeWidth={4} strokeLinecap="round" />
        <line x1={-406} y1={-240} x2={-406} y2={240} stroke="#fff" strokeOpacity={0.35} strokeWidth={4} strokeLinecap="round" />
        <line x1={-406} y1={240 - 0.24 * 480} x2={406} y2={240 - 0.24 * 480} stroke="#FF6B4D" strokeOpacity={0.8} strokeWidth={5} strokeDasharray="14 12" strokeLinecap="round" />
        <path
          d={Array.from({ length: 61 }, (_, i) => {
            const u = i / 60;
            const v = 0.12 + 0.8 * Math.exp(-3.4 * u);
            return `${i ? 'L' : 'M'} ${-406 + u * 812} ${240 - v * 480}`;
          }).join(' ')}
          fill="none" stroke="#72E3D3" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round"
        />
        <circle cx={406} cy={240 - (0.12 + 0.8 * Math.exp(-3.4)) * 480} r={13} fill="#72E3D3" />
      </g>
      <FlatVirus cx={845} cy={1130} r={52} rot={20} dim={0.7} />
    </Svg>
    <Pill cx={540} cy={1790} text="tidak terdeteksi" bg="#72E3D3" fg="#063F38" size={56} />
  </ThumbFrame>
);

// Judul: "HIV bisa ada tanpa gejala. kok bisa?" (tema biru = pembuka video). Orang tampak sehat (hati hijau, centang), virus kecil tetap ada di dalam.
export const ThumbS1E10: React.FC = () => (
  <ThumbFrame
    theme="biru"
    title={
      <>
        <span style={{ color: CORAL }}>HIV</span> bisa ada
        <br />
        tanpa gejala.
        <br />
        kok bisa?
      </>
    }
    glowY={1350}
  >
    <Svg>
      <g transform="translate(540 1420) scale(3.3)">
        <path d="M -70 90 Q -70 -10 0 -10 Q 70 -10 70 90 Z" fill="#8FBDF7" />
        <circle cx={0} cy={-60} r={34} fill="#8FBDF7" />
        <circle cx={-12} cy={-68} r={11} fill="#fff" opacity={0.18} />
        <path d="M 0 40 C -30 18 -34 -4 -18 -12 C -8 -16 -2 -10 0 -4 C 2 -10 8 -16 18 -12 C 34 -4 30 18 0 40 Z" fill="#7ED6A8" />
      </g>
      <FlatVirus cx={600} cy={1560} r={50} rot={20} />
      <circle cx={900} cy={1180} r={62} fill="#72E3D3" />
      <polyline points="872,1180 892,1202 930,1158" fill="none" stroke="#173A5E" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
    </Svg>
    <Pill cx={900} cy={1330} text="sehat" bg="#EAF2FB" fg="#12304F" size={46} />
  </ThumbFrame>
);

// Judul: "Kapan waktu terbaik untuk tes HIV?" (tema biru). Kalender (waktu) + alat tes, pill "tes HIV".
export const ThumbS1E11: React.FC = () => (
  <ThumbFrame
    theme="biru"
    title={
      <>
        Kapan waktu
        <br />
        terbaik untuk
        <br />
        tes <span style={{ color: CORAL }}>HIV</span>?
      </>
    }
    glowY={1330}
  >
    <Svg>
      <Calendar cx={380} cy={1330} s={2.1} marks={[9, 16, 23]} markColor="#72E3D3" />
      <TestKit cx={790} cy={1360} s={1.5} lines={1} />
    </Svg>
    <Pill cx={540} cy={1780} text="tes HIV" bg="#72E3D3" fg="#063F38" size={56} />
  </ThumbFrame>
);

// Judul: "Yang paling menyakitkan kadang bukan virusnya, tapi stigma." (S2E1, tema biru = pembuka video).
// Karakter modular: tokoh biru dengan virus kecil di dada; tangan menuding dari seberang (stigma), pill "stigma".
export const ThumbS2E1: React.FC = () => (
  <ThumbFrame
    theme="biru"
    title={
      <>
        Yang paling
        <br />
        menyakitkan
        <br />
        kadang bukan
        <br />
        <span style={{ color: CORAL }}>virusnya</span>,
        <br />
        tapi stigma.
      </>
    }
    glowY={1450}
  >
    <Svg>
      <Actor cx={290} cy={1700 - 354 * 0.9} s={0.9} role="blue" pose={{ head: 12, lean: 4 }} />
      <BodyLens cx={290} cy={1700 - 354 * 0.9 - 120 * 0.9} s={1.6} />
      <PointHand cx={760} cy={1250} s={2.0} />
      <PointHand cx={820} cy={1440} s={2.0} />
    </Svg>
    <Pill cx={540} cy={1790} text="stigma" bg="#EAF2FB" fg="#12304F" size={52} />
  </ThumbFrame>
);

export const ThumbS2E2: React.FC = () => (
  <ThumbFrame
    theme="biru"
    title={
      <>
        Kalau hasil tes
        <br />
        <span style={{ color: CORAL }}>HIV</span> positif,
        <br />
        apa yang terjadi
        <br />
        selanjutnya?
      </>
    }
    glowY={1450}
  >
    <Svg>
      <PersonPose cx={250} cy={1520} s={3.0} color="#B9A2F5" bow={0.3} />
      <Document cx={470} cy={1520} s={1.1} rot={8} />
      <line x1={590} y1={1620} x2={700} y2={1620} stroke="#EAF2FB" strokeWidth={14} strokeLinecap="round" strokeDasharray="4 26" />
      <Clinic cx={880} cy={1560} s={1.3} />
      <Tablet cx={880} cy={1330} s={1.0} rot={-14} />
    </Svg>
  </ThumbFrame>
);

// "Baru didiagnosis HIV? Merasa kaget itu wajar." (tema biru): orang (lavender) dengan hati hijau, ombak mengelilingi, pill "kaget itu wajar"
export const ThumbS2E3: React.FC = () => {
  const wave = (base: number, amp: number, ph: number, bump: number) => {
    let d = `M -700 1900 L -700 ${base}`;
    for (let x = -700; x <= 1800; x += 18) d += ` L ${x} ${(base - amp * Math.sin((x / 300) * Math.PI * 2 + ph) - bump * Math.exp(-(((x - 300) / 230) ** 2))).toFixed(1)}`;
    return d + ' L 1800 1900 Z';
  };
  return (
    <ThumbFrame
      theme="biru"
      title={
        <>
          Baru
          <br />
          didiagnosis <span style={{ color: CORAL }}>HIV</span>?
          <br />
          Merasa kaget
          <br />
          itu wajar.
        </>
      }
      glowY={1450}
    >
      <svg width={THUMB_W} height={THUMB_H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <Actor cx={600} cy={1700 - 354 * 0.78} s={0.78} role="blue" pose={POSES_FRONT.tanganDiDada} />
        <Heart cx={600} cy={1040} s={0.55} color="#7ED6A8" />
        <defs>
          <linearGradient id="wvA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2F5E92" stopOpacity="0.9" /><stop offset="1" stopColor="#2F5E92" stopOpacity="0" /></linearGradient>
          <linearGradient id="wvB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4A7FCC" stopOpacity="0.95" /><stop offset="1" stopColor="#4A7FCC" stopOpacity="0" /></linearGradient>
        </defs>
        <path d={wave(1610, 24, 1.3, 0)} fill="url(#wvA)" />
        <path d={wave(1570, 30, 0.2, 120)} fill="url(#wvB)" />
      </svg>
      <Pill cx={540} cy={1790} text="kaget itu wajar" bg="#EAF2FB" fg="#12304F" size={52} />
    </ThumbFrame>
  );
};

// "Cuma lima cairan tubuh yang bisa menularkan HIV. Sisanya aman." (tema biru): lima tetes cairan berwarna, tiap tetes membawa virus; pill "lima cairan"
export const ThumbS2E4: React.FC = () => {
  const cols = ['#F0616A', '#F2F4F8', '#F4A6C8', '#FFC38A', '#FFE9A8'];
  return (
    <ThumbFrame
      theme="biru"
      title={
        <>
          Cuma lima
          <br />
          cairan tubuh
          <br />
          yang bisa
          <br />
          menularkan <span style={{ color: CORAL }}>HIV</span>.
          <br />
          Sisanya aman.
        </>
      }
      glowY={1450}
    >
      <Svg>
        {cols.map((c, i) => {
          const pos = [[310, 1325], [540, 1325], [770, 1325], [425, 1585], [655, 1585]][i];
          return (
            <g key={i} transform={`translate(${pos[0]} ${pos[1]}) scale(1.45)`}>
              <path d="M 0 -90 C 40 -34 64 -6 64 30 A 64 64 0 0 1 -64 30 C -64 -6 -40 -34 0 -90 Z" fill={c} />
              <ellipse cx={-30} cy={22} rx={9} ry={18} fill="#fff" opacity={0.35} transform="rotate(20 -30 22)" />
              <FlatVirus cx={4} cy={30} r={25} />
            </g>
          );
        })}
      </Svg>
    </ThumbFrame>
  );
};

// "Makan sepiring dengan ODHIV, tertular nggak ya?" (tema ungu): ODHIV (perempuan, pink, virus kecil di dada) dan kamu (biru) duduk berhadapan di meja lebar, masing-masing piring dan sendok sendiri (sendok digenggam di tengah gagang, mengaduk di piring, tidak ke mulut); lantai area gelap; pill "makan bersama"
const ikThumb = (x: number, cy: number, s: number, face: 1 | -1, tx: number, ty: number): [number, number, number] => {
  const lx = ((tx - x) * face) / s, ly = (ty - cy) / s + 50;
  const vx = lx - 4, vy = ly + 196 - 50 + 50 - 50;
  const L1 = 108, L2 = 120;
  const c = (v: number) => Math.max(-1, Math.min(1, v));
  const d = Math.max(Math.abs(L1 - L2) + 2, Math.min(L1 + L2 - 0.5, Math.hypot(vx, vy)));
  const phi = (Math.atan2(vx, vy) * 180) / Math.PI;
  const al = (Math.acos(c((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))) * 180) / Math.PI;
  const ga = (Math.acos(c((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2))) * 180) / Math.PI;
  return [phi - al, 180 - ga, 0];
};
export const ThumbS2E5: React.FC = () => {
  const S5 = 1.15, GR = 1720;
  const cy = GR - 218 * S5, TTt = Math.round(cy - 44 * S5);
  const XL5 = 230, XR5 = 850;
  const PL = 420, PR = 660;
  // sendok: (bx,by) = pusat cekungan di makanan; gagang miring ke arah tangan (dir 1 = ke kiri atas, -1 = ke kanan atas)
  const ANG = 116, SS = 1.15, GRIP = 66;
  const rad = (ANG * Math.PI) / 180;
  const spoonGeo = (bx: number, by: number, dir: 1 | -1) => {
    const ox = bx - 20 * SS * Math.sin(rad) * dir, oy = by + 20 * SS * Math.cos(rad);
    return { ox, oy, gx: ox - GRIP * SS * Math.sin(rad) * dir, gy: oy + GRIP * SS * Math.cos(rad) };
  };
  const spoon = (bx: number, by: number, dir: 1 | -1) => {
    const { ox, oy } = spoonGeo(bx, by, dir);
    return (
      <g transform={`translate(${ox} ${oy}) rotate(${ANG * dir}) scale(${SS})`}>
        <rect x={-7} y={0} width={14} height={118} rx={7} fill="#EAF2FB" />
        <ellipse cx={0} cy={-18} rx={20} ry={27} fill="#EAF2FB" />
      </g>
    );
  };
  const plate = (x: number, k: number) => (
    <g transform={`translate(${x} ${TTt - 10})`}>
      <ellipse cx={0} cy={8} rx={100} ry={26} fill="#B3C7DC" />
      <ellipse cx={0} cy={0} rx={100} ry={26} fill="#FFFFFF" />
      <ellipse cx={0} cy={-2} rx={66} ry={15} fill="#F3E9DA" />
      <ellipse cx={-14 * k} cy={-8} rx={28} ry={14} fill="#F4D77E" />
      <circle cx={18 * k} cy={-10} r={12} fill="#7ED6A8" />
    </g>
  );
  const sL = { x: PL + 6, y: TTt - 22 }, sR = { x: PR - 6, y: TTt - 22 };
  const gL = spoonGeo(sL.x, sL.y, 1), gR = spoonGeo(sR.x, sR.y, -1);
  const hL = { x: gL.gx, y: gL.gy }, hR = { x: gR.gx, y: gR.gy };
  const pL = { ...POSES_SIDE.duduk, lean: 6, armN: ikThumb(XL5, cy, S5, 1, hL.x, hL.y), armF: [6, 96, 0] as [number, number, number] };
  const pR = { ...POSES_SIDE.duduk, lean: 6, armN: ikThumb(XR5, cy, S5, -1, hR.x, hR.y), armF: [6, 96, 0] as [number, number, number] };
  return (
    <ThumbFrame
      theme="ungu"
      title={
        <>
          Makan sepiring
          <br />
          dengan <span style={{ color: CORAL }}>ODHIV</span>,
          <br />
          tertular
          <br />
          nggak ya?
        </>
      }
      glowY={1450}
    >
      <svg width={THUMB_W} height={THUMB_H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <rect x={-600} y={GR} width={2300} height={1200} fill="#030E26" opacity={0.34} />
        <rect x={526} y={TTt + 30} width={28} height={GR - TTt - 44} rx={12} fill="#B3C7DC" />
        <rect x={450} y={GR - 22} width={180} height={22} rx={11} fill="#B3C7DC" />
        <g>
          <Chair cx={XL5} cy={cy} s={S5} />
          <ActorSide cx={XL5} cy={cy} s={S5} role="pink" pose={pL} />
        </g>
        <g transform={`translate(${2 * XR5} 0) scale(-1 1)`}>
          <Chair cx={XR5} cy={cy} s={S5} />
          <ActorSide cx={XR5} cy={cy} s={S5} role="blue" pose={pR} />
        </g>
        <circle cx={XL5 + 40} cy={cy - 124 * S5 + 20} r={46} fill="#fff" opacity={0.26} />
        <FlatVirus cx={XL5 + 40} cy={cy - 124 * S5 + 20} r={32} />
        <rect x={250} y={TTt} width={580} height={30} rx={15} fill="#EAF2FB" />
        {plate(PL, 1)}
        {plate(PR, -1)}
        {spoon(sL.x, sL.y, 1)}
        {spoon(sR.x, sR.y, -1)}
        {/* kepalan tangan menggenggam tengah gagang (di atas sendok) */}
        <circle cx={hL.x} cy={hL.y} r={26} fill="#FF9EC4" />
        <circle cx={hR.x} cy={hR.y} r={26} fill="#7FB3FF" />
      </svg>
      <Pill cx={540} cy={1790} text="makan bersama" bg="#EAF2FB" fg="#12304F" size={52} />
    </ThumbFrame>
  );
};

// ---- S2E6: "Tidak terdeteksi maka tidak menularkan. Ini Buktinya."
export const ThumbS2E6: React.FC = () => {
  // pasangan berpelukan (kamu = biru laki-laki, ODHIV = pink perempuan) tampak depan; virus kecil di dada pink dibuat samar = tidak terdeteksi
  const S6 = 0.82, GR = 1720, XL6 = 590, XR6 = 780;
  // tabung darah + kaca pembesar di kiri: isi lensa = darah tanpa virus
  const TX = 290, TY = 1400, MX = 290, MY = 1400;
  const cy = GR - 354 * S6, chestY = cy - 118 * S6;
  return (
    <ThumbFrame
      theme="teal"
      title={
        <>
          <span style={{ color: TEAL }}>Tidak terdeteksi</span>
          <br />
          maka tidak
          <br />
          menularkan.
          <br />
          Ini Buktinya.
        </>
      }
      glowY={1400}
    >
      <svg width={THUMB_W} height={THUMB_H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <rect x={-600} y={GR} width={2300} height={1200} fill="#030E26" opacity={0.34} />
        <Actor cx={XL6} cy={cy} s={S6} role="blue" pose={{ head: 12, lean: 4, armR: [88, -30, 0] }} />
        <Actor cx={XR6} cy={cy} s={S6} role="pink" pose={{ head: -12, lean: -4, armL: [88, -30, 0] }} />
        <circle cx={XR6} cy={chestY} r={40} fill="#fff" opacity={0.22} />
        <g opacity={0.45}>
          <FlatVirus cx={XR6} cy={chestY} r={16} />
        </g>
        <Heart cx={(XL6 + XR6) / 2} cy={1035} s={0.62} color="#F4A6C8" />
        <BloodTube cx={TX} cy={TY} s={1.4} level={0.85} />
        <defs>
          <clipPath id="lensS2E6"><circle cx={MX} cy={MY} r={92 * 0.95} /></clipPath>
        </defs>
        <g clipPath="url(#lensS2E6)">
          <rect x={MX - 110} y={MY - 110} width={220} height={220} fill="#E8505B" />
          {([[-40, -30], [30, -45], [45, 25], [-25, 40], [0, -2]] as [number, number][]).map(([dx, dy], i) => (
            <g key={i} transform={`translate(${MX + dx} ${MY + dy})`}>
              <ellipse rx={24} ry={20} fill="#F47A80" />
              <ellipse rx={10} ry={8} fill="#D9434E" />
            </g>
          ))}
        </g>
        <Magnifier cx={MX} cy={MY} s={0.95} rot={90} />
      </svg>
      <Pill cx={540} cy={1790} text="tidak menular" bg="#EAF2FB" fg="#12304F" size={52} />
    </ThumbFrame>
  );
};

// ---- S2E7: "Nyamuk gigit ODHIV, lalu gigit kamu. Bisa ketularan?" (tema indigo; karakter modular: ODHIV = kuning dengan virus di dada, kamu = biru; nyamuk di tengah disilang)
export const ThumbS2E7: React.FC = () => {
  const S7 = 0.8, GR = 1720;
  const cy = GR - 354 * S7, chestY = cy - 120 * S7;
  return (
    <ThumbFrame
      theme="indigo"
      title={
        <>
          Nyamuk gigit
          <br />
          <span style={{ color: CORAL }}>ODHIV</span>, lalu
          <br />
          gigit kamu.
          <br />
          Bisa ketularan?
        </>
      }
      glowY={1400}
    >
      <svg width={THUMB_W} height={THUMB_H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <rect x={-600} y={GR} width={2300} height={1200} fill="#030E26" opacity={0.34} />
        <Actor cx={190} cy={cy} s={S7} role="yellow" />
        <circle cx={190} cy={chestY} r={46} fill="#fff" opacity={0.26} />
        <FlatVirus cx={190} cy={chestY} r={19} />
        <Actor cx={890} cy={cy} s={S7} role="blue" />
        <MosquitoFeed cx={831} cy={1259} s={0.85} depth={0.8} belly={1} wing={0.5} />
        <CrossBadge cx={545} cy={1290} s={0.85} />
      </svg>
      <Pill cx={540} cy={1800} text="bisa ketularan" bg="#EAF2FB" fg="#12304F" size={52} />
    </ThumbFrame>
  );
};

// ---- S2E8: "Kenapa HIV belum bisa benar-benar disembuhkan?" (tema biru)
export const ThumbS2E8: React.FC = () => (
  <ThumbFrame
    theme="biru"
    title={
      <>
        Kenapa <span style={{ color: CORAL }}>HIV</span>
        <br />
        belum bisa
        <br />
        benar-benar
        <br />
        disembuhkan?
      </>
    }
    glowY={1450}
  >
    <Svg>
      <rect x={110} y={1400} width={860} height={250} rx={50} fill="#6E4F42" />
      <rect x={110} y={1400} width={860} height={64} rx={32} fill="#8A6A58" />
      <Seed cx={290} cy={1540} s={1.7} rot={-15} />
      <Seed cx={540} cy={1580} s={1.7} />
      <Seed cx={790} cy={1530} s={1.7} rot={20} />
      <Tablet cx={540} cy={1230} s={1.6} rot={-15} />
    </Svg>
    <Pill cx={540} cy={1790} text="belum bisa" bg="#EAF2FB" fg="#12304F" size={52} />
  </ThumbFrame>
);

// ---- S2E9: "Hidup serumah dengan ODHIV, perlu takut tertular?" (tema biru)
export const ThumbS2E9: React.FC = () => (
  <ThumbFrame
    theme="biru"
    title={
      <>
        Hidup serumah
        <br />
        dengan <span style={{ color: CORAL }}>ODHIV</span>,
        <br />
        perlu takut
        <br />
        tertular?
      </>
    }
    glowY={1450}
  >
    <Svg>
      <Home cx={540} cy={1400} s={2.0} />
      <Person cx={300} cy={1530} s={1.6} color="#7ED6A8" />
      <circle cx={300} cy={1584} r={48} fill="#fff" opacity={0.26} />
      <FlatVirus cx={300} cy={1584} r={21} />
      <Person cx={540} cy={1530} s={1.6} color="#B9A2F5" />
      <Person cx={780} cy={1530} s={1.6} color="#8FBDF7" kid />
    </Svg>
    <Pill cx={540} cy={1790} text="serumah" bg="#EAF2FB" fg="#12304F" size={52} />
  </ThumbFrame>
);

export const ThumbS2E10: React.FC = () => (
  <ThumbFrame
    theme="biru"
    title={
      <>
        Kenapa hasil
        <br />
        tes <span style={{ color: CORAL }}>HIV</span> bisa
        <br />
        salah?
      </>
    }
    glowY={1400}
  >
    <Svg>
      <Actor cx={300} cy={1650 - 354 * 0.66} s={0.66} role="blue" pose={{ head: 16, lean: 5, armR: [70, -25, 0] }} />
      <circle cx={300} cy={1650 - 354 * 0.66 - 120 * 0.66} r={52 * 0.66} fill="#fff" opacity={0.38} />
      <FlatVirus cx={300} cy={1650 - 354 * 0.66 - 120 * 0.66} r={25 * 0.66} />
      <TestKit cx={770} cy={1400} s={1.7} lines={1} />
    </Svg>
    <Pill cx={540} cy={1790} text="bisa salah" bg="#EAF2FB" fg="#12304F" size={52} />
  </ThumbFrame>
);

// ---- S2E9 alternatif (karakter modular): rumah + tiga orang dewasa dan satu anak (Actor), pill "serumah"
export const ThumbS2E9Alt: React.FC = () => {
  const gy = 1700, cy = (sc: number) => gy - 354 * sc;
  return (
    <ThumbFrame
      theme="biru"
      title={
        <>
          Hidup serumah
          <br />
          dengan <span style={{ color: CORAL }}>ODHIV</span>,
          <br />
          perlu takut
          <br />
          tertular?
        </>
      }
      glowY={1450}
    >
      <Svg>
        <Home cx={540} cy={1330} s={1.8} />
        <Actor cx={250} cy={cy(0.42)} s={0.42} role="teal" />
        <circle cx={250} cy={cy(0.42) - 112 * 0.42} r={44 * 0.42} fill="#fff" opacity={0.3} />
        <FlatVirus cx={250} cy={cy(0.42) - 112 * 0.42} r={19 * 0.42} />
        <Actor cx={450} cy={cy(0.42)} s={0.42} role="blue" />
        <Actor cx={650} cy={cy(0.42)} s={0.42} role="yellow" />
        <Actor cx={810} cy={cy(0.27)} s={0.27} role="yellow" />
      </Svg>
      <Pill cx={540} cy={1790} text="serumah" bg="#EAF2FB" fg="#12304F" size={52} />
    </ThumbFrame>
  );
};

// ---- S2E11 "Bisa lihat HIV dari wajah seseorang?" (tanpa pill; silang tidak menutupi tokoh)
const T11Title = (
  <>
    Bisa lihat
    <br />
    <span style={{ color: CORAL }}>HIV</span> dari wajah
    <br />
    seseorang?
  </>
);
// satu orang besar berlensa virus di tengah, kaca pembesar di kiri dan silang di kanan (tidak menutupi tubuh)
export const ThumbS2E11: React.FC = () => {
  const gy = 1740, sc = 0.9, cy = gy - 354 * sc;
  return (
    <ThumbFrame theme="indigo" title={T11Title} glowY={1450}>
      <Svg>
        <Actor cx={540} cy={cy} s={sc} role="yellow" />
        <circle cx={540} cy={cy - 120 * sc} r={52 * sc} fill="#fff" opacity={0.38} />
        <FlatVirus cx={540} cy={cy - 120 * sc} r={25 * sc} />
        <Magnifier cx={165} cy={1330} s={1.2} rot={-10} />
        <CrossBadge cx={860} cy={1330} s={1.3} />
      </Svg>
    </ThumbFrame>
  );
};

// ---- S2E13 "Apakah ODHIV bisa dan boleh punya anak?" (tanpa pill; tema teal)
const T13Title = (
  <>
    Apakah <span style={{ color: CORAL }}>ODHIV</span>
    <br />
    bisa dan boleh
    <br />
    punya anak?
  </>
);
// ibu (ODHIV, pink, lensa virus di dada) berdiri di samping anak kecil, hati di atas keduanya
export const ThumbS2E13: React.FC = () => {
  const gy = 1760, sc = 1.05, cy = gy - 354 * sc;
  const ks = 1.25, kcy = gy - 160 * ks;
  return (
    <ThumbFrame theme="teal" title={T13Title} glowY={1450}>
      <Svg>
        <Actor cx={390} cy={cy} s={sc} role="pink" />
        <circle cx={390} cy={cy - 120 * sc} r={52 * sc} fill="#fff" opacity={0.38} />
        <FlatVirus cx={390} cy={cy - 120 * sc} r={25 * sc} />
        <Baby cx={740} cy={kcy} s={ks} role="yellow" />
        <Heart cx={740} cy={1205} s={0.9} color="#FF9EC4" />
      </Svg>
    </ThumbFrame>
  );
};

// ---- S2E12 "Pakai toilet yang sama dengan ODHIV, aman nggak?" (tanpa pill; centang tidak menutupi tokoh)
const T12Title = (
  <>
    Pakai toilet
    <br />
    yang sama dengan
    <br />
    <span style={{ color: CORAL }}>ODHIV</span>, aman
    <br />
    nggak?
  </>
);
// toilet duduk + kamu (biru) duduk tenang, virus kecil di dudukan memudar, centang di kiri (tidak menutupi tokoh)
export const ThumbS2E12: React.FC = () => {
  const gs = 1.2, px = 560, py = 1700 - 200 * gs;
  return (
    <ThumbFrame theme="teal" title={T12Title} glowY={1450}>
      <Svg>
        <Toilet cx={px} cy={py} s={gs} />
        <ActorSide cx={px} cy={py} s={gs} role="blue" pose={{ ...POSES_SIDE.duduk, head: -4 }} />
        <FlatVirus cx={px - 92 * gs} cy={py + 46 * gs - 30 * gs} r={30 * gs} dim={0.55} />
        <CheckBadge cx={150} cy={1280} s={1.25} />
      </Svg>
    </ThumbFrame>
  );
};
