# Operations Runbook — The Warren Backend

**Last updated:** June 22, 2026

---

## Pre-Deployment Checklist

- [ ] Python 3.10+ installed, verified with `python --version`
- [ ] PostgreSQL 13+ running, verified with `psql --version`
- [ ] `pip install -r backend/requirements.txt` completed
- [ ] `.env` file populated with required vars (see DEPLOYMENT.md § Step 3)
- [ ] Database tables initialized (DEPLOYMENT.md § Step 2)
- [ ] Cloudflare Tunnel token confirmed in `.env`

---

## Startup (Local Development)

```bash
cd E:\VS_Studio\rabbit-r1-skillz\backend
python -m uvicorn main:app --host 127.0.0.1 --port 7001 --reload
```

**Expected output:**
```
Uvicorn running on http://127.0.0.1:7001
Application startup complete
```

---

## Startup (Production with Cloudflare Tunnel)

```bash
# Terminal 1: Backend
cd E:\VS_Studio\rabbit-r1-skillz\backend
python -m uvicorn main:app --host 127.0.0.1 --port 7001 --workers 1

# Terminal 2: Cloudflare Tunnel
cloudflared tunnel run r1-backend
```

**CRITICAL:** Always use `--workers 1`. Rate limiter, replay cache, and job queue are in-memory and not shared across workers.

---

## Health Check

### Local
```bash
curl http://127.0.0.1:7001/api/health
```

### Production
```bash
curl https://backend.yourdomain.com/api/health
```

**Expected response:**
```json
{"status": "ok", "timestamp": "2026-06-22T14:30:00Z"}
```

---

## Log Locations

| Component | Log Location |
|-----------|--------------|
| Uvicorn (stdout) | Console output / systemd journal |
| FastAPI (structlog) | Stdout, JSON-formatted |
| Audit trail | PostgreSQL: `request_audit` table |
| Cloudflare | Cloudflare Dashboard → Analytics |

### View audit trail
```bash
psql -d r1_backend -c "
  SELECT device_id, method, endpoint, status_code, timestamp 
  FROM request_audit 
  ORDER BY timestamp DESC 
  LIMIT 20;
"
```

---

## Secret Rotation Checklist

### When to Rotate
- Monthly (recommended schedule)
- After suspected breach
- Before any public infrastructure change
- When off-boarding a team member

### Rotation Procedure

#### 1. BACKEND_MASTER_SECRET
```bash
# 1. Generate new secret (32 bytes, base64)
python -c "import secrets; print(secrets.token_urlsafe(32))"

# 2. Save old secret temporarily (for rollback)
export OLD_SECRET=$(grep BACKEND_MASTER_SECRET .env | cut -d= -f2)

# 3. Update .env
sed -i "s/BACKEND_MASTER_SECRET=.*/BACKEND_MASTER_SECRET=<new-secret>/" .env

# 4. Restart backend
pkill -f "uvicorn main:app" || true
python -m uvicorn main:app --host 127.0.0.1 --port 7001 --workers 1 &

# 5. Verify health check passes
sleep 2 && curl http://127.0.0.1:7001/api/health || echo "FAILED"

# 6. Document in CHANGE_LOG.md (date, rotation reason)
```

#### 2. REGISTRATION_TOKEN
```bash
# Same procedure as BACKEND_MASTER_SECRET
# This token is used by /api/register endpoint for device registration
```

#### 3. DATABASE_URL password
```bash
# In PostgreSQL:
ALTER ROLE postgres WITH PASSWORD 'newpassword';

# Update .env:
sed -i "s/DATABASE_URL=.*/DATABASE_URL=postgresql:\/\/postgres:newpassword@localhost:5432\/r1_backend/" .env

# Restart backend and verify audit logs still write
psql -d r1_backend -c "SELECT 1 FROM request_audit LIMIT 1;" || echo "DB connection failed"
```

---

## Rollback Procedure

If deployment fails or an invalid secret is deployed:

### Option 1: Rollback via .env
```bash
# Restore old .env from git
git checkout backend/.env

# Restart backend
pkill -f "uvicorn main:app" || true
python -m uvicorn main:app --host 127.0.0.1 --port 7001 --workers 1 &

# Verify health
curl http://127.0.0.1:7001/api/health
```

