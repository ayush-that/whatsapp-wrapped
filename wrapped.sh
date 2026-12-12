#!/bin/zsh
# Builds whatsapp-wrapped.mp4 from this repo. Needs NACE_API_KEY. Use run.sh for the one-line setup.
set -e
cd "$(dirname "$0")"
PY=(uv run -q --with pillow --with numpy python)
if [[ ${1:-} != --render-only ]]; then
  $PY classify.py
  $PY export_stats.py
fi
unset NACE_API_KEY
$PY foil.py
uv run -q --with numpy --with scipy python music.py
(cd video && { [ -e node_modules ] || npm install --silent; } && npx --yes remotion render src/index.ts Wrapped out/silent.mp4 --codec h264 --crf 15 --pixel-format yuv420p --log=error)
ffmpeg -loglevel error -y -i video/out/silent.mp4 -i music.wav -map 0:v -map 1:a -c:v copy -af volume=-2.6dB -c:a aac -b:a 256k -movflags +faststart whatsapp-wrapped.mp4
echo "Done: $(pwd)/whatsapp-wrapped.mp4"
