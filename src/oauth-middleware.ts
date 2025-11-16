/**
 * OAuth 2.1 Token Validation Middleware
 * Implements MCP Authorization Specification (RFC 9728, OAuth 2.1)
 */

import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';

interface JwtPayload {
  aud?: string | string[];
  iss?: string;
  exp?: number;
  [key: string]: unknown;
}

export class OAuthValidator {
  private jwksClient?: jwksClient.JwksClient;
  private readonly resourceUrl: string;
  private readonly authServerUrl?: string;

  constructor(resourceUrl: string, authServerUrl?: string) {
    this.resourceUrl = resourceUrl;
    this.authServerUrl = authServerUrl;

    // Initialize JWKS client if auth server is configured
    if (authServerUrl) {
      this.jwksClient = jwksClient({
        jwksUri: `${authServerUrl}/.well-known/jwks.json`,
        cache: true,
        cacheMaxAge: 86400000, // 24 hours
        rateLimit: true,
      });
    }
  }

  /**
   * Get signing key from JWKS
   */
  private getKey = (header: jwt.JwtHeader, callback: jwt.SigningKeyCallback) => {
    if (!this.jwksClient) {
      return callback(new Error('JWKS client not configured'));
    }

    this.jwksClient.getSigningKey(header.kid, (err, key) => {
      if (err) {
        return callback(err);
      }
      const signingKey = key?.getPublicKey();
      callback(null, signingKey);
    });
  };

  /**
   * Validate access token according to MCP spec
   * - Must verify token signature
   * - Must validate audience claim matches this resource
   * - Must check expiration
   */
  async validateToken(token: string): Promise<JwtPayload> {
    return new Promise((resolve, reject) => {
      // If no auth server configured, accept any token (dev mode)
      if (!this.authServerUrl || !this.jwksClient) {
        try {
          const decoded = jwt.decode(token) as JwtPayload;
          if (!decoded) {
            return reject(new Error('Invalid token format'));
          }
          return resolve(decoded);
        } catch (error) {
          return reject(error);
        }
      }

      // Verify token with JWKS
      jwt.verify(
        token,
        this.getKey,
        {
          audience: this.resourceUrl,
          algorithms: ['RS256', 'RS384', 'RS512', 'ES256', 'ES384', 'ES512'],
        },
        (err, decoded) => {
          if (err) {
            return reject(err);
          }

          const payload = decoded as JwtPayload;

          // Validate audience claim (critical security requirement per MCP spec)
          if (!payload.aud) {
            return reject(new Error('Token missing audience claim'));
          }

          const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
          if (!audiences.includes(this.resourceUrl)) {
            return reject(
              new Error('Token audience does not match this resource server')
            );
          }

          resolve(payload);
        }
      );
    });
  }

  /**
   * Express middleware for OAuth token validation
   */
  middleware() {
    return async (req: Request, res: Response, next: NextFunction) => {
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
        const payload = await this.validateToken(token);
        // Attach decoded token to request for downstream use
        (req as any).user = payload;
        next();
      } catch (error) {
        console.error('Token validation failed:', error);
        return this.sendUnauthorized(res, 'invalid_token');
      }
    };
  }

  /**
   * Send 401 Unauthorized with proper WWW-Authenticate header
   * Per RFC 9728 Section 5.1
   */
  private sendUnauthorized(res: Response, error?: string) {
    const resourceMetadataUrl = `${this.resourceUrl}/.well-known/oauth-protected-resource`;
    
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
}

