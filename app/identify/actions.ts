"use server";
import { GoogleGenAI } from "@google/genai";

export async function identify(_: string, form: FormData) {
  const file = form.get("image") as File;
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const start = Date.now();
  const res = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL!,
    contents: [
      { inlineData: { mimeType: file.type, data: Buffer.from(await file.arrayBuffer()).toString("base64") } },
      { text: "Car make, model, year range. One line. Say 'unsure' if you can't tell." },
    ],
  });
  return `${res.text} (${Date.now() - start} ms)`;
}