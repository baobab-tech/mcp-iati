# Using the Hosted MCP IATI Service

**mcp-iati.baobabtech.ai** is a public hosted instance of the MCP IATI Server.

## Key Features

- ✅ **No registration required** - just use your IATI API key
- ✅ Works with standard OAuth clients (Claude, etc.)
- ✅ Your API key is encrypted in tokens, never stored
- ✅ Fully MCP-compliant OAuth 2.1 flow

## Quick Start

### Step 1: Get Your IATI API Key

Sign up at: https://developer.iatistandard.org/

### Step 2: Configure Your MCP Client

#### Option A: Claude (Anthropic)

Add the connector in Claude.ai web interface or Claude Desktop:

<img src="images/claude_mcp_client.png" alt="Claude MCP Client Setup" width="50%" />

**For Claude Desktop**, add to configuration:

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`  
**Windows**: `%APPDATA%/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "iati": {
      "url": "https://mcp-iati.baobabtech.ai/mcp",
      "transport": "http",
      "authorization": {
        "type": "oauth2",
        "client_id": "default",
        "client_secret": "YOUR_IATI_API_KEY_HERE"
      }
    }
  }
}
```

**For Claude.ai web interface**:
- Name: `IATI`
- MCP Server URL: `https://mcp-iati.baobabtech.ai/mcp`
- Advanced settings → OAuth Client ID: `default`
- Advanced settings → OAuth Client Secret: `YOUR_IATI_API_KEY_HERE`

#### Option B: HuggingFace Chat

**Note:** HuggingChat uses HTTP headers instead of OAuth for authentication.

<img src="images/hf_mcp_client.png" alt="HuggingChat MCP Client Setup" width="50%" />

Configure as follows:
- Server Name: `IATI`
- Server URL: `https://mcp-iati.baobabtech.ai/mcp`
- HTTP Headers (click "Add Header"):
  - Header: `X-API-Key`
  - Value: `YOUR_IATI_API_KEY_HERE`

#### Option C: OpenAI ChatGPT

**Note:** You must enable Developer Mode in ChatGPT to add custom MCP servers.

<img src="images/openai_mcp_client.png" alt="OpenAI MCP Client Setup" width="50%" />

Configure as follows:
- Name: `IATI`
- MCP Server URL: `https://mcp-iati.baobabtech.ai/mcp`
- Authentication: `OAuth`
- Check "I understand and want to continue"

Then in Advanced settings (if available):
- OAuth Client ID: `default`
- OAuth Client Secret: `YOUR_IATI_API_KEY_HERE`

### Step 3: Start Using

Restart your client and start asking questions about IATI data!

**Example queries:**
- "Show me IATI activities from the UK government (GB-GOV-1)"
- "Find health sector activities in Afghanistan"
- "What organizations report the most IATI data?"

## How It Works

1. **You configure** your MCP client with `client_id: "default"` and your IATI API key
2. **Client discovers** OAuth endpoints automatically
3. **Client requests token** using your credentials
4. **Server issues JWT token** with your encrypted IATI API key inside
5. **Client includes token** in all MCP requests
6. **Server validates token** and uses your IATI API key for queries

Your API key is:
- ✅ Encrypted with AES-256-GCM in the token
- ✅ Only decrypted when needed for IATI API calls
- ✅ Never logged or stored on the server
- ✅ Isolated to your requests

## Manual Testing (Optional)

If you want to test the service manually:

```bash
# Get access token
curl -X POST https://mcp-iati.baobabtech.ai/mcp/oauth/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials" \
  -d "client_id=default" \
  -d "client_secret=YOUR_IATI_API_KEY"

# Use token to query
curl -X POST https://mcp-iati.baobabtech.ai/mcp/mcp \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/list"
  }'
```

## Troubleshooting

### Error: "Invalid client credentials"

**Cause:** Client secret (IATI API key) is missing or invalid.

**Solution:**
1. Verify your IATI API key is correct
2. Test your key directly with IATI API
3. Check you included `client_secret` in the configuration

### Error: "Token verification failed"

**Cause:** Token is expired or invalid.

**Solution:**
1. Tokens expire after 1 hour - client should automatically refresh
2. Restart your MCP client to get a new token
3. Verify you're using the latest configuration

### Error: "IATI API request failed"

**Cause:** Issue with IATI API or your key.

**Solution:**
1. Verify your IATI API key is valid and active
2. Check you haven't hit rate limits
3. Try the query directly on IATI API

### MCP Client Won't Connect

**Solution:**
1. Verify URL is exactly: `https://mcp-iati.baobabtech.ai/mcp`
2. Check `client_id` is `"default"` (with quotes in JSON)
3. Verify `client_secret` is your IATI API key
4. Restart your MCP client after configuration changes
5. Check client logs for specific error messages

## OAuth Endpoints

The service exposes standard OAuth 2.1 endpoints:

### Discovery
```
GET https://mcp-iati.baobabtech.ai/mcp/.well-known/oauth-protected-resource
GET https://mcp-iati.baobabtech.ai/mcp/.well-known/oauth-authorization-server
```

### Token
```
POST https://mcp-iati.baobabtech.ai/mcp/oauth/token
```

### Protected MCP Endpoint
```
POST https://mcp-iati.baobabtech.ai/mcp/mcp
```

## Security & Privacy

### Your API Key is Safe

- ✅ Encrypted in JWT tokens using AES-256-GCM
- ✅ Never stored persistently
- ✅ Automatically removed when token expires
- ✅ Server never logs API keys

### Token Security

- ✅ Short-lived (1 hour)
- ✅ Signed with server's secret
- ✅ Audience-bound to prevent misuse
- ✅ Verified on every request

### Rate Limits

- Enforced by IATI API (not this server)
- Limits apply to your API key
- Check IATI documentation for current limits

## Comparison with Self-Hosting

| Feature | Hosted Service | Self-Hosted |
|---------|---------------|-------------|
| Setup | ✅ Zero | Install & configure |
| Maintenance | ✅ Handled for you | Your responsibility |
| Cost | ✅ Free (use your IATI key) | Hosting costs |
| Privacy | Your key encrypted in tokens | Full control |
| Availability | Depends on service | You control |
| Custom config | No | Yes |

## Want to Self-Host?

See [SELF_HOSTING.md](SELF_HOSTING.md) for instructions on running your own instance.

## Available Tools

See the [README.md](README.md) for detailed documentation on all available tools.

## Support & Resources

- **IATI API Issues**: Contact IATI support
- **Your API Key**: Visit [IATI Developer Portal](https://developer.iatistandard.org/)
- **Documentation**: [MCP IATI GitHub](https://github.com/your-repo/mcp-iati)
- **MCP Specification**: [modelcontextprotocol.io](https://modelcontextprotocol.io/)
