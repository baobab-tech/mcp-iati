#!/usr/bin/env node

/**
 * MCP HTTP Server for IATI Datastore with OAuth 2.1 Support
 * Implements MCP Authorization Specification
 */

import express, { type Request, type Response, type NextFunction } from 'express';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { IATIApiClient } from './api-client.js';
import { executeTool, getToolDefinitions } from './tools.js';
import { OAuthValidator } from './oauth-middleware.js';
import { BuiltInOAuthServer } from './builtin-oauth.js';

interface ServerConfig {
  port: number;
  resourceUrl: string;
  authServerUrl?: string;
  apiKey?: string; // Optional when using built-in OAuth
  useBuiltInOAuth?: boolean; // Use built-in OAuth server
}

export class IATIHttpServer {
  private app: express.Application;
  private mcpServer: McpServer;
  private client?: IATIApiClient; // Optional when using built-in OAuth
  private config: ServerConfig;
  private oauthValidator?: OAuthValidator;
  private builtInOAuth?: BuiltInOAuthServer;

  constructor(config: ServerConfig) {
    this.config = config;
    this.app = express();

    // Initialize OAuth - either built-in or external
    if (config.useBuiltInOAuth) {
      this.builtInOAuth = new BuiltInOAuthServer(config.resourceUrl);
      console.log('Using built-in OAuth server');
    } else {
      if (!config.apiKey) {
        throw new Error('IATI_API_KEY required when not using built-in OAuth');
      }
      this.client = new IATIApiClient(config.apiKey);
      this.oauthValidator = new OAuthValidator(config.resourceUrl, config.authServerUrl);
      console.log('Using external OAuth server');
    }

    // Initialize MCP server
    this.mcpServer = new McpServer(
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

    this.setupMcpHandlers();
    this.setupRoutes();
  }

  /**
   * Setup MCP request handlers
   */
  private setupMcpHandlers() {
    // Register tool list handler
    this.mcpServer.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: getToolDefinitions(),
      };
    });

    // Register tool call handler
    this.mcpServer.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      try {
        const { name, arguments: args } = request.params;
        
        // Get API client from request context (set by middleware)
        const client = (request as any).apiClient;
        if (!client) {
          throw new Error('API client not initialized');
        }
        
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
  }

  /**
   * Setup Express routes
   */
  private setupRoutes() {
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));

    // Health check (no auth required)
    this.app.get('/health', (req: Request, res: Response) => {
      res.json({ 
        status: 'ok', 
        service: 'mcp-iati', 
        oauth: this.config.useBuiltInOAuth ? 'built-in' : 'external',
        auth_methods: this.config.useBuiltInOAuth ? ['oauth', 'x-api-key'] : ['oauth']
      });
    });

    // OAuth 2.0 Protected Resource Metadata (RFC 9728)
    // This endpoint MUST be publicly accessible (no auth required)
    this.app.get('/.well-known/oauth-protected-resource', (req: Request, res: Response) => {
      const authServers = this.config.useBuiltInOAuth
        ? [this.config.resourceUrl] // Self is the auth server
        : this.config.authServerUrl
          ? [this.config.authServerUrl]
          : [];

      const metadata = {
        resource: this.config.resourceUrl,
        authorization_servers: authServers,
      };
      res.json(metadata);
    });

    // Built-in OAuth endpoints (if enabled)
    if (this.builtInOAuth) {
      this.setupBuiltInOAuthRoutes();
    }

    // Protected MCP endpoints - require OAuth token
    const protectedRouter = express.Router();
    
    // Use appropriate auth middleware
    if (this.builtInOAuth) {
      protectedRouter.use(this.builtInOAuthMiddleware());
    } else if (this.oauthValidator) {
      protectedRouter.use(this.oauthValidator.middleware());
      // For external OAuth, set the shared API client
      protectedRouter.use((req, res, next) => {
        (req as any).apiClient = this.client;
        next();
      });
    }

    // MCP JSON-RPC endpoint
    protectedRouter.post('/mcp', async (req: Request, res: Response) => {
      try {
        const request = req.body;
        
        // Route to appropriate MCP handler
        if (request.method === 'tools/list') {
          const response = await this.mcpServer.server.request(
            { method: 'tools/list' },
            ListToolsRequestSchema
          );
          res.json({ jsonrpc: '2.0', id: request.id, result: response });
        } else if (request.method === 'tools/call') {
          const response = await this.mcpServer.server.request(
            request.params,
            CallToolRequestSchema
          );
          res.json({ jsonrpc: '2.0', id: request.id, result: response });
        } else {
          res.status(400).json({
            jsonrpc: '2.0',
            id: request.id,
            error: { code: -32601, message: 'Method not found' },
          });
        }
      } catch (error) {
        console.error('MCP request error:', error);
        res.status(500).json({
          jsonrpc: '2.0',
          id: req.body.id,
          error: {
            code: -32603,
            message: error instanceof Error ? error.message : 'Internal error',
          },
        });
      }
    });

    this.app.use(protectedRouter);

    // 404 handler
    this.app.use((req: Request, res: Response) => {
      res.status(404).json({ error: 'Not found' });
    });
  }

  /**
   * Setup built-in OAuth routes
   */
  private setupBuiltInOAuthRoutes() {
    if (!this.builtInOAuth) return;

    const oauth = this.builtInOAuth;

    // Authorization Server Metadata (RFC 8414)
    this.app.get('/.well-known/oauth-authorization-server', (req: Request, res: Response) => {
      res.json(oauth.getMetadata());
    });

    // JWKS endpoint (for token verification)
    this.app.get('/.well-known/jwks.json', (req: Request, res: Response) => {
      res.json(oauth.getJWKS());
    });

    // Info endpoint (helpful for users)
    this.app.get('/oauth/info', (req: Request, res: Response) => {
      res.json({
        message: 'Built-in OAuth Server - No registration required',
        auth_methods: [
          {
            name: 'OAuth 2.1 (Recommended)',
            description: 'For Claude, OpenAI, and OAuth-compliant clients',
            instructions: {
              client_id: oauth.getFixedClientId(),
              client_secret: 'Your IATI API key from https://developer.iatistandard.org/',
              token_endpoint: `${this.config.resourceUrl}/oauth/token`,
              grant_type: 'client_credentials',
            },
            example: `curl -X POST ${this.config.resourceUrl}/oauth/token -d "grant_type=client_credentials&client_id=${oauth.getFixedClientId()}&client_secret=YOUR_IATI_API_KEY"`,
          },
          {
            name: 'X-API-Key Header',
            description: 'For HuggingChat and clients without OAuth support',
            instructions: {
              header_name: 'X-API-Key',
              header_value: 'Your IATI API key from https://developer.iatistandard.org/',
            },
            example: `curl -X POST ${this.config.resourceUrl}/mcp -H "X-API-Key: YOUR_IATI_API_KEY" -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`,
          },
        ],
      });
    });

    // Token endpoint (Client Credentials Grant)
    // Simplified: client_secret IS the IATI API key
    this.app.post('/oauth/token', (req: Request, res: Response) => {
      try {
        const { grant_type, client_id, client_secret } = req.body;

        if (grant_type !== 'client_credentials') {
          return res.status(400).json({
            error: 'unsupported_grant_type',
            error_description: 'Only client_credentials grant type is supported',
          });
        }

        if (!client_secret) {
          return res.status(400).json({
            error: 'invalid_request',
            error_description: 'client_secret (IATI API key) is required',
          });
        }

        // Validate that we have a client_secret (IATI API key)
        if (!oauth.validateClient(client_id || 'default', client_secret)) {
          return res.status(401).json({
            error: 'invalid_client',
            error_description: 'Invalid client credentials - check your IATI API key',
          });
        }

        // Issue token with the IATI API key encrypted inside
        const accessToken = oauth.issueToken(
          client_id || oauth.getFixedClientId(),
          client_secret,
          3600
        );

        res.json({
          access_token: accessToken,
          token_type: 'Bearer',
          expires_in: 3600,
          scope: 'iati:read',
        });
      } catch (error) {
        console.error('Token issuance error:', error);
        res.status(500).json({
          error: 'server_error',
          error_description: 'Failed to issue token',
        });
      }
    });
  }

  /**
   * Built-in OAuth middleware - validates token and extracts API key
   * Also supports X-API-Key header for clients that don't support OAuth (e.g., HuggingChat)
   */
  private builtInOAuthMiddleware() {
    return async (req: Request, res: Response, next: NextFunction) => {
      if (!this.builtInOAuth) {
        return res.status(500).json({ error: 'OAuth not configured' });
      }

      // Check for X-API-Key header first (for HuggingChat and similar clients)
      const apiKeyHeader = req.headers['x-api-key'];
      if (apiKeyHeader) {
        const apiKey = Array.isArray(apiKeyHeader) ? apiKeyHeader[0] : apiKeyHeader;
        
        // Validate API key format (basic check)
        if (!apiKey || apiKey.length < 10) {
          return res.status(401).json({
            error: 'invalid_api_key',
            message: 'Invalid X-API-Key header',
          });
        }
        
        // Create API client directly with the API key
        const apiClient = new IATIApiClient(apiKey);
        
        // Attach to request for downstream handlers
        (req as any).apiClient = apiClient;
        (req as any).authMethod = 'api-key';
        
        return next();
      }

      // Fall back to OAuth Bearer token authentication
      const authHeader = req.headers.authorization;

      if (!authHeader) {
        return this.sendUnauthorized(res);
      }

      const parts = authHeader.split(' ');
      if (parts.length !== 2 || parts[0] !== 'Bearer') {
        return this.sendUnauthorized(res, 'invalid_request');
      }

      const token = parts[1];

      try {
        const { clientId, apiKey } = this.builtInOAuth.verifyToken(token);
        
        // Create API client with this user's API key
        const apiClient = new IATIApiClient(apiKey);
        
        // Attach to request for downstream handlers
        (req as any).apiClient = apiClient;
        (req as any).clientId = clientId;
        (req as any).authMethod = 'oauth';
        
        next();
      } catch (error) {
        console.error('Token validation failed:', error);
        return this.sendUnauthorized(res, 'invalid_token');
      }
    };
  }

  /**
   * Send 401 Unauthorized with proper WWW-Authenticate header
   */
  private sendUnauthorized(res: Response, error?: string) {
    const resourceMetadataUrl = `${this.config.resourceUrl}/.well-known/oauth-protected-resource`;
    
    let wwwAuthenticate = `Bearer resource="${resourceMetadataUrl}"`;
    if (error) {
      wwwAuthenticate += `, error="${error}"`;
    }

    res.status(401)
      .header('WWW-Authenticate', wwwAuthenticate)
      .json({
        error: error || 'unauthorized',
        message: 'Authorization required',
      });
  }

  /**
   * Start the HTTP server
   */
  async start() {
    return new Promise<void>((resolve) => {
      this.app.listen(this.config.port, () => {
        console.log(`IATI MCP Server running on port ${this.config.port}`);
        console.log(`Resource URL: ${this.config.resourceUrl}`);
        
        if (this.config.useBuiltInOAuth) {
          console.log('OAuth Mode: Built-in (no registration required)');
          console.log(`Token Endpoint: POST ${this.config.resourceUrl}/oauth/token`);
          console.log(`Info/Help: GET ${this.config.resourceUrl}/oauth/info`);
          console.log(`Client ID: "default" (or any string)`);
          console.log(`Client Secret: User's IATI API key`);
        } else {
          console.log(`OAuth Mode: ${this.config.authServerUrl ? 'External' : 'Development (no validation)'}`);
          if (this.config.authServerUrl) {
            console.log(`Auth Server: ${this.config.authServerUrl}`);
          }
        }
        
        console.log(`Protected Resource Metadata: ${this.config.resourceUrl}/.well-known/oauth-protected-resource`);
        resolve();
      });
    });
  }
}

/**
 * Main entry point
 */
async function main() {
  // Get configuration from environment
  const port = Number.parseInt(process.env.PORT || '3000', 10);
  const resourceUrl = process.env.RESOURCE_URL || `http://localhost:${port}`;
  const useBuiltInOAuth = process.env.USE_BUILTIN_OAUTH === 'true';
  const authServerUrl = process.env.AUTH_SERVER_URL;
  const apiKey = process.env.IATI_API_KEY;

  // Validate configuration
  if (!useBuiltInOAuth && !apiKey) {
    throw new Error('IATI_API_KEY environment variable is required when not using built-in OAuth');
  }

  const server = new IATIHttpServer({
    port,
    resourceUrl,
    useBuiltInOAuth,
    authServerUrl: useBuiltInOAuth ? undefined : authServerUrl,
    apiKey,
  });

  await server.start();
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

