import React from 'react';
import { Sprite } from './Sprite';
import * as S from '../shared/shapes';

// Pengganti 3D untuk src/shared/shapes.tsx. Isi file ini = semua isi versi flat (export *), lalu objek di bawah
// menimpanya dengan versi 3D. Props, ukuran, dan titik pusat sama. Star, Figure, dan SHAPE_COL tetap flat.
export * from '../shared/shapes';

type PropsOf<T> = T extends React.FC<infer Q> ? Q : never;
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export const FlatVirus: React.FC<PropsOf<typeof S.FlatVirus>> = (p) => {
  const { cx, cy, r, color = S.SHAPE_COL.virion, dim = 1, rot = 0 } = p;
  if (same(color, S.SHAPE_COL.virion)) return <Sprite name="virus" cx={cx} cy={cy} s={r / 100} rot={rot} op={dim} />;
  if (same(color, '#8E9AAF')) return <Sprite name="virus-abu" cx={cx} cy={cy} s={r / 100} rot={rot} op={dim} />;
  return <S.FlatVirus {...p} />;
};

export const FlatCell: React.FC<PropsOf<typeof S.FlatCell>> = (p) => {
  const { cx, cy, r, color, op = 1, rec = 0 } = p;
  if (same(color, S.SHAPE_COL.cd4)) return <Sprite name="sel-cd4" cx={cx} cy={cy} s={r / 100} op={op} level={rec} />;
  if (same(color, '#B9C3D0') && rec <= 0.01) return <Sprite name="sel-abu" cx={cx} cy={cy} s={r / 100} op={op} />;
  return <S.FlatCell {...p} />;
};
