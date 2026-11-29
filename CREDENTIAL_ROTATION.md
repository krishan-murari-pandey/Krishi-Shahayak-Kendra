# Krishi Sahayak Kendra — Security, Credential Rotation & Deployment Guide

> [!WARNING]
> **Immediate Action Required**: Previous versions of `.env.local` contained plain-text API credentials. Those keys have been purged from the active working tree. If those keys were ever pushed to remote version control (GitHub/GitLab) or shared, they MUST be revoked and re-issued immediately according to the procedure below.

---

## 1. Credential Rotation Procedures

### A. Google Gemini API Key
1. Navigate to [Google AI Studio — API Keys](https://aistudio.google.com/app/apikey).
2. Locate the key previously used in this project.
3. Click the trash icon to **Revoke / Delete** the compromised key.
4. Click **Create API Key** in a new or existing GCP project.
5. In GCP Console, apply API key restrictions (restrict HTTP referrers or IP addresses if possible, and restrict API usage strictly to `Generative Language API`).
6. Set the new key into server environment variables (`GEMINI_API_KEY`).

### B. Kindwise (Plant.id / Crop Health) API Key
1. Log into your [Kindwise Admin Dashboard](https://admin.kindwise.com/).
2. Under **API Keys**, locate the active key.
3. Click **Revoke** or generate a new secret token.
4. Replace `PLANT_DISEASE_API_KEY` in your production deployment settings.

### C. Data.gov.in API Key
1. Log into [Data.gov.in](https://data.gov.in/).
2. Navigate to **My Account > API Key Management**.
3. Regenerate the API token.
4. Update `DATA_GOV_API_KEY` in production secrets.

---

## 2. Production Environment Variables Checklist

The production server requires the following environment variables. In production (`NODE_ENV=production`), the server enforces strict validation on startup and will terminate immediately if default or weak secrets are detected.

| Variable Name | Required in Prod | Description | Example / Recommendation |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | **Yes** | Execution mode | `production` |
| `JWT_SECRET` | **Yes** | Key for signing user authentication tokens | Minimum 32-character high-entropy hex/base64 string. Generated via `openssl rand -hex 32` |
| `KEY_ENCRYPTION_SECRET` | **Yes** | Key for AES-256-GCM encryption of user-saved AI keys | Minimum 32-character high-entropy string. Generated via `openssl rand -hex 32` |
| `MONGODB_URI` | **Yes** | Production MongoDB cluster connection string | `mongodb+srv://user:pass@cluster.mongodb.net/ksk?retryWrites=true&w=majority` |
| `FRONTEND_URL` | **Yes** | Allowed CORS origin for browser requests | `https://krishisahayak.example.com` |
| `PORT` | Optional | Server listening port | `8787` (default) |
| `GEMINI_API_KEY` | Optional | Server-wide fallback Gemini AI key | Recommended if farmers do not provide individual keys |
| `DATA_GOV_API_KEY` | Optional | Government mandi price snapshot data key | For live market price integrations |

> [!CAUTION]
> In `NODE_ENV=production`, if `JWT_SECRET` or `KEY_ENCRYPTION_SECRET` is missing or matches development strings (`ksk-jwt-secret`, `dev-secret`, etc.), the server **fails safely and exits with status 1** to prevent running with insecure tokens.

---

## 3. Deployment Architecture & File System Safety

### Dual-Storage Architecture (MongoDB + Local Fallback)
- **Production Mode**: Always connect to MongoDB via `MONGODB_URI`. MongoDB is required for device authentication, TTL telemetry retention (90-day automatic index eviction), and multi-tenant farmer data isolation.
- **Serverless / Read-Only Environments (Vercel, AWS Lambda)**:
  `server/utils/helpers.js` encapsulates all local file operations (`writeLocalDb`) within try-catch blocks. If running on a platform with an ephemeral or read-only `/var/task` or root filesystem where MongoDB is unavailable, write errors will log an advisory message without unhandled crashes.

---

## 4. Key Security Controls Implemented in the Codebase

1. **Strict Role Verification**: Role escalation during registration is blocked; users cannot register as `admin`. Roles are strictly server-bounded to `buyer` or `seller`.
2. **Access Control & IDOR Protection**:
   - `DELETE /api/products/:id` validates seller ownership before permitting deletion.
   - `GET /api/iot/readings/:deviceId` checks farmer ownership before serving telemetry.
   - Settings keys (`/api/settings/gemini-key`) are locked to the authenticated JWT session identity.
3. **Stored XSS Prevention**: All frontend dashboards (`BuyerDashboard`, `SellerDashboard`, `SellerProfile`, `AdminDashboard`) escape user-provided crop names, descriptions, seller names, and contact fields using `escapeHtml()`.
4. **IoT Device Token Authentication**: IoT telemetry submissions require matching `x-device-token` headers; sensor values are clamped against physical biological limits.
5. **No Commits of Secrets**: `.gitignore` strictly excludes `.env` and `.env.*`.

