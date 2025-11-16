# IATI MCP Server

[![Version](https://img.shields.io/badge/version-0.1.0-blue.svg)](https://github.com/yourusername/mcp-iati)
[![License: CC BY-NC 4.0](https://img.shields.io/badge/License-CC%20BY--NC%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc/4.0/)
[![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](https://nodejs.org/)
[![MCP](https://img.shields.io/badge/MCP-1.0-purple.svg)](https://modelcontextprotocol.io/)
[![IATI](https://img.shields.io/badge/IATI-Datastore%20API-orange.svg)](https://developer.iatistandard.org/)

A Model Context Protocol (MCP) server for querying the IATI Datastore API. Query international development and humanitarian aid data using natural language through Claude or other MCP clients.

**What is MCP?** The [Model Context Protocol](https://www.anthropic.com/news/model-context-protocol) is an open standard that connects AI assistants and chatbots to external data sources and tools. It allows AI systems to expand their capabilities beyond their training data by securely accessing live information from APIs, databases, and services. MCP enables both conversational agents and autonomous AI systems to tap into real-world data, making them more useful and contextually aware.

## 🚀 Quick Start

### 🌐 Connect to Hosted Service (Recommended)

Use the public hosted service at **`mcp-iati.baobabtech.ai`** - no installation needed!

**3 Simple Steps:**

1. **Get your IATI API key** from https://developer.iatistandard.org/
2. **Configure your MCP client** with the hosted URL:
   ```
   https://mcp-iati.baobabtech.ai/mcp
   ```
3. **Start querying** - ask questions in natural language!

**Supported MCP Clients:**
- **Claude** (Anthropic) - via OAuth or Claude Desktop config
- **HuggingChat** - via HTTP headers (not OAuth)
- **OpenAI ChatGPT** - via OAuth (requires Developer Mode)
- **Your own MCP Client** - build with [MCP Client Concepts](https://modelcontextprotocol.io/docs/learn/client-concepts), [AI SDK](https://ai-sdk.dev/docs/reference/ai-sdk-core/create-mcp-client), or [LangChain Python](https://docs.langchain.com/oss/python/langchain/mcp)

📖 **See [HOSTED_SERVICE.md](HOSTED_SERVICE.md) for complete setup instructions with screenshots.**

### Self-Hosting Option

Run your own MCP IATI server locally or deploy it to your infrastructure:

```bash
pnpm install
pnpm build
IATI_API_KEY=your_key pnpm start
```

📖 **See [SELF_HOSTING.md](SELF_HOSTING.md) for complete instructions.**

## 💬 Querying IATI Data

Once connected, simply ask questions in natural language! The AI assistant automatically converts your requests into the appropriate API calls:

- "Show me UK government projects in Afghanistan"
- "What health projects are funded in Kenya?"
- "Find climate change activities with budgets over $1 million"
- "What are the top reporting organizations?"

The server provides 7 specialized tools for searching activities by organization, country, sector, text, or advanced queries. You can also retrieve specific activities and explore data using facets.

**See [TOOLS.md](TOOLS.md) for complete tool documentation and query examples.**

## Documentation

### For Users
- **[HOSTED_SERVICE.md](HOSTED_SERVICE.md)** - Using the public hosted service
- **[SELF_HOSTING.md](SELF_HOSTING.md)** - Self-hosting guide
- **[TOOLS.md](TOOLS.md)** - Available tools and query examples

### For Developers
- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Production deployment guide
- **[OAUTH.md](OAUTH.md)** - OAuth 2.1 authorization details
- **[ENV_TEMPLATE.md](ENV_TEMPLATE.md)** - Environment variables reference

## ✨ Features

- Query IATI activities using Solr query syntax
- Search by organization, country, sector, or full-text
- Get specific activities by identifier
- Retrieve facet counts for data exploration
- Dual transport modes: STDIO (local) and HTTP (remote)
- Built-in OAuth server (no external dependencies)
- Full OAuth 2.1 authorization support per MCP specification

## Resources

- [IATI Datastore API Documentation](https://developer.iatistandard.org/)
- [Model Context Protocol Documentation](https://modelcontextprotocol.io/)
- [MCP Authorization Specification](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization)
- [IATI Standard](https://iatistandard.org/)

## 📄 License

This project is licensed under the Creative Commons Attribution-NonCommercial 4.0 International License. 

You are free to share and adapt this work for non-commercial purposes with attribution. 

See [LICENSE](LICENSE) or visit https://creativecommons.org/licenses/by-nc/4.0/ for full terms.
