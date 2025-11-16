# MCP IATI Server

A Model Context Protocol (MCP) server for querying the IATI Datastore API. Query international development and humanitarian aid data using natural language through Claude or other MCP clients.

## Quick Start

### Option 1: Use the Hosted Service (Easiest)

Use the public hosted service at **mcp-iati.baobabtech.ai** - no installation needed!

1. Get your IATI API key from https://developer.iatistandard.org/
2. Configure your MCP client with the hosted URL
3. Start querying IATI data immediately

**Supported MCP Clients:**
- **Claude** (Anthropic) - via OAuth or Claude Desktop config
- **HuggingChat** - via HTTP headers (not OAuth)
- **OpenAI ChatGPT** - via OAuth (requires Developer Mode)
- **Your own MCP Client** - build with:
  - [MCP Client Concepts](https://modelcontextprotocol.io/docs/learn/client-concepts)
  - [Build an MCP Client](https://modelcontextprotocol.io/docs/develop/build-client)
  - [AI SDK MCP Client](https://ai-sdk.dev/docs/reference/ai-sdk-core/create-mcp-client)
  - [LangChain Python MCP](https://docs.langchain.com/oss/python/langchain/mcp)

**See [HOSTED_SERVICE.md](HOSTED_SERVICE.md) for complete setup instructions with screenshots.**

### Option 2: Self-Host

Run your own MCP IATI server locally or deploy it to your infrastructure.

```bash
pnpm install
pnpm build
IATI_API_KEY=your_key pnpm start
```

**See [SELF_HOSTING.md](SELF_HOSTING.md) for complete instructions.**

## Available Tools

Once connected, you can query IATI data using these tools:

### 1. `query_activities`
Advanced Solr queries on IATI activities.

**Parameters:**
- `query` (required): Solr query string (e.g., `"reporting_org_ref:GB-GOV-1"`)
- `rows` (optional): Number of results (default: 10, max: 1000)
- `start` (optional): Pagination offset
- `fields` (optional): Comma-separated fields to return
- `sort` (optional): Sort order (e.g., `"last_updated_datetime desc"`)

### 2. `get_activity`
Get a specific IATI activity by its identifier.

**Parameters:**
- `identifier` (required): IATI activity identifier (e.g., `"GB-GOV-1-12345"`)

### 3. `search_by_organization`
Search for activities by reporting organization.

**Parameters:**
- `org_ref` (required): Organization reference code (e.g., `"GB-GOV-1"`)
- `rows` (optional): Number of results (default: 10)

### 4. `search_by_country`
Search for activities by recipient country.

**Parameters:**
- `country_code` (required): ISO 2-letter country code (e.g., `"AF"`)
- `rows` (optional): Number of results (default: 10)

### 5. `search_by_sector`
Search for activities by sector code.

**Parameters:**
- `sector_code` (required): DAC 5-digit sector code (e.g., `"12220"`)
- `rows` (optional): Number of results (default: 10)

### 6. `search_text`
Full-text search across activity titles and descriptions.

**Parameters:**
- `search_term` (required): Text to search for
- `rows` (optional): Number of results (default: 10)

### 7. `get_facets`
Get facet counts for data exploration.

**Parameters:**
- `field` (required): Field to facet on (e.g., `"reporting_org_ref"`)
- `query` (optional): Filter query (default: `"*:*"`)
- `limit` (optional): Maximum facet values (default: 20)

## Query Syntax Examples

### Basic field search
```
reporting_org_ref:GB-GOV-1
```

### Wildcard search
```
title_narrative:health*
```

### Boolean operators
```
recipient_country_code:AF AND sector_code:12220
```

### Range queries
```
transaction_value:[1000000 TO *]
```

### Phrase search
```
title_narrative:"climate change"
```

## Documentation

### For Users
- **[HOSTED_SERVICE.md](HOSTED_SERVICE.md)** - Using the public hosted service
- **[SELF_HOSTING.md](SELF_HOSTING.md)** - Self-hosting guide

### For Developers
- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Production deployment guide
- **[OAUTH.md](OAUTH.md)** - OAuth 2.1 authorization details
- **[ENV_TEMPLATE.md](ENV_TEMPLATE.md)** - Environment variables reference

## Features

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

## License

MIT
