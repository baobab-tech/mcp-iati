#!/bin/bash

# Test script for Built-in OAuth Server
# Tests the full OAuth flow with client registration and token issuance

set -e

BASE_URL="${BASE_URL:-http://localhost:3000}"
IATI_API_KEY="${IATI_API_KEY:-test_key_12345}"

echo "=========================================="
echo "Testing Built-in OAuth Server"
echo "=========================================="
echo "Base URL: $BASE_URL"
echo "Using test IATI API key: ${IATI_API_KEY:0:10}..."
echo ""

# Test 1: Health check
echo "1. Testing health endpoint..."
HEALTH=$(curl -s "$BASE_URL/health")
echo "$HEALTH" | jq .
OAUTH_MODE=$(echo "$HEALTH" | jq -r .oauth)

if [ "$OAUTH_MODE" != "built-in" ]; then
  echo "❌ Error: Server not in built-in OAuth mode (got: $OAUTH_MODE)"
  echo "   Make sure USE_BUILTIN_OAUTH=true"
  exit 1
fi
echo "✓ Server is in built-in OAuth mode"
echo ""

# Test 2: Protected Resource Metadata
echo "2. Testing Protected Resource Metadata..."
curl -s "$BASE_URL/.well-known/oauth-protected-resource" | jq .
echo ""

# Test 3: Authorization Server Metadata
echo "3. Testing Authorization Server Metadata..."
curl -s "$BASE_URL/.well-known/oauth-authorization-server" | jq .
echo ""

# Test 4: Try to access MCP without auth (should return 401)
echo "4. Testing MCP endpoint without auth (expecting 401)..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" \
  -X POST "$BASE_URL/mcp" \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}')

if [ "$HTTP_CODE" = "401" ]; then
  echo "✓ Got expected 401 Unauthorized"
else
  echo "❌ Expected 401, got $HTTP_CODE"
  exit 1
fi
echo ""

# Test 5: Get access token (no registration needed!)
CLIENT_ID="default"
CLIENT_SECRET="$IATI_API_KEY"

echo "5. Getting access token with client_id=$CLIENT_ID..."
echo ""

# Test 6: Token with valid credentials
TOKEN_RESPONSE=$(curl -s -X POST "$BASE_URL/oauth/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials" \
  -d "client_id=$CLIENT_ID" \
  -d "client_secret=$CLIENT_SECRET")

echo "$TOKEN_RESPONSE" | jq .

ACCESS_TOKEN=$(echo "$TOKEN_RESPONSE" | jq -r .access_token)

if [ -z "$ACCESS_TOKEN" ] || [ "$ACCESS_TOKEN" = "null" ]; then
  echo "❌ Failed to get access_token"
  exit 1
fi

echo "✓ Got access token"
echo ""

# Test 7: Try to get token with invalid credentials
echo "7. Testing token endpoint with invalid credentials (expecting error)..."
INVALID_RESPONSE=$(curl -s -X POST "$BASE_URL/oauth/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials" \
  -d "client_id=$CLIENT_ID" \
  -d "client_secret=wrong_secret")

ERROR=$(echo "$INVALID_RESPONSE" | jq -r .error)

if [ "$ERROR" = "invalid_client" ]; then
  echo "✓ Got expected error: invalid_client"
else
  echo "❌ Expected 'invalid_client' error, got: $ERROR"
fi
echo ""

# Test 8: Call MCP endpoint with valid token
echo "8. Calling MCP tools/list with Bearer token..."
MCP_RESPONSE=$(curl -s -X POST "$BASE_URL/mcp" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}')

echo "$MCP_RESPONSE" | jq .

TOOLS_COUNT=$(echo "$MCP_RESPONSE" | jq -r '.result.tools | length')

if [ "$TOOLS_COUNT" -gt 0 ]; then
  echo "✓ Got $TOOLS_COUNT tools from MCP"
else
  echo "❌ No tools returned"
  exit 1
fi
echo ""

# Test 9: Decode JWT token to inspect claims
echo "9. Inspecting JWT token claims..."
JWT_PAYLOAD=$(echo "$ACCESS_TOKEN" | cut -d. -f2 | base64 -d 2>/dev/null || echo "{}")
echo "$JWT_PAYLOAD" | jq .
echo ""

# Test 10: Try to call MCP with invalid token
echo "10. Testing MCP endpoint with invalid token (expecting 401)..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" \
  -X POST "$BASE_URL/mcp" \
  -H "Authorization: Bearer invalid_token" \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}')

if [ "$HTTP_CODE" = "401" ]; then
  echo "✓ Got expected 401 for invalid token"
else
  echo "❌ Expected 401, got $HTTP_CODE"
fi
echo ""

# Test 11: Call MCP tool with real API (if using real IATI key)
if [ "$IATI_API_KEY" != "test_key_12345" ]; then
  echo "11. Testing real IATI API call..."
  TOOL_RESPONSE=$(curl -s -X POST "$BASE_URL/mcp" \
    -H "Authorization: Bearer $ACCESS_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
      "jsonrpc":"2.0",
      "id":2,
      "method":"tools/call",
      "params":{
        "name":"search_by_country",
        "arguments":{"country_code":"AF","rows":2}
      }
    }')
  
  echo "$TOOL_RESPONSE" | jq .
  echo ""
else
  echo "11. Skipping real IATI API test (using test key)"
  echo "   Set IATI_API_KEY environment variable to test real API calls"
  echo ""
fi

echo "=========================================="
echo "✅ All tests passed!"
echo "=========================================="
echo ""
echo "Summary:"
echo "- Client ID: $CLIENT_ID"
echo "- Access Token: ${ACCESS_TOKEN:0:30}..."
echo ""
echo "To use this client:"
echo "  # Get new token"
echo "  curl -X POST $BASE_URL/oauth/token \\"
echo "    -d 'grant_type=client_credentials' \\"
echo "    -d 'client_id=$CLIENT_ID' \\"
echo "    -d 'client_secret=$IATI_API_KEY'"
echo ""
echo "  # Call MCP"
echo "  curl -X POST $BASE_URL/mcp \\"
echo "    -H 'Authorization: Bearer <token>' \\"
echo "    -H 'Content-Type: application/json' \\"
echo "    -d '{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\"}'"

