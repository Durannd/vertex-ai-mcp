import { VertexClient } from "../vertex/client.js";
import { readDirectoryRecursive, scanImages } from "../utils/file_system.js";
import { discoverWorkspaceContext } from "../utils/skills.js";

export interface ToolHandlerContext {
  vertex: VertexClient;
}

export const toolDefinitions = [
  {
    name: "ask_vertex_agent",
    description: "Send a prompt to the Google Cloud Vertex AI Agent (Gemini) for complex reasoning.",
    inputSchema: {
      type: "object",
      properties: {
        prompt: { type: "string" },
        model: { type: "string", description: "Default: gemini-3.1-pro-preview" },
        skills: { type: "array", items: { type: "string" }, description: "Optional skill names to inject from the local workspace." },
        workspace_root: { type: "string", description: "Path to search for skills/GEMINI.md" }
      },
      required: ["prompt"],
    },
  },
  {
    name: "vertex_analyze_repo",
    description: "Reads a local repository/directory and analyzes its content using Vertex AI.",
    inputSchema: {
      type: "object",
      properties: {
        directory_path: { type: "string", description: "Path to the directory to analyze." },
        prompt: { type: "string", description: "What to do with the repository content?" },
        model: { type: "string" },
        additional_ignore: { type: "array", items: { type: "string" }, description: "Extra patterns to ignore." },
        skills: { type: "array", items: { type: "string" } }
      },
      required: ["directory_path", "prompt"],
    },
  },
  {
    name: "vertex_analyze_ui_screenshots",
    description: "Analyzes a set of images/screenshots in a directory using Vertex AI Multimodal vision.",
    inputSchema: {
      type: "object",
      properties: {
        directory_path: { type: "string", description: "Path to the directory containing images." },
        prompt: { type: "string", description: "What to analyze in the screenshots?" },
        model: { type: "string" }
      },
      required: ["directory_path", "prompt"],
    },
  }
];

export async function handleToolCall(name: string, args: any, context: ToolHandlerContext) {
  const { vertex } = context;

  switch (name) {
    case "ask_vertex_agent": {
      let systemInstruction;
      let prompt = args.prompt;

      if (args.workspace_root) {
        const enrichment = await discoverWorkspaceContext(args.workspace_root, args.skills);
        systemInstruction = enrichment.systemInstruction;
        if (enrichment.additionalContext) {
          prompt = `${enrichment.additionalContext}\n\n${prompt}`;
        }
      }

      const text = await vertex.generateContent(prompt, {
        model: args.model,
        systemInstruction
      });
      return { content: [{ type: "text", text }] };
    }

    case "vertex_analyze_repo": {
      const files = await readDirectoryRecursive(args.directory_path, args.directory_path, args.additional_ignore);
      
      let contextWindow = "The following is the repository content:\n\n";
      for (const file of files) {
        contextWindow += `--- FILE: ${file.path} ---\n${file.content}\n\n`;
      }

      const enrichment = await discoverWorkspaceContext(args.directory_path, args.skills);
      let fullPrompt = `${contextWindow}\n\nUser Question: ${args.prompt}`;
      if (enrichment.additionalContext) {
        fullPrompt = `${enrichment.additionalContext}\n\n${fullPrompt}`;
      }

      const text = await vertex.generateContent(fullPrompt, {
        model: args.model,
        systemInstruction: enrichment.systemInstruction
      });
      return { content: [{ type: "text", text }] };
    }

    case "vertex_analyze_ui_screenshots": {
      const images = await scanImages(args.directory_path);
      if (images.length === 0) {
        return { content: [{ type: "text", text: "No images found in the specified directory." }], isError: true };
      }

      const text = await vertex.generateContent(args.prompt, {
        model: args.model,
        images
      });
      return { content: [{ type: "text", text }] };
    }

    default:
      throw new Error(`Tool not found: ${name}`);
  }
}
