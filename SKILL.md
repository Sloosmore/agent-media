---
name: agent-media
description: Generate media (images, video, audio). Use for creating visual content, video clips, and text-to-speech.
allowed-tools: Bash(agent-media:*)
---

# Media Generation with agent-media

Generate images, video, and audio from text prompts using AI models (Imagen 3, Veo 3.1 Fast, OpenAI TTS).

## Quick Start

```bash
# Generate an image
agent-media image "mountain landscape at sunset" --output mountain.png

# Generate audio (text-to-speech)
agent-media audio "Hello, welcome to my blog" --output intro.mp3

# Start video generation (async)
agent-media video "waves crashing on a beach" --start
```

## Image Generation

```bash
agent-media image "prompt"                       # Auto-named output
agent-media image "prompt" --output hero.png     # Specific path
agent-media image "prompt" --count 4             # Multiple images
agent-media image "prompt" --size 1024x1792      # Custom size (portrait)
agent-media image "prompt" --quality hd          # Higher quality
agent-media image "prompt" --dry-run             # Estimate cost only
```

**Options:**
- `--size`: 1024x1024 (default), 1024x1792, 1792x1024
- `--count`: Number of images
- `--quality`: standard (default) or hd
- `--style`: natural or vivid
- `--max-cost`: Abort if estimated cost exceeds this (default: $1)

## Audio Generation (TTS)

```bash
agent-media audio "text to speak"                # Auto-named output
agent-media audio "text" --output intro.mp3      # Specific path
agent-media audio "text" --voice nova            # Different voice
agent-media audio "text" --format wav            # Different format
agent-media audio "text" --speed 1.2             # Faster speech
```

**Options:**
- `--voice`: alloy (default), echo, fable, onyx, nova, shimmer
- `--format`: mp3 (default), wav, opus, aac, flac
- `--speed`: 0.25 to 4.0 (default: 1.0)

## Video Generation

Video generation is **asynchronous** - it takes 1-5 minutes. Use background agents.

```bash
# Start generation (returns immediately with job ID)
agent-media video "a cat playing piano" --start
# → {"jobId": "abc123", ...}

# Check status
agent-media video --check abc123

# Download when complete
agent-media video --download abc123 --output cat.mp4

# List all jobs
agent-media video --jobs
```

**Warning:** Video URLs expire after 48 hours. Download promptly!

### Background Agent Pattern

For video generation, spawn a background agent to wait for completion:

```
1. Run: agent-media video "prompt" --start --json
2. Spawn background agent with prompt:
   "Poll video job {jobId} every 30 seconds using `agent-media video --check {jobId} --json`.
    When status is 'completed', download with `agent-media video --download {jobId} --output video.mp4`.
    Report the final file path when done."
3. Continue with other work while video generates
```

## Cost Safety

Always estimate costs before expensive operations:

```bash
# Check cost before generating
agent-media image "cat" --count 10 --dry-run
# → Estimated: 10 images @ $0.04 = $0.40

agent-media video "waves" --dry-run
# → Estimated: 5s video @ $0.35/s = $1.75

# Set cost limit
agent-media video "waves" --max-cost 2.00
```

**Approximate Pricing:**
- Images: $0.04-0.12 per image
- Video: $0.35 per second (Veo 3.1 Fast)
- Audio: $0.015 per 1K characters

## Utility Commands

```bash
# List available adapters
agent-media list

# Show adapter capabilities and pricing
agent-media capabilities google
agent-media capabilities openai
```

## Environment Variables

```bash
OPENAI_API_KEY=...    # Required for image (DALL-E) and audio (TTS)
GOOGLE_API_KEY=...    # Required for video (Veo) — also accepts GEMINI_API_KEY
```
