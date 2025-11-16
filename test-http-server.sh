#!/bin/bash

# Test script for MCP IATI HTTP Server
# Tests both public and protected endpoints

set -e

BASE_URL="${BASE_URL:-http://localhost:3000}"
TOKEN="${TOKEN:-test_token}"

echo "Testing MCP IATI HTTP Server"
echo "Base URL: $BASE_URL"
echo ""

# Test 1: Health check (no auth required)
echo "1. Testing health endpoint (no auth)..."
curl -s "$BASE_URL/health" | jq .
echo ""

# Test 2: Protected Resource Metadata (no auth required)
echo "2. Testing OAuth Protected Resource Metadata endpoint..."
curl -s "$BASE_URL/.well-known/oauth-protected-resource" | jq .
echo ""

# Test 3: MCP endpoint without auth (should return 401)
echo "3. Testing MCP endpoint without auth (expecting 401)..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" \
  -X POST "$BASE_URL/mcp" \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}')

if [ "$HTTP_CODE" = "401" ]; then
  echo "✓ Got expected 401 Unauthorized"
  
  # Get WWW-Authenticate header
  echo "  WWW-Authenticate header:"
  curl -s -i -X POST "$BASE_URL/mcp" \
    -H "Content-Type: application/json" \
    -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' \
    | grep -i "www-authenticate" || echo "  (header not found)"
else
  echo "✗ Expected 401, got $HTTP_CODE"
fi
echo ""

# Test 4: MCP endpoint with token
echo "4. Testing MCP endpoint with Bearer token..."
echo "   Note: In dev mode (no AUTH_SERVER_URL), any token works"
echo "   In production, token must be valid JWT with correct audience"
echo ""

curl -s -X POST "$BASE_URL/mcp" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' \
  | jq .

echo ""
echo "5. Testing MCP tool call with Bearer token..."
curl -s -X POST "$BASE_URL/mcp" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "jsonrpc":"2.0",
    "id":2,
    "method":"tools/call",
    "params":{
      "name":"search_by_country",
      "arguments":{"country_code":"AF","rows":5}
    }
  }' \
  | jq .

echo ""
echo "Test complete!"
echo ""
echo "To run this script:"
echo "  # Start server in dev mode (no AUTH_SERVER_URL)"
echo "  MCP_TRANSPORT=http IATI_API_KEY=your_key node dist/index.js"
echo ""
echo "  # Run tests"
echo "  ./test-http-server.sh"
echo ""
echo "  # Or with custom settings"
echo "  BASE_URL=https://mcp-iati.baobabtech.ai/mcp TOKEN=real_jwt_token ./test-http-server.sh"

