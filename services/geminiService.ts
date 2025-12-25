
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { Script } from "../types";

export const generateStoryScript = async (prompt: string): Promise<Script> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          scenes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER },
                description: { type: Type.STRING },
                visualPrompt: { type: Type.STRING },
                dialogue: { type: Type.STRING },
              },
              required: ["id", "description", "visualPrompt"],
            }
          },
          moral: { type: Type.STRING }
        },
        required: ["title", "scenes", "moral"]
      }
    }
  });

  return JSON.parse(response.text);
};

export const generateVeoVideo = async (
  prompt: string, 
  imageUri?: string,
  onStatusUpdate?: (status: string) => void
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const payload: any = {
    model: 'veo-3.1-fast-generate-preview',
    prompt: prompt,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '16:9'
    }
  };

  if (imageUri) {
    // Extract base64 data and mime type from data URI
    const match = imageUri.match(/^data:(image\/\w+);base64,(.+)$/);
    if (match) {
      payload.image = {
        imageBytes: match[2],
        mimeType: match[1]
      };
    }
  }

  onStatusUpdate?.("Starting video generation process...");
  let operation = await ai.models.generateVideos(payload);

  while (!operation.done) {
    onStatusUpdate?.("Veo is dreaming... Rendering frames... (this takes ~60-90s)");
    await new Promise(resolve => setTimeout(resolve, 10000));
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  if (operation.error) {
    throw new Error(operation.error.message || "Video generation failed");
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) throw new Error("No download link received");

  // Fetch the MP4 bytes
  const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};
