#!/usr/bin/env node

import "dotenv/config";
import { Command } from "commander";
import {
  imageCommand,
  audioCommand,
  videoCommand,
  listCommand,
  capabilitiesCommand,
  bulkImageCommand,
} from "./commands/index.js";
import { EXIT_CODES } from "./config.js";

// Import adapters to register them
import "./adapters/index.js";

/**
 * Wrap async command handlers with proper error handling
 */
function wrapCommand<T extends unknown[]>(
  fn: (...args: T) => Promise<void>
): (...args: T) => void {
  return (...args: T) => {
    fn(...args).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Error: ${message}`);
      process.exit(EXIT_CODES.COMPLETE_FAILURE);
    });
  };
}

const program = new Command();

program
  .name("agent-media")
  .description(
    "CLI for generating media (images, video, audio) in agent workflows"
  )
  .version("0.1.0");

// === Image Generation ===

program
  .command("image <prompt>")
  .description("Generate an image from a text prompt")
  .option("-a, --adapter <name>", "Media adapter (default: gemini)")
  .option("-s, --size <size>", "Image size (default: 1024x1024)")
  .option("-n, --count <n>", "Number of images", (v) => {
    const n = parseInt(v, 10);
    if (isNaN(n) || n < 1) throw new Error("Count must be a positive number");
    return n;
  })
  .option("-q, --quality <quality>", "Quality: standard or hd")
  .option("--style <style>", "Style: natural or vivid")
  .option("-o, --output <path>", "Output file or directory")
  .option("--dry-run", "Show cost estimate without generating")
  .option("--max-cost <usd>", "Maximum cost in USD", parseFloat)
  .option("--force", "Overwrite existing files")
  .option("--json", "Output as JSON")
  .action(wrapCommand((prompt, options) => imageCommand(prompt, options)));

// === Bulk Image Generation ===

program
  .command("image-bulk [prompts...]")
  .description(
    `Generate images from multiple prompts in parallel

INPUT FORMATS
─────────────
1. CLI Arguments (simplest):
   image-bulk "a red circle" "a blue square" "a green triangle"

2. JSONL File (recommended for automation):
   image-bulk prompts.jsonl

   File format - one JSON object per line:
   {"prompt": "a red circle"}
   {"prompt": "a blue square", "size": "512x512"}
   {"prompt": "a green triangle", "quality": "hd"}

3. Text File (simple prompts only):
   image-bulk prompts.txt

   File format - one prompt per line:
   a red circle
   a blue square
   # comments start with #

4. JSON Array File:
   image-bulk prompts.json

   File format:
   ["a red circle", "a blue square"]

PROMPT OPTIONS (JSONL/JSON only)
────────────────────────────────
  prompt   (required) The image generation prompt
  size     Image size, e.g. "1024x1024" or "16:9"
  quality  "standard" or "hd"
  style    "natural" or "vivid"
  output   Custom output filename for this image

EXAMPLES
────────
  image-bulk "red circle" "blue square" -o ./images
  image-bulk prompts.jsonl --adapter gemini --dry-run
  image-bulk prompts.txt -c 5 --delay 1000`
  )
  .option("-a, --adapter <name>", "Media adapter (default: gemini)")
  .option("-s, --size <size>", "Default image size (default: 1024x1024)")
  .option("-q, --quality <quality>", "Quality: standard or hd")
  .option("--style <style>", "Style: natural or vivid")
  .option("-o, --output <path>", "Output directory for generated images")
  .option("-c, --concurrency <n>", "Number of parallel requests (default: 3)", (v) => {
    const n = parseInt(v, 10);
    if (isNaN(n) || n < 1) throw new Error("Concurrency must be a positive number");
    return n;
  })
  .option("--delay <ms>", "Delay (ms) per worker between requests (use --concurrency 1 for strict rate limiting)", (v) => {
    const n = parseInt(v, 10);
    if (isNaN(n) || n < 0) throw new Error("Delay must be a non-negative number");
    return n;
  })
  .option("--dry-run", "Show cost estimate without generating")
  .option("--max-cost <usd>", "Maximum total cost in USD", parseFloat)
  .option("--force", "Overwrite existing files")
  .option("--json", "Output as JSON")
  .action(wrapCommand((prompts, options) => bulkImageCommand(prompts, options)));

// === Audio Generation (TTS) ===

program
  .command("audio <text>")
  .description("Generate audio from text (text-to-speech)")
  .option("-a, --adapter <name>", "Media adapter (default: openai)")
  .option("-v, --voice <voice>", "Voice to use (default: alloy)")
  .option("-f, --format <format>", "Output format (default: mp3)")
  .option("--speed <speed>", "Speech speed 0.25-4.0", parseFloat)
  .option("-o, --output <path>", "Output file or directory")
  .option("--dry-run", "Show cost estimate without generating")
  .option("--max-cost <usd>", "Maximum cost in USD", parseFloat)
  .option("--force", "Overwrite existing files")
  .option("--json", "Output as JSON")
  .action(wrapCommand((text, options) => audioCommand(text, options)));

// === Video Generation ===

program
  .command("video [prompt]")
  .description("Generate a video from a text prompt (async operation)")
  .option("-a, --adapter <name>", "Media adapter (default: google)")
  .option("-d, --duration <seconds>", "Video duration in seconds", (v) => {
    const n = parseInt(v, 10);
    if (isNaN(n) || n < 1) throw new Error("Duration must be a positive number");
    return n;
  })
  .option("--aspect-ratio <ratio>", "Aspect ratio (e.g., 16:9)")
  .option("-o, --output <path>", "Output file or directory")
  .option("--dry-run", "Show cost estimate without generating")
  .option("--max-cost <usd>", "Maximum cost in USD", parseFloat)
  .option("--start", "Start generation and return job ID (for background agents)")
  .option("--check <jobId>", "Check status of a video job")
  .option("--download <jobId>", "Download a completed video")
  .option("--jobs", "List all video jobs")
  .option("--json", "Output as JSON")
  .action(wrapCommand((prompt, options) => videoCommand(prompt, options)));

// === Utility Commands ===

program
  .command("list")
  .description("List available adapters")
  .option("-m, --modality <type>", "Filter by modality (image, video, audio)")
  .option("--json", "Output as JSON")
  .action(wrapCommand(async (options) => listCommand(options)));

program
  .command("capabilities <adapter>")
  .description("Show capabilities and pricing for an adapter")
  .option("--json", "Output as JSON")
  .action(wrapCommand(async (adapter, options) => capabilitiesCommand(adapter, options)));

program.parse();
