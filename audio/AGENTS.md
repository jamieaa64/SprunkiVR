# Encoded music

Each MP3 filename is the SHA-256 of its source WAV. Identical takes share a file. Update WAVs in `public/band` or `public/phase2` first. Run `npm run audio:encode` from the root with FFmpeg and `libmp3lame`. Commit the new encoded files with their sources. Keep an old file if any source still uses its hash.

Follow [production audio](../docs/releases.md#production-audio) and [asset credits](../CREDITS.md). Keep timing and channels aligned. Build, run `npm run test:hosted-build` and `npm run test:releases`, and listen to both phrases in the compiled game. Development playback alone exercises the WAVs.
