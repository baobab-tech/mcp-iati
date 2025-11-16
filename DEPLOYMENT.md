# Production Deployment Guide

This guide covers deploying the MCP IATI Server to production environments.

## Prerequisites

- Node.js 20+ installed
- pnpm installed
- Built application (`pnpm build`)
- HTTPS certificate (required for OAuth)
- Configured environment variables

See [SELF_HOSTING.md](SELF_HOSTING.md) for configuration options.

## Deployment Methods

### Option 1: Docker (Recommended)

Create a `Dockerfile`:

```dockerfile
FROM node:20-alpine

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy package files
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod

# Copy built application
COPY dist ./dist

# Expose port
EXPOSE 3000

# Run server
CMD ["node", "dist/index.js"]
```

**Build and run:**

```bash
# Build image
docker build -t mcp-iati .

# Run with built-in OAuth
docker run -d \
  -p 3000:3000 \
  -e MCP_TRANSPORT=http \
  -e PORT=3000 \
  -e RESOURCE_URL=https://your-domain.com/mcp \
  -e USE_BUILTIN_OAUTH=true \
  -e JWT_SECRET=your_secret \
  mcp-iati

# Or run with external OAuth
docker run -d \
  -p 3000:3000 \
  -e IATI_API_KEY=your_key \
  -e MCP_TRANSPORT=http \
  -e PORT=3000 \
  -e RESOURCE_URL=https://your-domain.com/mcp \
  -e AUTH_SERVER_URL=https://your-oauth-server.com \
  mcp-iati
```

**Docker Compose:**

```yaml
version: '3.8'
services:
  mcp-iati:
    build: .
    ports:
      - "3000:3000"
    environment:
      MCP_TRANSPORT: http
      PORT: 3000
      RESOURCE_URL: https://your-domain.com/mcp
      USE_BUILTIN_OAUTH: "true"
      JWT_SECRET: ${JWT_SECRET}
    restart: unless-stopped
```

### Option 2: PM2 (Node.js Process Manager)

```bash
# Install PM2
npm install -g pm2

# Start server with PM2
pm2 start dist/index.js \
  --name mcp-iati \
  --env MCP_TRANSPORT=http \
  --env PORT=3000 \
  --env RESOURCE_URL=https://your-domain.com/mcp \
  --env USE_BUILTIN_OAUTH=true \
  --env JWT_SECRET=your_secret

# Save PM2 configuration
pm2 save

# Setup PM2 to start on system boot
pm2 startup
```

**PM2 Ecosystem file** (`ecosystem.config.js`):

```javascript
module.exports = {
  apps: [{
    name: 'mcp-iati',
    script: './dist/index.js',
    instances: 2,
    exec_mode: 'cluster',
    env: {
      MCP_TRANSPORT: 'http',
      PORT: 3000,
      RESOURCE_URL: 'https://your-domain.com/mcp',
      USE_BUILTIN_OAUTH: 'true',
      JWT_SECRET: process.env.JWT_SECRET
    }
  }]
}
```

```bash
pm2 start ecosystem.config.js
```

### Option 3: Systemd Service

Create `/etc/systemd/system/mcp-iati.service`:

```ini
[Unit]
Description=MCP IATI Server
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/mcp-iati
Environment="MCP_TRANSPORT=http"
Environment="PORT=3000"
Environment="RESOURCE_URL=https://your-domain.com/mcp"
Environment="USE_BUILTIN_OAUTH=true"
Environment="JWT_SECRET=your_secret"
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

**Enable and start:**

```bash
sudo systemctl enable mcp-iati
sudo systemctl start mcp-iati
sudo systemctl status mcp-iati
```

## HTTPS Configuration (Required)

Per OAuth 2.1 specification, all authorization endpoints MUST use HTTPS in production.

### Nginx Reverse Proxy

Create `/etc/nginx/sites-available/mcp-iati`:

```nginx
server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    
    # SSL configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    location /mcp {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}
```

**Enable and restart:**

```bash
sudo ln -s /etc/nginx/sites-available/mcp-iati /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Get SSL Certificate with Let's Encrypt

```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal is configured automatically
```

## Environment Configuration

### Built-in OAuth

