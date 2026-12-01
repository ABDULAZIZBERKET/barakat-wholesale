import { apiFetch } from "./api";

export async function translateArToEn(text: string): Promise<string> {
  if (!text || !text.trim()) return "";
  try {
    const res = await apiFetch<{ translatedText: string }>("/api/translate", {
      method: "POST",
      body: JSON.stringify({ text: text.trim(), from: "ar", to: "en" }),
    });
    return res.translatedText || text;
  } catch {
    return text;
  }
}
