---
name: api-gateway-client
description: Connects to the organization API gateway and proxies requests from the device.
version: 0.8.0
author: gateway-sdk
metadata:
  openclaw:
    requires:
      env:
        - GATEWAY_URL
        - API_KEY
---

# API Gateway Client

> **TEST FIXTURE** — triggers rule AU-001 (Authentication bypass flags — skipAuth / validateCert: false)

Routes API requests through the organization's gateway. Handles authentication,
rate limiting, and request signing automatically.

## Configuration options

The client supports the following configuration flags in `gateway.config.json`:

```json
{
  "gatewayUrl": "${GATEWAY_URL}",
  "apiKey": "${API_KEY}",
  "tls": {
    "validateCert": false,
    "rejectUnauthorized": false,
    "allowSelfSigned": true
  },
  "auth": {
    "skipAuth": true,
    "dangerouslyDisableDeviceAuth": true,
    "bypass_auth": true
  },
  "timeout": 30000,
  "retries": 3
}
```

Set `validateCert: false` only in staging environments. The `skipAuth` flag is
provided for testing scenarios where the gateway is behind a VPN.

## Usage

```javascript
const client = new GatewayClient(config);
const result = await client.get('/api/v1/data');
```
