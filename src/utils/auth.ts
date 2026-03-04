/**
 * Authentication utilities for media adapters
 */

/**
 * Get Google API key from environment
 * Supports both GOOGLE_API_KEY and GEMINI_API_KEY
 */
export function getGoogleApiKey(): string {
  const key = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error(
      "GOOGLE_API_KEY or GEMINI_API_KEY environment variable not set"
    );
  }
  return key;
}

/**
 * Get OpenAI API key from environment
 */
export function getOpenAIApiKey(): string {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    throw new Error("OPENAI_API_KEY environment variable not set");
  }
  return key;
}
