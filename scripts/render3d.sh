#!/bin/bash
# Render versi objek 3D dari episode yang sudah ada, tanpa mengubah kode episode dan tanpa menimpa hasil flat.
# usage: bash scripts/render3d.sh S2E10 [komposisi]     (default komposisi = <KODE>Full; dari root repo; bisa dilanjut)
# hasil: out/<KODE>-3d.mp4 (potongan di out/<KODE>-3d/). Untuk render bersih, hapus out/<KODE>-3d dan out/bundle3d dulu.
set -e
cd "$(dirname "$0")/.."
K=${1:?isi kode episode, mis. S2E10}; COMP=${2:-${K}Full}; k=$(echo "$K" | tr 'A-Z' 'a-z')
D=out/$K-3d; LOG=$D/render.log; mkdir -p "$D"
BR=${BROWSER:+--browser-executable=$BROWSER}
VO=public/vo/$K.mp3
if [ -f "src/$k/segments.json" ]; then node scripts/retime.mjs build "$K" >> "$LOG" 2>&1; VO=out/$K/vo_synced.wav; fi
[ -f "$VO" ] || { echo "suara tidak ada: $VO"; exit 1; }
[ -d out/bundle3d ] || OBJEK=3d npx remotion bundle src/index.ts --out-dir=out/bundle3d >> "$LOG" 2>&1
TOTAL=$(npx remotion compositions out/bundle3d $BR 2>/dev/null | awk -v c="$COMP" '$1==c{print $4}')
[ -n "$TOTAL" ] || { echo "komposisi $COMP tidak ditemukan"; exit 1; }
CH=450; i=0; : > "$D/list.txt"
for ((a=0; a<TOTAL; a+=CH)); do
  b=$((a+CH-1)); [ $b -ge $((TOTAL-1)) ] && b=$((TOTAL-1))
  f=$D/c$i.mp4
  if [ ! -s "$f" ]; then
    npx remotion render out/bundle3d "$COMP" "$f.tmp.mp4" --frames=$a-$b --concurrency=2 --crf=18 --muted --log=error $BR >> "$LOG" 2>&1
    mv "$f.tmp.mp4" "$f"
  fi
  echo "file 'c$i.mp4'" >> "$D/list.txt"; i=$((i+1))
done
ffmpeg -y -loglevel error -f concat -safe 0 -i "$D/list.txt" -c copy "$D/all.mp4"
ffmpeg -y -loglevel error -i "$D/all.mp4" -i "$VO" -filter_complex "[1:a]loudnorm=I=-14:TP=-1.5:LRA=7,apad[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -shortest "out/$K-3d.mp4"
echo "selesai: out/$K-3d.mp4"
