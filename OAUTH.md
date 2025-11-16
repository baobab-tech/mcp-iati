# OAuth 2.1 Technical Details

Technical documentation for OAuth 2.1 authorization in the MCP IATI Server.

## Built-in OAuth (Recommended)

The server includes built-in OAuth - no external dependencies required.

### How It Works

1. **User configures MCP client** with `client_id: "default"` and their IATI API key as `client_secret`
2. **Client requests token** from `/oauth/token` using client credentials grant
3. **Server encrypts API key** with AES-256-GCM and embeds in JWT token
4. **Client includes token** in Authorization header for all requests
5. **Server validates JWT** and decrypts API key for IATI queries
6. **No storage required** - completely stateless

### Architecture

```text
┌─────────────────┐
│   MCP Client    │
│                 │
│ client_id:      │
│   "default"     │
│ client_secret:  │
│   IATI_API_KEY  │
└────────┬────────┘
         │
         │ POST /oauth/token
         │ grant_type=client_credentials
         │
         ▼
┌─────────────────────────────────────┐
│         MCP IATI Server             │
│                                     │
│  1. Verify client credentials       │
│  2. Encrypt API key (AES-256-GCM)   │
│  3. Create JWT token:               │
│     {                               │
│       "aud": "resource_url",        │
│       "exp": now + 3600,            │
│       "scope": "iati:read",         │
│       "encrypted_key": "..."        │
│     }                               │
│  4. Sign with JWT_SECRET            │
└────────┬────────────────────────────┘
         │
         │ Return JWT token
         │
         ▼
┌─────────────────┐
│   MCP Client    │
│                 │
│ Stores token    │
└────────┬────────┘
         │
         │ POST /mcp
         │ Authorization: Bearer <JWT>
         │
         ▼
┌─────────────────────────────────────┐
│         MCP IATI Server             │
│                                     │
│  1. Verify JWT signature            │
│  2. Check expiration                │
│  3. Verify audience claim           │
│  4. Decrypt API key                 │
│  5. Query IATI API                  │
└─────────────────────────────────────┘
```

### Server Configuration

```bash
export MCP_TRANSPORT=http
export PORT=3000
export RESOURCE_URL=https://your-domain.com/mcp
export USE_BUILTIN_OAUTH=true
export JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")

pnpm start:http:builtin
```

### User Configuration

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

### OAuth Endpoints

#### Discovery Endpoints (Public)

**Protected Resource Metadata** (RFC 9728)

```http
GET /.well-known/oauth-protected-resource
```

Returns:

```json
{
  "resource": "https://your-domain.com/mcp",
  "authorization_servers": [
    "https://your-domain.com/mcp"
  ]
}
```

**Authorization Server Metadata** (RFC 8414)

```http
GET /.well-known/oauth-authorization-server
```

Returns:

```json
{
  "issuer": "https://your-domain.com/mcp",
  "token_endpoint": "https://your-domain.com/mcp/oauth/token",
  "grant_types_supported": ["client_credentials"],
  "token_endpoint_auth_methods_supported": ["client_secret_post"],
  "response_types_supported": ["token"],
  "scopes_supported": ["iati:read"]
}
```

#### Token Endpoint

```http
POST /oauth/token
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials&
client_id=default&
client_secret=IATI_API_KEY
```

Response:

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "scope": "iati:read"
}
```

#### Protected MCP Endpoint

```http
POST /mcp
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/list"
}
```

### Security Details

#### Token Structure

JWT payload:

```json
{
  "aud": "https://your-domain.com/mcp",
  "exp": 1234567890,
  "iat": 1234564290,
  "scope": "iati:read",
  "encrypted_key": "iv:tag:ciphertext"
}
```

**Claims:**

- **aud**: Audience claim (RESOURCE_URL) - prevents token reuse
- **exp**: Expiration (1 hour from issuance)
- **iat**: Issued at timestamp
- **scope**: Access scope
- **encrypted_key**: AES-256-GCM encrypted IATI API key

#### Encryption

IATI API keys are encrypted using:

- **Algorithm**: AES-256-GCM
- **Key**: Derived from JWT_SECRET using PBKDF2
- **IV**: Random 16 bytes per token
- **Auth tag**: 16 bytes for integrity verification

Format: `iv:authTag:ciphertext` (all base64-encoded)

#### Validation

On each request:

1. ✅ Verify JWT signature (HMAC-SHA256)
2. ✅ Check token expiration
3. ✅ Verify audience claim matches RESOURCE_URL
4. ✅ Decrypt API key
5. ✅ Use decrypted key for IATI queries

#### Why No Registration?

**Traditional approach:**

1. User registers → server generates unique client_id
2. Server stores: client_id → IATI API key mapping
3. User uses client_id + client_secret to authenticate

**Built-in OAuth approach:**

1. Fixed client_id: `"default"`
2. Client_secret IS the IATI API key
3. Server encrypts key in token
4. No storage needed

**Benefits:**

- ✅ Zero configuration for users
- ✅ Stateless - no database required
- ✅ Each token is isolated
- ✅ Works with standard OAuth clients
- ✅ API keys never leave user's control

## External OAuth

For enterprise deployments with existing OAuth infrastructure.

### External OAuth Architecture

```text
┌─────────────────┐
│   MCP Client    │
└────────┬────────┘
         │
         │ 1. Discover endpoints
         │
         ▼
