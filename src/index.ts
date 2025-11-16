#!/usr/bin/env node

/**
 * MCP Server for IATI Datastore
 * 
 * Supports two transport modes per MCP Authorization Specification:
 * - STDIO: For local development (credentials from environment)
 * - HTTP: For remote deployment (OAuth 2.1 authorization)
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { IATIApiClient } from './api-client.js';
import { executeTool, getToolDefinitions } from './tools.js';

/**
 * Get API key from environment variable
 * Per MCP spec: STDIO transport SHOULD retrieve credentials from environment
 */
function getApiKey(): string {
  const apiKey = process.env.IATI_API_KEY;
  if (!apiKey) {
    throw new Error('IATI_API_KEY environment variable is required');
  }
  return apiKey;
}

/**
 * Main server setup for STDIO transport
 */
async function main() {
  // Check if HTTP mode is requested
  if (process.env.MCP_TRANSPORT === 'http') {
    console.error('Starting in HTTP mode...');
    // Import and start HTTP server
    const { IATIHttpServer } = await import('./http-server.js');
    
    const port = Number.parseInt(process.env.PORT || '3000', 10);
    const resourceUrl = process.env.RESOURCE_URL || `http://localhost:${port}`;
    const useBuiltInOAuth = process.env.USE_BUILTIN_OAUTH === 'true';
    const authServerUrl = process.env.AUTH_SERVER_URL;
    
    // API key only required when not using built-in OAuth
    let apiKey: string | undefined;
    if (!useBuiltInOAuth) {
      apiKey = getApiKey();
    }

    const server = new IATIHttpServer({
      port,
      resourceUrl,
      useBuiltInOAuth,
      authServerUrl: useBuiltInOAuth ? undefined : authServerUrl,
      apiKey,
    });

    await server.start();
    return;
  }

  // Default: STDIO mode
  console.error('Starting in STDIO mode...');
  
  const apiKey = getApiKey();
  const client = new IATIApiClient(apiKey);

  // Create MCP server
  const mcpServer = new McpServer(
    {
      name: 'mcp-iati',
      version: '0.1.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // Register tool list handler
  mcpServer.server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: getToolDefinitions(),
    };
  });

  // Register tool call handler
  mcpServer.server.setRequestHandler(CallToolRequestSchema, async (request) => {
    try {
      const { name, arguments: args } = request.params;
      const result = await executeTool(name, args || {}, client);

      return {
        content: [
          {
            type: 'text',
            text: result,
          },
        ],
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        content: [
          {
            type: 'text',
            text: `Error: ${errorMessage}`,
          },
        ],
        isError: true,
      };
    }
  });

  // Start server with stdio transport
  const transport = new StdioServerTransport();
  await mcpServer.connect(transport);

  console.error('IATI MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