### Option 2: Rollback a Commit
```bash
# If code change caused the issue
git log --oneline -5
git revert <commit-hash>  # Creates a new revert commit
git push origin main

# Redeploy
pkill -f "uvicorn main:app"
git pull origin main
python -m uvicorn main:app --host 127.0.0.1 --port 7001 --workers 1 &
```

---

## Maintenance Windows

### Schedule
- **Monthly**: Security patches, dependency updates (Renovate)
- **Weekly**: Audit log review, error monitoring
- **Daily**: Health check (automated via cron)

### During Maintenance
1. Post-incident message to users (if applicable)
2. Drain existing connections (SIGTERM, wait 30s)
3. Update code/secrets
4. Restart backend and verify health check
5. Monitor audit logs for 5 minutes post-restart

### Zero-downtime deployments (future)
- Use a load balancer in front of multiple backend instances
- Blue-green deployment with DNS switch
- Currently not implemented (single-instance only)

---

## Monitoring

### Automated Health Check (cron)
```bash
# Add to crontab: crontab -e
*/5 * * * * curl -s http://127.0.0.1:7001/api/health || echo "ALERT: Backend offline" | mail -s "Backend Down" ops@example.com
```

### Weekly Audit Summary
```sql
-- Run this query weekly to detect anomalies
SELECT 
  device_id, 
  COUNT(*) as total_requests,
  COUNT(CASE WHEN status_code >= 400 THEN 1 END) as errors,
  MIN(timestamp) as first_request,
  MAX(timestamp) as last_request
FROM request_audit
WHERE timestamp > NOW() - INTERVAL '7 days'
GROUP BY device_id
ORDER BY total_requests DESC;
```

---

## Troubleshooting

### Backend won't start
```bash
# Check Python version
python --version  # should be 3.10+

# Check port 7001 is not in use
netstat -tuln | grep 7001  # (or lsof -i :7001 on macOS/Linux)

# Check PostgreSQL connection
psql -h localhost -U postgres -d r1_backend -c "SELECT 1;" || echo "DB unreachable"

# Check .env variables
grep -E "BACKEND_MASTER_SECRET|REGISTRATION_TOKEN|DATABASE_URL" .env
```

### Database connection refused
```bash
# Start PostgreSQL
# macOS/Linux: brew services start postgresql
# Windows: net start postgresql-14 (or in Services.msc)
# Docker: docker-compose up -d postgres

# Verify connection
psql -h localhost -U postgres
```

### Rate limiter too strict
Edit `backend/rate_limit.py`, adjust the `RATE_LIMITS` dict, restart backend.

### Cloudflare Tunnel not connecting
```bash
# Verify tunnel token
echo $CLOUDFLARE_TUNNEL_TOKEN | head -c 20

# Test connectivity
cloudflared tunnel --url http://127.0.0.1:7001

# Check Cloudflare Dashboard → Zero Trust → Tunnels for status
```

---

## Incident Playbook

| Incident | Action |
|----------|--------|
| **Unauthorized access attempt** | Review audit logs; check device_id; revoke device if needed |
| **Rate limit abuse** | Identify device_id in audit table; decrease quota or block device |
| **Backend crash** | Check logs for errors; restart with `python -m uvicorn main:app ...` |
| **Database full** | Purge old audit logs: `DELETE FROM request_audit WHERE timestamp < NOW() - INTERVAL '90 days';` |
| **Prompt injection detected** | Review LLM responses in audit log; patch safe_prompt.py if needed |

---

## Command Reference

| Task | Command |
|------|---------|
| Start backend | `python -m uvicorn main:app --host 127.0.0.1 --port 7001 --workers 1` |
| Stop backend | `pkill -f "uvicorn main:app"` |
| Restart backend | `pkill -f "uvicorn main:app" && sleep 2 && python -m uvicorn main:app ...` |
| Health check | `curl http://127.0.0.1:7001/api/health` |
| View audit logs | `psql -d r1_backend -c "SELECT * FROM request_audit ORDER BY timestamp DESC LIMIT 50;"` |
| Rotate secrets | Follow "Secret Rotation Checklist" above |
| Purge old logs | `DELETE FROM request_audit WHERE timestamp < NOW() - INTERVAL '90 days';` |

---

**Contact:** anthony.johnson.now@gmail.com  
**Escalation:** File a GitHub Security Advisory if security issue detected
