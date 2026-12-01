# Verification record

Checked December 1, 2026 on macOS with Node 25.8.1, Playwright 1.65.1 Chromium, pngjs 7.0.0 and FFmpeg/ffprobe 8.1.2. Package dependencies are pinned in the lockfile. Node 22 is the declared minimum and the supplied CI target; that separate Linux/Node 22 CI run has not yet occurred.

## Export kit

Eight tests pass in the source repository and again after installing the skill into an isolated project and copying its ad kit into a separate working directory:

- CLI input/options validation, including rejection of remote HTML inputs.
- Bounded pixel comparison that tolerates tiny raster differences and rejects visible state changes.
- A real encode/decode fixture with optional silent AAC audio.
- The three authored compositions, fixed copy, deterministic seeking, and vertical key-element bounds.
- A held `?t=` preview that does not start playback.
- Remote-resource blocking and rejection of local symlinks that escape the served directory.

The seek check compares the same time before and after a jump elsewhere. Its tolerance is at most 2/255 per channel, with no more than 0.1% of channels changed. The shipped examples recorded zero differences in that check. This checks repeatability within the tested browser/runtime; it is not a promise of identical rasterization on every OS.

## Actual video files

| File | Dimensions | Duration / frames | File bytes |
| --- | --- | --- | --- |
| `stillroom-x-square.mp4` | 1080 × 1080 | 12 seconds / 360 | 7,602,933 |
| `stillroom-meta-feed.mp4` | 1080 × 1350 | 12 seconds / 360 | 6,703,230 |
| `stillroom-meta-vertical.mp4` | 1080 × 1920 | 12 seconds / 360 | 9,372,787 |

All three files passed checks for H.264, `yuv420p`, progressive scan, constant 30 fps, 1:1 sample aspect ratio, expected duration/frame count, fast-start metadata, and absent audio. The separate fixture tests silent AAC-LC stereo at 48 kHz.

Decoded 2-second and 11-second frames were compared with their source PNGs. Mean channel differences ranged from 1.883 to 2.055 on a 0–255 scale; the lossy video is not pixel-identical to the source. Per-file reports, source frames and decoded PNGs are in `exports/`. The verifier uses a mean-error threshold, not perceptual proof that every detail is correct.

Visual review covered the authored comparison and selected-result states in all three shapes, including the decoded final frames and the [layout review panel](../exports/layout-review.png). A storytelling mismatch was corrected before the final export: selecting the warm edit now resolves the hero image fully to that edit. Redundant implementation copy was removed from the creative. The vertical layout's key text and CTA were checked against the documented guide; actual platform overlays still require preview.

## Portable skill

- The skill validator passes, including the YAML metadata.
- All 26 local skill references resolve within the skill directory.
- The 44-file skill contains a self-contained 20-file ad kit. Its exporter, example, tests, lockfile, licenses and platform guide match the root kit's source bytes.
- Skills CLI 1.9.1 discovered and copied the skill into an isolated repository's `.agents/skills` directory. Telemetry was disabled for that check.
- `npm ci` and all eight tests passed from the copied ad kit, independently of the package's original filesystem location. A full 12-second square MP4 was then exported from that installation and passed its metadata and decoded-frame checks.
- An independent reader applied the public skill to a different fictional product brief and produced an appropriate storyboard/export plan without the original chat. This was a planning exercise, not a second completed campaign.
- Public text was scanned for personal filesystem paths, chat/ticket identifiers, credentials and private project context. Downloaded reference-site bundles and private brand assets are excluded.

## Limits

The package was not uploaded to X or Meta, reviewed by either platform, or run as a campaign. Windows/Linux rendering, every browser/GPU, and every account/placement configuration were not tested. The included GitHub Actions workflow is prepared for a future repository push, not reported as a completed run.

The original neutral artwork and system-font example are suitable for a reproducible local exercise. For a real product, supply authorized fonts/assets and verify their rendering in the export environment. The agent still needs accurate product facts and creative review. The kit does not automatically ingest arbitrary websites or convert any existing deck directly into an ad.

Platform facts and the source-access limits are recorded separately in [platform-export.md](platform-export.md).
