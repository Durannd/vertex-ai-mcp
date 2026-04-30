import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { VertexClient } from "./vertex/client.js";
import { toolDefinitions, handleToolCall } from "./tools/handlers.js";
import * as os from "os";
import * as path from "path";
import * as fs from "fs";

/**
 * Tries to find the Project ID from various sources:
 * 1. process.env.GOOGLE_CLOUD_PROJECT_ID
 * 2. ~/.vertex-mcp.json
 * 3. Returns undefined (VertexClient will then try ADC)
 */
function getInitialProjectId(): string | undefined {
  if (process.env.GOOGLE_CLOUD_PROJECT_ID) {
    return process.env.GOOGLE_CLOUD_PROJECT_ID;
  }

  try {
    const homeDir = os.homedir();
    const globalConfigPath = path.join(homeDir, ".vertex-mcp.json");
    if (fs.existsSync(globalConfigPath)) {
      const config = JSON.parse(fs.readFileSync(globalConfigPath, "utf-8"));
      return config.GOOGLE_CLOUD_PROJECT_ID;
    }
  } catch (err) {
    console.error("[MCP] Error reading global config or homedir:", err);
  }

  return undefined;
}

const PROJECT_ID = getInitialProjectId();
const LOCATION = process.env.GOOGLE_CLOUD_LOCATION || "global";

const vertex = new VertexClient(PROJECT_ID, LOCATION);

const server = new Server(
  {
    name: "vertex-ai",
    version: "2.1.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: toolDefinitions,
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    return await handleToolCall(request.params.name, request.params.arguments, { vertex });
  } catch (error: any) {
    let errorMessage = error.message;
    
    // Check for authentication specific errors to provide better guidance
    if (errorMessage.includes("Could not discover Google Cloud Project ID") || 
        errorMessage.includes("Application Default Credentials")) {
      errorMessage = `[Authentication Error] ${errorMessage}\n\n` +
        `Tips to fix:\n` +
        `1. Run 'gcloud auth application-default login' in your terminal.\n` +
        `2. Create a global config file at ~/.vertex-mcp.json with {"GOOGLE_CLOUD_PROJECT_ID": "your-id"}\n` +
        `3. Set the GOOGLE_CLOUD_PROJECT_ID environment variable in your MCP client settings.`;
    }

    return {
      content: [
        {
          type: "text",
          text: `Error: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
});

async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Vertex AI MCP Server v2.1 running on stdio");
}

run().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
