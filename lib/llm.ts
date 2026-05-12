import OpenAI from "openai";

export function getLLM(): OpenAI {
  const apiKey = process.env.KIMI_API_KEY;
  if (!apiKey) {
    throw new Error("KIMI_API_KEY is not set in environment");
  }
  const baseURL = process.env.KIMI_BASE_URL || "https://api.moonshot.ai/v1";
  return new OpenAI({ apiKey, baseURL });
}

export const KIMI_MODEL = process.env.KIMI_MODEL || "kimi-k2-0905-preview";
