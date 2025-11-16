# Self-Hosting Guide

Run your own MCP IATI server locally or deploy it to your infrastructure.

## Installation

```bash
git clone <repository>
cd mcp-iati
pnpm install
pnpm build
```

## Transport Modes

The server supports two transport modes:

### 1. STDIO Mode (Local Development)

For local use with MCP clients like Claude Desktop. Simple configuration, no OAuth required.

**Configuration:**
```bash
IATI_API_KEY=your_api_key_here
MCP_TRANSPORT=stdio  # or omit (default)
```

**Start server:**
```bash
pnpm start
```

**Claude Desktop config:**

Add to your Claude Desktop configuration file:

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`  
**Windows**: `%APPDATA%/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "iati": {
      "command": "node",
      "args": ["/path/to/mcp-iati/dist/index.js"],
      "env": {
        "IATI_API_KEY": "your_api_key_here"
      }
    }
  }
}
```

Or with pnpm:

```json
{
  "mcpServers": {
    "iati": {
      "command": "pnpm",
      "args": ["--dir", "/path/to/mcp-iati", "run", "start"],
      "env": {
        "IATI_API_KEY": "your_api_key_here"
      }
    }
  }
}
```

### 2. HTTP Mode (Remote Deployment)

For hosting as a remote service accessible over HTTP with OAuth 2.1 authorization.

Choose between two OAuth options:

## OAuth Option A: Built-in OAuth (Recommended)

Users bring their own IATI API keys. No external dependencies or registration required.

**Benefits:**
- ✅ No external OAuth server needed
- ✅ No database or storage required
- ✅ Users manage their own API keys
- ✅ Zero configuration for users
- ✅ Stateless and scalable

**Configuration:**
```bash
MCP_TRANSPORT=http
PORT=3000
RESOURCE_URL=https://your-domain.com/mcp
USE_BUILTIN_OAUTH=true
JWT_SECRET=your_secure_random_secret
```

**Generate JWT secret:**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

**Start server:**
```bash
pnpm start:http:builtin
```

**Users configure their clients:**
```json
{
  "mcpServers": {
    "iati": {
      "url": "https://your-domain.com/mcp",
      "transport": "http",
      "authorization": {
        "type": "oauth2",
        "client_id": "default",
        "client_secret": "THEIR_IATI_API_KEY"
      }
    }
  }
}
```

**See [OAUTH.md](OAUTH.md) for technical details on built-in OAuth.**

## OAuth Option B: External OAuth Server

For enterprise deployments with existing OAuth infrastructure (Auth0, Keycloak, Ory Hydra, etc.).

**Benefits:**
- ✅ Integrate with existing SSO
- ✅ Advanced user management
- ✅ Centralized authentication
- ✅ Audit logging

**Configuration:**
```bash
IATI_API_KEY=your_server_api_key
MCP_TRANSPORT=http
PORT=3000
RESOURCE_URL=https://your-domain.com/mcp
AUTH_SERVER_URL=https://your-oauth-server.com
USE_BUILTIN_OAUTH=false
```

**Start server:**
```bash
pnpm start:http
```

**Users configure their clients:**
```json
{
  "mcpServers": {
    "iati": {
      "url": "https://your-domain.com/mcp",
      "transport": "http",
      "authorization": {
        "type": "oauth2",
        "discovery": "https://your-domain.com/mcp/.well-known/oauth-protected-resource"
      }
    }
  }
}
```

**See [DEPLOYMENT.md](DEPLOYMENT.md) for production deployment details.**

## Environment Variables

See [ENV_TEMPLATE.md](ENV_TEMPLATE.md) for complete environment variable reference.

### Quick Reference

| Variable | STDIO | HTTP + Built-in | HTTP + External |
|----------|-------|-----------------|-----------------|
| `IATI_API_KEY` | ✅ Required | ❌ Not needed | ✅ Required |
| `MCP_TRANSPORT` | `stdio` (default) | `http` | `http` |
| `PORT` | N/A | ✅ Required | ✅ Required |
| `RESOURCE_URL` | N/A | ✅ Required | ✅ Required |
| `USE_BUILTIN_OAUTH` | N/A | ✅ `true` | ❌ `false` |
| `JWT_SECRET` | N/A | ✅ Required | N/A |
| `AUTH_SERVER_URL` | N/A | ❌ Omit | ✅ Required |

## Get Your IATI API Key

Sign up at: https://developer.iatistandard.org/

## Development

### Watch mode
```bash
pnpm watch
```

### Lint and format
```bash
pnpm lint
pnpm format
```

### Testing

**Test built-in OAuth:**
```bash
./test-builtin-oauth.sh
```

**Test HTTP server:**
```bash
./test-http-server.sh
```

## Example Queries

Once connected, ask Claude:

- "Show me IATI activities from the UK government (GB-GOV-1)"
- "Find health sector activities in Afghanistan"
- "What organizations report the most IATI data?"
- "Search for climate change related activities"
- "Get activity GB-GOV-1-300133"

## Production Deployment

For production deployment:
- **Docker, PM2, or systemd**: See [DEPLOYMENT.md](DEPLOYMENT.md)
- **HTTPS setup**: Configure nginx or similar reverse proxy
- **Monitoring**: Health checks and logging
- **Security**: Token validation, rate limiting

## Comparison: Which Option Should I Choose?

### Use STDIO Mode if:
- ✅ Running locally on your machine
- ✅ Using with Claude Desktop or similar local clients
- ✅ Simple single-user setup

### Use HTTP + Built-in OAuth if:
- ✅ Want to host for multiple users
- ✅ Don't want to manage an OAuth server
- ✅ Users should bring their own IATI API keys
- ✅ Need simple, stateless deployment

### Use HTTP + External OAuth if:
- ✅ Enterprise deployment
- ✅ Need to integrate with existing SSO
- ✅ Want centralized user management
- ✅ Need audit logging and advanced features

## Resources

- [IATI Datastore API Documentation](https://developer.iatistandard.org/)
- [Model Context Protocol Documentation](https://modelcontextprotocol.io/)
- [MCP Authorization Specification](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization)
- [IATI Standard](https://iatistandard.org/)

## Next Steps

1. ✅ Install dependencies: `pnpm install`
2. ✅ Build the project: `pnpm build`
3. ✅ Get your IATI API key
4. ✅ Choose transport mode and OAuth option
5. ✅ Configure environment variables
6. ✅ Start the server
7. ✅ Configure your MCP client
8. ✅ Start querying IATI data!

## Need Help?

- **Quick start**: See examples above
- **Production deployment**: Read [DEPLOYMENT.md](DEPLOYMENT.md)
- **OAuth details**: Read [OAUTH.md](OAUTH.md)
- **Environment variables**: Read [ENV_TEMPLATE.md](ENV_TEMPLATE.md)
- **Using hosted service instead**: See [HOSTED_SERVICE.md](HOSTED_SERVICE.md)

