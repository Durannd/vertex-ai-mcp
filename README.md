# Vertex AI MCP Server 🚀

A lightweight, robust Model Context Protocol (MCP) server that connects your favorite AI-powered IDEs and agents (like Cursor, Claude Desktop, Antigravity) directly to **Google Cloud Vertex AI**. 

By running this server locally, you can securely route massive LLM workloads (like codebase analysis) to your Google Cloud environment, leveraging your Enterprise Cloud Credits instead of personal API keys.

---

## ✨ Features

- **Zero-Token Offloading:** Offload heavy reasoning and codebase analysis from your local IDE agent to Google Cloud. The server reads your files locally and sends them directly to Vertex AI, preserving your local tool limits.
- **Enterprise-Ready Auth:** Uses Application Default Credentials (ADC) via `gcloud`. No hardcoded JSON keys required.
- **Massive Context:** Leverage Gemini 3.1 Pro's 2M+ token context window by analyzing entire repositories in one go.
- **Multimodal Support:** Native support for UI/UX analysis using screenshots and images.
- **Auto-Discovery of Skills:** Automatically injects local `GEMINI.md` system instructions and specialized skills from your `.agents/skills` folder.
- **Protocol Compliant:** Fully implements the MCP `StdioServerTransport`.

---

## 🛠️ Prerequisites

1. **Node.js** (v18 or higher)
2. **Google Cloud CLI** (`gcloud`) installed on your machine.
3. A Google Cloud Project with the **Vertex AI API** enabled.

---

## 🚀 Installation & Setup

### 1. Authenticate with Google Cloud
Ensure your local environment is authenticated with a user or service account that has the `Vertex AI User` role in your GCP project. Run the following command in your terminal:
```bash
gcloud auth application-default login
```

### 2. Install and Build
Clone the repository and install dependencies:
```bash
npm install
npm run build
```
This will compile the TypeScript code into the `dist/` folder.

---

## ⚙️ Configuration

To add this server to your MCP Client (Cursor, Claude Desktop, Antigravity, etc.), configure it to run the compiled Node.js script. You must provide your Google Cloud Project ID and Location.

### Example: `mcp_config.json` (Claude Desktop / Antigravity)
```json
{
  "mcpServers": {
    "vertex-ai": {
      "command": "node",
      "args": [
        "C:\\path\\to\\vertex-ai-mcp\\dist\\index.js"
      ],
      "env": {
        "GOOGLE_CLOUD_PROJECT_ID": "your-gcp-project-id",
        "GOOGLE_CLOUD_LOCATION": "global" 
      }
    }
  }
}
```

---

## 🐳 Docker Support

If you prefer to run the server in a containerized environment, you can use the provided `Dockerfile`. 

### 1. Build the image
```bash
docker build -t vertex-ai-mcp .
```

### 2. Run with GCP Credentials
To allow the container to access your Google Cloud credentials, mount your local ADC folder as a volume:

**Windows (PowerShell):**
```bash
docker run -i --rm `
  -v "${env:APPDATA}\gcloud:/.config/gcloud" `
  -e GOOGLE_APPLICATION_CREDENTIALS="/.config/gcloud/application_default_credentials.json" `
  -e GOOGLE_CLOUD_PROJECT_ID="your-project-id" `
  vertex-ai-mcp
```

**Linux/macOS:**
```bash
docker run -i --rm \
  -v "$HOME/.config/gcloud:/.config/gcloud" \
  -e GOOGLE_APPLICATION_CREDENTIALS="/.config/gcloud/application_default_credentials.json" \
  -e GOOGLE_CLOUD_PROJECT_ID="your-project-id" \
  vertex-ai-mcp
```

---

## 🛠️ Available Tools

### `vertex_analyze_repo`
Analyzes an entire local repository or directory.
- **Parameters:**
  - `directory_path` (string): Absolute path to the directory.
  - `prompt` (string): Instructions (e.g., "Find all security vulnerabilities").
  - `skills` (string[], optional): Names of skills to look for in `.agents/skills/`.

### `vertex_analyze_ui_screenshots`
Analyzes visual elements in a directory containing screenshots.
- **Parameters:**
  - `directory_path` (string): Path containing `.png`, `.jpg`, or `.webp` files.
  - `prompt` (string): Visual analysis instructions.

### `ask_vertex_agent`
Sends a direct prompt to Vertex AI with optional local skill injection.
- **Parameters:**
  - `prompt` (string): The text prompt.
  - `workspace_root` (string, optional): Path to find `GEMINI.md`.

---

## 🤝 Contributing

This project is open-source and contributions are welcome! 
Check out our [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
