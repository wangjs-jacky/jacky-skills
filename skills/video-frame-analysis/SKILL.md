---
name: video-frame-analysis
description: Index every decoded video frame by presentation timestamp, inspect motion and visual states, and compare reference and revision footage for shot-by-shot production or verification.
disable-model-invocation: true
---

# Video Frame Analysis

Run `node scripts/index-video.mjs VIDEO NEW_OUTPUT_DIR [COMPARISON]` from this skill directory. Requires Node.js, FFmpeg and FFprobe. A complete run writes a manifest after all requested indexes finish. The JSONL rows preserve the zero-based decoded frame number, native PTS when available, best-effort presentation PTS and elapsed time, plus adjacent grayscale changes across the picture and nine regions. The manifest identifies audio/subtitle streams and their clocks. Comparison rows align elapsed time, so first verify shared offsets, cuts and any retiming. Use the presentation clock and disclose any inferred PTS for variable frame rate. Keep each video hash with the analysis.

Use `node scripts/group-motion.mjs FRAME_INDEX_JSONL MIN_DELTA MAX_GAP_FRAMES [REGION_1_TO_9]` to group adjacent score peaks into candidate events. Keep shot boundaries separate when interpreting each event, and split candidates that contain multiple visible actions. The default score is global. Pass a region number to use that grid cell’s mean score instead, numbered left to right and top to bottom. A small event can rank weakly in the global score. The threshold and gap are review controls. Pixel changes can include cuts, text, grain or background motion.


Use change scores to find candidates, including weak local changes. Grayscale can miss hue-only changes. Inspect actual color frames at candidates, their immediate neighbors, and quiet intervals where a small repeated action might hide. Recover an exact image with `ffmpeg -i VIDEO -map 0:v:0 -vf 'select=eq(n\,FRAME)' -frames:v 1 FRAME.png`. For windows, use `between(n\,FIRST\,LAST)` and `-fps_mode passthrough`. Avoid seeking by rounded seconds for frame evidence.

Bind shot ranges to source frame/PTS. Use existing timed transcript and subtitle cues where available. Align them to the video clock, identify which speech and screen text were verified, and flag music and sound cues that still need listening. When no transcript exists, use an authorized transcription workflow. Distinguish screen typography and burned-in text from speech and container subtitles.

Write a narrative summary covering hook, segments and claims. For each reviewed shot record the required asset, subject, composition and layers, camera, UI states, typography, transitions, audio beats and the evidence frames. Record action as state before → onset → state after, with frame ranges, an adjacent boundary pair and a hold/readability frame where applicable. Distinguish inferred ranges from visually confirmed states.

For a revision, record expected and observed states at aligned frames, the edit to make and the exact frames to verify. List separately the total indexed frames, unique frames visually inspected per source and the chosen ranges. State which shots or intervals need further review. A visual change score or a cut-point check alone cannot verify semantic action or style consistency.
