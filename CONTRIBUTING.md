# Contributing to Vertex AI MCP Server 🤝

Thank you for your interest in improving the Vertex AI MCP Server! This project aims to provide the best possible bridge between local IDEs and Google Cloud's generative AI power.

## How to Contribute

1. **Fork the Repository**: Create your own copy of the project.
2. **Create a Feature Branch**: `git checkout -b feature/amazing-feature`.
3. **Set Up Development Environment**:
   - `npm install`
   - Create a `.env` file with your `GOOGLE_CLOUD_PROJECT_ID`.
4. **Implement and Test**:
   - Write your code in TypeScript.
   - Add unit tests in the `tests/` directory.
   - Ensure the build passes: `npm run build`.
   - Run tests: `npm test`.
5. **Commit Changes**: Use clear, descriptive commit messages.
6. **Open a Pull Request**: Describe your changes and why they are valuable.

## Development Guidelines

- **Modularity**: Keep tools, utilities, and client logic separated in their respective directories.
- **Zero-Token Focus**: Always prioritize features that offload heavy processing to Vertex AI instead of keeping it in the local MCP context.
- **Security**: Never commit API keys or sensitive GCP information. Use Application Default Credentials (ADC).

## Future Ideas
- Integration with Google Cloud BigQuery.
- Support for Vertex AI Vector Search.
- Custom tool definitions via external JSON/YAML files.

We appreciate your help!
