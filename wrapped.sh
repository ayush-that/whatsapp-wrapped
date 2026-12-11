#!/bin/zsh
# Builds whatsapp-wrapped.mp4 from this repo. Needs NACE_API_KEY. Use run.sh for the one-line setup.
set -e
cd "$(dirname "$0")"
PY=(uv run -q --with pillow --with numpy python)
$PY classify.py
$PY export_stats.py
(cd video && { [ -e node_modules ] || npm install --silent; } && npx --yes remotion render src/index.ts Wrapped out/silent.mp4 --codec h264 --crf 16 --pixel-format yuv420p --log=error)
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 video/out/silent.mp4)
$PY music.py "$D" music.wav
ffmpeg -loglevel error -y -i video/out/silent.mp4 -i music.wav -map 0:v -map 1:a -c:v copy -af "lowpass=f=9000" -c:a aac -b:a 192k -shortest -movflags +faststart whatsapp-wrapped.mp4
echo "Done: $(pwd)/whatsapp-wrapped.mp4"
