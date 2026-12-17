// hello.ts
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: "AIzaSyAZbP7adh3t-tfZGAiXhB6Bvlh1FgFvFQ0" });

async function main() {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite",
    contents: "Say hello in one sentence.",
  });
  console.log(response.text);
}

main();