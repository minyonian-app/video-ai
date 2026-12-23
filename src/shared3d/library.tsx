import React from 'react';
import { Sprite } from './Sprite';
import * as L from '../shared/library';

// Pengganti 3D untuk src/shared/library.tsx. Isi file ini = semua isi versi flat (export *), lalu objek di bawah
// menimpanya dengan versi 3D. Nama, props, ukuran, dan titik pusat sama. Yang tidak ditulis di sini tetap flat.
// Warna khusus yang belum punya gambar 3D otomatis memakai versi flat.
export * from '../shared/library';

type P = { cx: number; cy: number; s?: number; rot?: number; op?: number };
type PropsOf<T> = T extends React.FC<infer Q> ? Q : never;
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

// ---------- Biologi ----------
export const TCytoCell: React.FC<P> = (p) => <Sprite name="sel-t" {...p} />;
export const BCell: React.FC<P> = (p) => <Sprite name="sel-b" {...p} />;
export const Antibody: React.FC<PropsOf<typeof L.Antibody>> = ({ color = L.LIB_COL.antibody, ...p }) => {
  if (same(color, L.LIB_COL.antibody)) return <Sprite name="antibodi" {...p} />;
  if (same(color, L.LIB_COL.bcell)) return <Sprite name="antibodi-ungu" {...p} />;
  return <L.Antibody color={color} {...p} />;
};
// len mengubah ukuran seluruh heliks (proporsi tetap), bukan menambah jumlah lilitan.
export const DNAHelix: React.FC<PropsOf<typeof L.DNAHelix>> = (p) => {
  const { len = 300, colorA, colorB, s = 1, ...q } = p;
  return colorA || colorB ? <L.DNAHelix {...p} /> : <Sprite name="dna" s={(s * len) / 300} {...q} />;
};
const ENZ = { rt: 'enzim-rt', integrase: 'enzim-integrase', protease: 'enzim-protease' } as const;
export const Enzyme: React.FC<PropsOf<typeof L.Enzyme>> = ({ kind, ...p }) => <Sprite name={ENZ[kind]} {...p} />;
export const Microbe: React.FC<PropsOf<typeof L.Microbe>> = ({ color, ...p }) => (color && !same(color, '#C7A6E8') ? <L.Microbe color={color} {...p} /> : <Sprite name="kuman" {...p} />);

// ---------- Obat ----------
export const Capsule: React.FC<PropsOf<typeof L.Capsule>> = (p) => {
  const { colorA, colorB, ...q } = p;
  return colorA || colorB ? <L.Capsule {...p} /> : <Sprite name="kapsul" {...q} />;
};
export const Tablet: React.FC<PropsOf<typeof L.Tablet>> = ({ color, ...p }) => (color && !same(color, L.LIB_COL.arvTablet) ? <L.Tablet color={color} {...p} /> : <Sprite name="tablet-arv" {...p} />);
export const TabletPrEP: React.FC<P> = (p) => <Sprite name="tablet-prep" {...p} />;
export const Blister: React.FC<PropsOf<typeof L.Blister>> = ({ taken = 0, ...p }) => <Sprite name="blister" level={Math.ceil(taken) / 6} {...p} />;
export const PillBottle: React.FC<P> = (p) => <Sprite name="botol-obat" {...p} />;
export const Syringe: React.FC<PropsOf<typeof L.Syringe>> = ({ fill = 0.7, ...p }) => <Sprite name="suntik" level={fill} {...p} />;

// ---------- Tes ----------
export const BloodDrop: React.FC<P> = (p) => <Sprite name="tetes-darah" {...p} />;
export const BloodTube: React.FC<PropsOf<typeof L.BloodTube>> = ({ level = 0.65, ...p }) => <Sprite name="tabung-darah" level={level} {...p} />;

// ---------- Analogi ----------
export const Shield: React.FC<PropsOf<typeof L.Shield>> = ({ color = L.LIB_COL.good, ...p }) => {
  if (same(color, L.LIB_COL.good)) return <Sprite name="perisai" {...p} />;
  if (same(color, '#B9C3D0')) return <Sprite name="perisai-abu" {...p} />;
  return <L.Shield color={color} {...p} />;
};
const HEART: Record<string, 'hati' | 'hati-pink' | 'hati-hijau'> = { '#ff6b4d': 'hati', '#ff9ec4': 'hati-pink', '#f4a6c8': 'hati-pink', '#7ed6a8': 'hati-hijau' };
export const Heart: React.FC<PropsOf<typeof L.Heart>> = ({ color = L.LIB_COL.bad, ...p }) => {
  const n = HEART[color.toLowerCase()];
  return n ? <Sprite name={n} {...p} /> : <L.Heart color={color} {...p} />;
};
export const Coin: React.FC<P> = (p) => <Sprite name="koin" {...p} />;
export const Lock: React.FC<PropsOf<typeof L.Lock>> = ({ open = false, color = L.LIB_COL.goodDark, ...p }) => {
  if (same(color, L.LIB_COL.goodDark)) return <Sprite name={open ? 'gembok-buka' : 'gembok'} {...p} />;
  if (same(color, '#9AA9BC')) return <Sprite name={open ? 'gembok-abu-buka' : 'gembok-abu'} {...p} />;
  return <L.Lock open={open} color={color} {...p} />;
};
export const Gear: React.FC<PropsOf<typeof L.Gear>> = ({ rust = 0, ...p }) => <Sprite name="roda-gigi" level={rust} {...p} />;
// Tunas tumbuh dari titik (0,-30) seperti versi flat, digambar di belakang biji.
export const Seed: React.FC<PropsOf<typeof L.Seed>> = ({ cx, cy, s = 1, rot = 0, op = 1, sprout = 0 }) => (
  <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${s})`} opacity={op}>
    {sprout > 0.02 && (
      <g transform={`translate(0 -30) scale(1 ${sprout}) translate(0 30)`}>
        <Sprite name="tunas" cx={0} cy={0} />
      </g>
    )}
    <Sprite name="biji" cx={0} cy={0} />
  </g>
);
// Lensa tetap flat (transparan), isinya virus 3D.
export const BodyLens: React.FC<P> = ({ cx, cy, s = 1, rot = 0, op = 1 }) => (
  <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${s})`} opacity={op}>
    <circle r={40} fill="#fff" opacity={0.28} />
    <Sprite name="virus" cx={0} cy={0} s={0.17} />
  </g>
);