┌─────────────────────────────────────┐
│      External OAuth Server          │
│   (Auth0, Keycloak, Ory Hydra)     │
│                                     │
│  - User authentication              │
│  - Token issuance                   │
│  - JWKS endpoint                    │
└────────┬────────────────────────────┘
         │
         │ 2. Get access token
         │
         ▼
┌─────────────────┐
│   MCP Client    │
└────────┬────────┘
         │
         │ 3. Request with token
         │
         ▼
┌─────────────────────────────────────┐
│         MCP IATI Server             │
│                                     │
│  - Validate token via JWKS          │
│  - Verify audience claim            │
│  - Use server's IATI API key        │
└─────────────────────────────────────┘
```

### External OAuth Server Configuration

```bash
export IATI_API_KEY=server_api_key
export MCP_TRANSPORT=http
export PORT=3000
export RESOURCE_URL=https://your-domain.com/mcp
export AUTH_SERVER_URL=https://your-oauth-server.com
export USE_BUILTIN_OAUTH=false
```

### OAuth Server Requirements

Your external OAuth server must:

- ✅ Implement OAuth 2.1 (or OAuth 2.0 + PKCE)
- ✅ Provide Authorization Server Metadata (RFC 8414)
- ✅ Issue JWT access tokens with `aud` claim
- ✅ Expose JWKS endpoint for public keys
- ✅ Support resource indicators (RFC 8707)

### Token Validation

The server validates tokens by:

1. Fetching JWKS from OAuth server
2. Verifying JWT signature using public key
3. Checking token expiration
4. Verifying audience claim matches RESOURCE_URL

### Supported OAuth Servers

Tested with:

- **Auth0**: Commercial OAuth provider
- **Keycloak**: Open-source identity and access management
- **Ory Hydra**: Open-source OAuth 2.1 server
- **Azure AD**: Microsoft identity platform
- **Okta**: Enterprise identity service

## Development and Testing

### Test Built-in OAuth

```bash
# Start server
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))") \
MCP_TRANSPORT=http \
USE_BUILTIN_OAUTH=true \
PORT=3000 \
RESOURCE_URL=http://localhost:3000 \
pnpm start:http:builtin

# Run tests
./test-builtin-oauth.sh
```

### Manual Testing

```bash
# Get token
curl -X POST http://localhost:3000/oauth/token \
  -d "grant_type=client_credentials" \
  -d "client_id=default" \
  -d "client_secret=YOUR_IATI_KEY"

# Use token
TOKEN="eyJhbGc..."
curl -X POST http://localhost:3000/mcp \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

## Comparison

| Feature | Built-in OAuth | External OAuth |
|---------|---------------|----------------|
| Setup | Simple | Complex |
| Dependencies | None | Auth0/Keycloak/etc. |
| User setup | Zero | Registration flow |
| Storage | Stateless (JWT only) | Session/Database |
| API keys | User brings own | Server manages |
| Scalability | Highly scalable | Depends on OAuth server |
| User management | None needed | Full featured |
| SSO | No | Yes |
| Audit logging | Basic | Advanced |
| Best for | Self-hosted, simple | Enterprise, SSO |

## Troubleshooting Issues

### Built-in OAuth

#### "Invalid client credentials"

- Client_secret is missing or not a valid IATI API key
- Verify key works with IATI API directly

#### "Token verification failed"

- JWT_SECRET changed (tokens issued with old secret are invalid)
- Token expired (1 hour lifetime)
- Token signature invalid

#### "Token audience does not match"

- RESOURCE_URL in config doesn't match token's `aud` claim
- Ensure RESOURCE_URL is consistent

### External OAuth Errors

#### "Unable to fetch JWKS"

- AUTH_SERVER_URL is incorrect
- OAuth server's JWKS endpoint is unreachable
- Network connectivity issue

#### "Token signature verification failed"

- Token not signed by expected OAuth server
- Public key rotation (fetch fresh JWKS)

## Resources

- [MCP Authorization Specification](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization)
- [OAuth 2.1 Draft](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1-13)
- [RFC 9728 - Protected Resource Metadata](https://datatracker.ietf.org/doc/html/rfc9728)
- [RFC 8414 - Authorization Server Metadata](https://datatracker.ietf.org/doc/html/rfc8414)
- [RFC 8707 - Resource Indicators](https://www.rfc-editor.org/rfc/rfc8707.html)
- [SELF_HOSTING.md](SELF_HOSTING.md) - Configuration guide
- [DEPLOYMENT.md](DEPLOYMENT.md) - Production deployment
