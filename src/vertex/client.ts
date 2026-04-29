import { GoogleGenAI } from "@google/genai";
import { ImageData } from "../utils/file_system.js";

export interface GenerateOptions {
  model?: string;
  systemInstruction?: string;
  images?: ImageData[];
}

export class VertexClient {
  private ai: GoogleGenAI;

  constructor(projectId: string, location: string = "global") {
    this.ai = new GoogleGenAI({ vertexai: true, project: projectId, location });
  }

  async generateContent(prompt: string, options: GenerateOptions = {}) {
    const modelName = options.model || "gemini-3.1-pro-preview";
    
    // Prepare contents
    const parts: any[] = [{ text: prompt }];

    if (options.images && options.images.length > 0) {
      for (const img of options.images) {
        parts.push({
          inlineData: {
            mimeType: img.mimeType,
            data: img.base64
          }
        });
      }
    }

    // Call API
    const response = await this.ai.models.generateContent({
      model: modelName,
      contents: parts,
      config: {
        systemInstruction: options.systemInstruction ? {
          role: "system",
          parts: [{ text: options.systemInstruction }]
        } : undefined
      }
    });

    return response.text || "No response generated.";
  }
}
