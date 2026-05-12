import OpenAI from "openai";

export function getLLM(): OpenAI {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) {
    throw new Error("LLM_API_KEY is not set in environment");
  }
  const baseURL = process.env.LLM_BASE_URL || "https://api.moonshot.ai/v1";
  return new OpenAI({ apiKey, baseURL });
}

export const LLM_MODEL = process.env.LLM_MODEL || "kimi-k2-0905-preview";
