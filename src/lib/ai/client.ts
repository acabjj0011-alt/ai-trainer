import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) {
    return fenceMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export async function generateAiJson<T>(params: {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxOutputTokens?: number;
}): Promise<T> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();

  if (!geminiKey && !groqKey) {
    throw new Error(
      "Не настроен ни один AI-провайдер (добавьте GEMINI_API_KEY или GROQ_API_KEY)."
    );
  }

  let lastError: unknown = null;

  if (geminiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
      const response = await ai.models.generateContent({
        model,
        contents: params.userPrompt,
        config: {
          systemInstruction: params.systemPrompt,
          temperature: params.temperature ?? 0.4,
          maxOutputTokens: params.maxOutputTokens ?? 1800,
          responseMimeType: "application/json",
        },
      });
      const text = response.text?.trim();
      if (text) {
        return JSON.parse(extractJsonString(text)) as T;
      }
      throw new Error("Gemini вернул пустой ответ.");
    } catch (err) {
      lastError = err;
      console.error("Gemini JSON generation error:", err);
    }
  }

  if (groqKey) {
    try {
      const groq = new Groq({ apiKey: groqKey });
      const completion = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: params.systemPrompt },
          { role: "user", content: params.userPrompt },
        ],
        temperature: params.temperature ?? 0.4,
        max_tokens: params.maxOutputTokens ?? 1800,
        response_format: { type: "json_object" },
      });
      const text = completion.choices[0]?.message?.content?.trim();
      if (text) {
        return JSON.parse(extractJsonString(text)) as T;
      }
      throw new Error("Groq вернул пустой ответ.");
    } catch (err) {
      lastError = err;
      console.error("Groq JSON generation error:", err);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Не удалось получить ответ от AI-провайдера.");
}

export async function transcribeAudioWithGemini(params: {
  base64Audio: string;
  mimeType: string;
}): Promise<string> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (!geminiKey) {
    throw new Error("Для распознавания голосовых сообщений нужен GEMINI_API_KEY.");
  }

  const ai = new GoogleGenAI({ apiKey: geminiKey });
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType: params.mimeType,
              data: params.base64Audio,
            },
          },
          {
            text: "Расшифруй это голосовое сообщение дословно на языке оригинала (обычно русский). Верни только текст расшифровки без комментариев.",
          },
        ],
      },
    ],
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error("Не удалось распознать голосовое сообщение.");
  }
  return text;
}
