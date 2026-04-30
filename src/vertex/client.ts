import { GoogleGenAI } from "@google/genai";
import { GoogleAuth } from "google-auth-library";
import { ImageData } from "../utils/file_system.js";

export interface GenerateOptions {
  model?: string;
  systemInstruction?: string;
  images?: ImageData[];
}

export class VertexClient {
  private ai: GoogleGenAI | null = null;
  private projectId: string | undefined;
  private location: string;

  constructor(projectId?: string, location: string = "global") {
    this.projectId = projectId;
    this.location = location;
  }

  /**
   * Initializes the GoogleGenAI client by discovering the project ID if not provided.
   */
  private async ensureInitialized() {
    if (this.ai) return;

    let finalProjectId = this.projectId;

    if (!finalProjectId) {
      try {
        const auth = new GoogleAuth({
          scopes: ["https://www.googleapis.com/auth/cloud-platform"],
        });
        finalProjectId = await auth.getProjectId();
        console.error(`[Vertex AI] Auto-discovered Project ID: ${finalProjectId}`);
      } catch (error: any) {
        throw new Error(
          `Could not discover Google Cloud Project ID. Please run 'gcloud auth application-default login' or provide GOOGLE_CLOUD_PROJECT_ID environment variable. Details: ${error.message}`
        );
      }
    }

    this.ai = new GoogleGenAI({ 
      vertexai: true, 
      project: finalProjectId, 
      location: this.location 
    });
  }

  async generateContent(prompt: string, options: GenerateOptions = {}) {
    await this.ensureInitialized();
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
    const response = await this.ai!.models.generateContent({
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