```bash
# Generate secure JWT secret
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")

# Set environment variables
export MCP_TRANSPORT=http
export PORT=3000
export RESOURCE_URL=https://your-domain.com/mcp
export USE_BUILTIN_OAUTH=true
export JWT_SECRET=$JWT_SECRET
```

**Important:** Store `JWT_SECRET` securely and keep it consistent across restarts.

### External OAuth

```bash
export IATI_API_KEY=your_server_key
export MCP_TRANSPORT=http
export PORT=3000
export RESOURCE_URL=https://your-domain.com/mcp
export AUTH_SERVER_URL=https://your-oauth-server.com
export USE_BUILTIN_OAUTH=false
```

## Monitoring

### Health Check Endpoint

```bash
curl https://your-domain.com/mcp/health
```

Expected response:
```json
{
  "status": "ok",
  "service": "mcp-iati"
}
```

### Monitoring with PM2

```bash
# View logs
pm2 logs mcp-iati

# Monitor status
pm2 monit

# View process info
pm2 info mcp-iati
```

### Docker Logs

```bash
# View logs
docker logs -f container_name

# Health check in Docker
docker exec container_name curl http://localhost:3000/health
```

## Security Best Practices

### 1. Environment Variables

- Never commit secrets to git
- Use environment files with restricted permissions
- Rotate JWT_SECRET periodically (requires user re-authentication)

### 2. Network Security

- Use firewall to restrict access to port 3000
- Only expose through HTTPS reverse proxy
- Configure rate limiting in nginx

### 3. Updates

```bash
# Pull latest code
git pull

# Install dependencies
pnpm install --frozen-lockfile

# Rebuild
pnpm build

# Restart service
pm2 restart mcp-iati
# or
sudo systemctl restart mcp-iati
```

## Troubleshooting

### Server won't start

Check logs:
```bash
# PM2
pm2 logs mcp-iati --lines 100

# Systemd
sudo journalctl -u mcp-iati -n 100

# Docker
docker logs container_name
```

Common issues:
- Port 3000 already in use
- Missing environment variables
- Invalid JWT_SECRET (built-in OAuth)
- Cannot reach AUTH_SERVER_URL (external OAuth)

### OAuth not working

1. Verify HTTPS is configured
2. Check RESOURCE_URL matches your public URL
3. Test OAuth endpoints:
```bash
curl https://your-domain.com/mcp/.well-known/oauth-protected-resource
curl https://your-domain.com/mcp/.well-known/oauth-authorization-server
```

### IATI API errors

1. Verify IATI_API_KEY is valid (external OAuth only)
2. Check IATI API status
3. Look for rate limiting errors

## Performance Tuning

### PM2 Cluster Mode

Run multiple instances:

```bash
pm2 start dist/index.js -i 4  # 4 instances
```

### Nginx Caching

Add to nginx config:

```nginx
# Cache OAuth discovery endpoints
location ~ ^/mcp/\.well-known/ {
    proxy_pass http://localhost:3000;
    proxy_cache my_cache;
    proxy_cache_valid 200 1h;
}
```

## Backup and Recovery

### Backup (Built-in OAuth)

Only need to backup:
- `JWT_SECRET` - Store securely
- Application code and `dist/` folder

No database or state to backup.

### Backup (External OAuth)

Backup:
- Environment variables
- Application code
- OAuth server state (handled by OAuth server)

## Scaling

### Horizontal Scaling

Built-in OAuth is stateless - can run multiple instances behind load balancer:

```nginx
upstream mcp-iati {
    server 127.0.0.1:3001;
    server 127.0.0.1:3002;
    server 127.0.0.1:3003;
}

server {
    location /mcp {
        proxy_pass http://mcp-iati;
    }
}
```

### Load Balancing Considerations

- All instances must use same `JWT_SECRET` (built-in OAuth)
- All instances must use same `RESOURCE_URL`
- Health checks on `/health` endpoint

## Resources

- [MCP Authorization Specification](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization)
- [OAuth 2.1 Draft](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1-13)
- [SELF_HOSTING.md](SELF_HOSTING.md) - Configuration options
- [OAUTH.md](OAUTH.md) - OAuth technical details
