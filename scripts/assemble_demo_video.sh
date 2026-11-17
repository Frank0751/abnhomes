#!/bin/bash
# Assemble the ABN Homes demo video: webm segments + PNG cards -> one MP4.
set -e
W=/home/z/my-project/scripts/video_work
OUT=/home/z/my-project/download/ABN_Homes_App_Demo.mp4

# 1. normalize segments: h264 / yuv420p / 30fps / 1280x720
for i in 1 2 3 4 5; do
  ffmpeg -y -loglevel error -i "$W/seg$i.webm" -vf "scale=1280:720" \
    -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -r 30 -an "$W/seg$i.mp4"
done

# 2. cards: 3.5s each with gentle fade in/out
for c in card_intro card_c1 card_c2 card_c3 card_c4 card_c5 card_outro; do
  ffmpeg -y -loglevel error -loop 1 -i "$W/$c.png" -t 3.5 -r 30 \
    -vf "scale=1280:720,fade=t=in:st=0:d=0.4,fade=t=out:st=3.1:d=0.4" \
    -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -an "$W/$c.mp4"
done

# 3. concat in narrative order
cat > "$W/list.txt" <<EOF
file 'card_intro.mp4'
file 'card_c1.mp4'
file 'seg1.mp4'
file 'card_c2.mp4'
file 'seg2.mp4'
file 'card_c3.mp4'
file 'seg3.mp4'
file 'card_c4.mp4'
file 'seg4.mp4'
file 'card_c5.mp4'
file 'seg5.mp4'
file 'card_outro.mp4'
EOF
ffmpeg -y -loglevel error -f concat -safe 0 -i "$W/list.txt" -c copy "$W/concat.mp4"

# 4. final pass: fade in/out + faststart for streaming
DUR=$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$W/concat.mp4")
FADE_OUT=$(python3 -c "print(max(0, float('$DUR') - 1.0))")
ffmpeg -y -loglevel error -i "$W/concat.mp4" \
  -vf "fade=t=in:st=0:d=0.6,fade=t=out:st=${FADE_OUT}:d=1.0" \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart -an "$OUT"

echo "DURATION: $DUR"
ls -lh "$OUT"
