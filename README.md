# agent-media

CLI toolkit for AI agent media generation — images, video, and audio via a clean adapter interface.

Built for use inside Claude Code and other AI agent workflows. Generate images with Imagen/DALL-E, video with Veo, and audio with OpenAI TTS — all from a single CLI with cost estimation, async job management, and JSON output.

## Install

```bash
npm install -g @sloosmore/agent-media
```

Or run directly with npx:

```bash
npx @sloosmore/agent-media image "sunset over mountains" --output sunset.png
```

## Quick Start

```bash
# Generate an image
agent-media image "a friendly animated orange character, bright smile, 9:16 aspect ratio" --output char.png

# Generate audio (text-to-speech)
agent-media audio "Hello! I bring vitamin C every day." --output dialogue.mp3

# Start video generation (async — returns immediately with a job ID)
agent-media video "orange character gestures enthusiastically" --aspect-ratio 9:16 --start

# Check video status
agent-media video --check <jobId>

# Download when complete
agent-media video --download <jobId> --output clip.mp4
```

## Commands

### `image <prompt>`

Generate images via Imagen 3 (Google) or DALL-E 3 (OpenAI).

```bash
agent-media image "prompt"                       # Auto-named output
agent-media image "prompt" --output hero.png     # Specific path
agent-media image "prompt" --count 4             # Multiple images
agent-media image "prompt" --size 1024x1792      # Portrait (9:16)
agent-media image "prompt" --quality hd          # Higher quality
agent-media image "prompt" --dry-run             # Estimate cost only
```

### `image-bulk [prompts...]`

Generate images from multiple prompts in parallel. Accepts CLI args, JSONL files, text files, or JSON arrays.

```bash
agent-media image-bulk "prompt 1" "prompt 2" -o ./images
agent-media image-bulk prompts.jsonl --adapter gemini --dry-run
```

### `audio <text>`

Text-to-speech via OpenAI TTS.

```bash
agent-media audio "text to speak"               # Auto-named output
agent-media audio "text" --voice nova           # Different voice
agent-media audio "text" --speed 1.2            # Faster speech
```

Voices: `alloy` (default), `echo`, `fable`, `onyx`, `nova`, `shimmer`

### `video [prompt]`

Generate video via Google Veo (async — takes 1-5 minutes).

```bash
# Start generation
agent-media video "a cat playing piano" --start --json
# → {"jobId": "abc123", "checkCommand": "agent-media video --check abc123"}

# Check status
agent-media video --check abc123

# Download when complete
agent-media video --download abc123 --output cat.mp4

# List all jobs
agent-media video --jobs
```

**Warning:** Video URLs expire after 48 hours — download promptly.

### `list` / `capabilities`

```bash
agent-media list                      # List available adapters
agent-media capabilities google       # Show adapter pricing + capabilities
agent-media capabilities openai
```

## Adapter Architecture

All providers implement the same `MediaAdapter` interface. Swap providers without changing agent code:

```typescript
interface MediaAdapter {
  capabilities: AdapterCapabilities;
  generateImage(prompt: string, options?: ImageOptions): Promise<GeneratedImage[]>;
  generateAudio?(text: string, options?: AudioOptions): Promise<GeneratedAudio>;
  startVideo?(prompt: string, options?: VideoOptions): Promise<VideoJob>;
  pollVideo?(jobId: string): Promise<VideoJob>;
  estimateCost(modality: Modality, options: object): CostEstimate;
}
```

Current adapters:
| Adapter | Image | Video | Audio |
|---------|-------|-------|-------|
| `google` (default for video) | ✅ Imagen 3 | ✅ Veo 3.1 Fast | — |
| `openai` (default for image/audio) | ✅ DALL-E 3 | — | ✅ TTS-1 |
| `gemini` | ✅ Imagen 3 | — | — |

## Cost Safety

Every command supports `--dry-run` and `--max-cost`:

```bash
# Preview cost
agent-media image "cat" --count 10 --dry-run
# → Estimated: 10 images @ $0.04 = $0.40

agent-media video "waves" --dry-run
# → Estimated: 5s video @ $0.35/s = $1.75

# Abort if cost exceeds limit
agent-media video "waves" --max-cost 2.00
```

## Environment Variables

```bash
OPENAI_API_KEY=...    # Required for image (DALL-E) and audio
GOOGLE_API_KEY=...    # Required for video (Veo) — also accepts GEMINI_API_KEY
```

## Background Agent Pattern

Video generation is async. In Claude Code, spawn a background agent to poll for completion:

```
1. agent-media video "your prompt" --start --json
   → Returns jobId immediately

2. Spawn background agent:
   "Poll job {jobId} every 30s with `agent-media video --check {jobId} --json`.
    When status is 'completed', download with `agent-media video --download {jobId} --output video.mp4`."

3. Continue other work while video renders
```

## Approximate Pricing

| Modality | Provider | Cost |
|----------|----------|------|
| Image | Imagen 3 (google) | ~$0.04/image |
| Image | DALL-E 3 (openai) | ~$0.04–$0.12/image |
| Video | Veo 3.1 Fast | ~$0.35/second |
| Audio | TTS-1 (openai) | ~$0.015/1K chars |

## License

MIT
