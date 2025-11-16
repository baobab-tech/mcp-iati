/**
 * Built-in OAuth 2.1 Authorization Server
 * 
 * Simplified OAuth server where:
 * - Client secret = IATI API key (user's own key)
 * - No registration required - users just provide their IATI key
 * - Server issues JWT tokens containing encrypted API key
 * - Works with standard OAuth clients (Claude, HF, etc.)
 */

import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';

interface TokenPayload {
  iss: string;
  sub: string; // client_id (can be anything, typically "default")
  aud: string;
  exp: number;
  iat: number;
  iati_key: string; // Encrypted IATI API key
}

export class BuiltInOAuthServer {
  private readonly issuer: string;
  private readonly audience: string;
  private readonly jwtSecret: string;
  private readonly FIXED_CLIENT_ID = 'default';

  constructor(resourceUrl: string) {
    this.issuer = resourceUrl;
    this.audience = resourceUrl;
    
    // Generate or use JWT signing secret
    this.jwtSecret = process.env.JWT_SECRET || this.generateSecret();
    
    if (!process.env.JWT_SECRET) {
      console.warn('Warning: JWT_SECRET not set. Using generated secret (will not persist across restarts).');
      console.warn('Set JWT_SECRET environment variable for production.');
    }
  }

  /**
   * Generate a secure random secret
   */
  private generateSecret(): string {
    return crypto.randomBytes(64).toString('hex');
  }

  /**
   * Encrypt IATI API key for storage in JWT
   */
  private encryptApiKey(apiKey: string): string {
    const cipher = crypto.createCipheriv(
      'aes-256-gcm',
      crypto.scryptSync(this.jwtSecret, 'salt', 32),
      Buffer.alloc(16, 0)
    );
    let encrypted = cipher.update(apiKey, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag();
    return `${encrypted}:${authTag.toString('hex')}`;
  }

  /**
   * Decrypt IATI API key from JWT
   */
  private decryptApiKey(encryptedKey: string): string {
    const [encrypted, authTagHex] = encryptedKey.split(':');
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      crypto.scryptSync(this.jwtSecret, 'salt', 32),
      Buffer.alloc(16, 0)
    );
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  /**
   * Validate client credentials
   * In this simplified model, any client_id is accepted
   * The client_secret is treated as the IATI API key
   */
  validateClient(clientId: string, clientSecret: string): boolean {
    // Accept any client_id as long as there's a secret (IATI API key)
    return !!clientSecret && clientSecret.length > 0;
  }

  /**
   * Issue access token (Client Credentials Grant)
   * Token contains encrypted IATI API key from client_secret
   */
  issueToken(clientId: string, iatiApiKey: string, expiresIn = 3600): string {
    // Use provided clientId or default
    const effectiveClientId = clientId || this.FIXED_CLIENT_ID;

    const now = Math.floor(Date.now() / 1000);
    const payload: TokenPayload = {
      iss: this.issuer,
      sub: effectiveClientId,
      aud: this.audience,
      iat: now,
      exp: now + expiresIn,
      iati_key: this.encryptApiKey(iatiApiKey),
    };

    return jwt.sign(payload, this.jwtSecret, { algorithm: 'HS256' });
  }

  /**
   * Verify and decode token
   * Returns the IATI API key for this request
   */
  verifyToken(token: string): { clientId: string; apiKey: string } {
    try {
      const payload = jwt.verify(token, this.jwtSecret, {
        audience: this.audience,
        issuer: this.issuer,
      }) as TokenPayload;

      const apiKey = this.decryptApiKey(payload.iati_key);

      return {
        clientId: payload.sub,
        apiKey: apiKey,
      };
    } catch (error) {
      throw new Error(`Token verification failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get authorization server metadata (RFC 8414)
   */
  getMetadata() {
    return {
      issuer: this.issuer,
      token_endpoint: `${this.issuer}/oauth/token`,
      grant_types_supported: ['client_credentials'],
      token_endpoint_auth_methods_supported: ['client_secret_post', 'client_secret_basic'],
      response_types_supported: [],
      scopes_supported: ['iati:read'],
      // Note: No registration_endpoint - registration not required
    };
  }

  /**
   * Get JWKS (for token verification by clients if needed)
   */
  getJWKS() {
    // For HS256, we don't expose the secret, so JWKS is minimal
    // In production, consider using RS256 with public/private keys
    return {
      keys: [
        {
          kty: 'oct',
          use: 'sig',
          alg: 'HS256',
          // Secret is not exposed in JWKS for symmetric algorithms
        },
      ],
    };
  }

  /**
   * Get the fixed client ID for user reference
   */
  getFixedClientId(): string {
    return this.FIXED_CLIENT_ID;
  }
}

