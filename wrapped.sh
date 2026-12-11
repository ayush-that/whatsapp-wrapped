#!/bin/zsh
# WhatsApp Wrapped with Drex. Usage: NACE_API_KEY=... ./wrapped.sh
# Needs macOS WhatsApp desktop (local chat store), python3 + Pillow, uv (for numpy), ffmpeg, Node 20+. Only messages you sent this year are analyzed.
set -e
cd "$(dirname "$0")"
python3 classify.py
python3 export_stats.py
(cd video && { [ -d node_modules ] || npm install; } && npx remotion render src/index.ts Wrapped out/silent.mp4 --codec h264 --crf 16 --pixel-format yuv420p)
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 video/out/silent.mp4)
uv run -q --with numpy python music.py "$D" music.wav
ffmpeg -loglevel error -y -i video/out/silent.mp4 -i music.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart whatsapp-wrapped.mp4
echo "Done: whatsapp-wrapped.mp4"
