import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { VertexClient } from "./vertex/client.js";
import { toolDefinitions, handleToolCall } from "./tools/handlers.js";
import * as dotenv from "dotenv";

dotenv.config();

const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT_ID;
const LOCATION = process.env.GOOGLE_CLOUD_LOCATION || "global";

if (!PROJECT_ID) {
  console.error("Warning: GOOGLE_CLOUD_PROJECT_ID is not configured. Some tools will fail.");
}

const vertex = PROJECT_ID ? new VertexClient(PROJECT_ID, LOCATION) : null;

const server = new Server(
  {
    name: "vertex-ai-mcp",
    version: "2.0.0",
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
  if (!vertex) {
    return {
      content: [{ type: "text", text: "Error: GOOGLE_CLOUD_PROJECT_ID is not configured." }],
      isError: true,
    };
  }

  try {
    return await handleToolCall(request.params.name, request.params.arguments, { vertex });
  } catch (error: any) {
    return {
      content: [
        {
          type: "text",
          text: `Error: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Vertex AI MCP Server v2.0 running on stdio");
}

run().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
