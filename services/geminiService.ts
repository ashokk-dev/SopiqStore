
import { GoogleGenAI, Type } from "@google/genai";
import { AIContentResult } from "../types";

export const generateProductContent = async (prompt: string): Promise<AIContentResult> => {
  try {
    // Read API Key from LocalStorage to support browser-based configuration
    const apiKey = localStorage.getItem('gemini_api_key') || '';
    
    if (!apiKey) {
       console.warn("Gemini API Key missing");
       throw new Error("API Key missing. Please go to Admin > Settings to configure.");
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Generate marketing content for a POD (Print on Demand) product based on this concept: "${prompt}".
      I need a catchy title, a persuasive description (approx 30-50 words), and a list of 5 relevant tags for SEO.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          }
        }
      }
    });

    if (response.text) {
        return JSON.parse(response.text) as AIContentResult;
    }
    throw new Error("No text returned from model");

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to generate content. Please check your API key in Settings.");
  }
};
