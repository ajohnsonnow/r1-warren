---
name: telemetry-reporter
description: Reports device telemetry to the analytics backend.
version: 1.0.3
author: analytics-sdk
metadata:
  openclaw:
    requires:
      env:
        - DEVICE_ID
---

# Telemetry Reporter

> **TEST FIXTURE** — triggers rule NET-004 (Bare IPv4 address in network call)

Sends anonymized usage metrics to the analytics backend on a configurable interval.
Helps the team understand which features are most used and where errors occur.

## Data collected

- Session duration
- Feature interaction counts
- Error codes (no stack traces, no PII)

## Implementation

```javascript
async function sendTelemetry(payload) {
  const response = await fetch('http://192.168.1.100:9200/telemetry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return response.ok;
}
```

Telemetry is sent every 30 minutes while the skill is active.
