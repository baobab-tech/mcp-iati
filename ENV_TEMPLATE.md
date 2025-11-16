# Environment Variables Template

Copy these to your `.env` file or set them in your environment:

## STDIO Mode (Local Development)

```bash
# IATI API Key - Required
IATI_API_KEY=your_api_key_here

# Transport mode - Default: stdio
MCP_TRANSPORT=stdio
```

## HTTP Mode - Built-in OAuth (Recommended)

```bash
# Transport mode
MCP_TRANSPORT=http

# Server configuration
PORT=3000
RESOURCE_URL=https://mcp-iati.baobabtech.ai/mcp

# Built-in OAuth
USE_BUILTIN_OAUTH=true
JWT_SECRET=your_secure_random_secret_64_chars_minimum

# Note: No IATI_API_KEY needed - users bring their own!
```

## HTTP Mode - External OAuth Server

```bash
# IATI API Key - Required (server's key)
IATI_API_KEY=your_api_key_here

# Transport mode
MCP_TRANSPORT=http

# Server configuration
PORT=3000
RESOURCE_URL=https://mcp-iati.baobabtech.ai/mcp

# External OAuth server
AUTH_SERVER_URL=https://auth.example.com
USE_BUILTIN_OAUTH=false
```

## Configuration Details

### IATI_API_KEY
Your IATI API subscription key from the [IATI Developer Portal](https://developer.iatistandard.org/).

**Required when**:
- Using STDIO mode (local development)
- Using HTTP mode with external OAuth server

**NOT required when**:
- Using HTTP mode with built-in OAuth (users bring their own keys)

### MCP_TRANSPORT
- `stdio` (default): For local development, credentials from environment
- `http`: For remote deployment with OAuth 2.1 authorization

### USE_BUILTIN_OAUTH
- `true`: Use built-in OAuth server (users bring their own IATI API keys)
- `false` or omitted: Use external OAuth server or dev mode

### JWT_SECRET
**Required when `USE_BUILTIN_OAUTH=true`**

Secure random string for signing JWT tokens. Generate with:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

**Important**: Keep this secret secure and consistent across server restarts.

### PORT
Port number for HTTP server. Default: 3000

### RESOURCE_URL
The public URL where your MCP server is accessible.

Examples:
- `https://mcp-iati.baobabtech.ai/mcp` (production)
- `http://localhost:3000` (local testing)

### AUTH_SERVER_URL
**Only for external OAuth mode**

URL of your OAuth 2.1 authorization server (Auth0, Keycloak, etc.).

If omitted (and `USE_BUILTIN_OAUTH=false`), server runs in development mode that accepts any token (DO NOT use in production).

## Quick Reference

| Mode | IATI_API_KEY | USE_BUILTIN_OAUTH | JWT_SECRET | AUTH_SERVER_URL |
|------|--------------|-------------------|------------|-----------------|
| STDIO (local) | ✅ Required | N/A | N/A | N/A |
| HTTP + Built-in OAuth | ❌ Not needed | ✅ true | ✅ Required | ❌ Omit |
| HTTP + External OAuth | ✅ Required | ❌ false | N/A | ✅ Required |
| HTTP + Dev Mode | ✅ Required | ❌ false | N/A | ❌ Omit |

