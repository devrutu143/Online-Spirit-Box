
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const fetchSpiritFragments = async (): Promise<string[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "Generate a list of 10 random, cryptic, single-word fragments (1-2 syllables). Words should be atmospheric, dark, or generic. No sentences. No conversation.",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            fragments: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["fragments"]
        },
        temperature: 1.0,
      }
    });

    const data = JSON.parse(response.text);
    return data.fragments || [];
  } catch (error) {
    console.error("Gemini fragment generation failed:", error);
    return [];
  }
};
