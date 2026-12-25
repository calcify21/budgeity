# Render Server Keep-Alive Cron

The Budgeity AI backend (`server/`) runs on **Render Free Tier** (`https://budgeity-ai-server.onrender.com`), which sleeps after ~15 minutes of inactivity.

## Current Setup (cron-job.org)

Instead of GitHub Actions (which gets HTTP `429 Too Many Requests` from Render's edge on shared Azure runner IPs), keep-alive pings are managed externally via **[cron-job.org](https://cron-job.org)**.

| Setting | Value |
|---|---|
| **Title** | Keep Render Server For Budgeity Alive |
| **Account Email** | `9395@mvn43.onmicrosoft.com` |
| **URL** | `https://budgeity-ai-server.onrender.com/ping` |
| **Enable job** | On |
| **Save responses in job history** | Off |
| **Execution schedule** | Every **10 minutes** (`*/10 * * * *`) |
| **Schedule expires** | Off |
| **Time zone** | `UTC` |
| **Request method** | `GET` |
| **Requires HTTP authentication** | Off |
| **Headers** | None |
| **Request body** | Empty |
| **Timeout** | `30` seconds |
| **Treat redirects (3xx) as success** | Off |
| **Notify on failure** | On (after `1` failure) |
| **Notify on recovery** | Off |
| **Notify when disabled** | On |
| **Notify on TLS cert expiry** | On (`7` days before expiry) |
| **Notify via** | All notification channels |

## Why We Removed GitHub Actions

Previously, `.github/workflows/keep-alive.yml` ran every 10 minutes on GitHub-hosted runners (`ubuntu-latest`) to ping `https://budgeity-ai-server.onrender.com/ping`. It was removed because runs failed with:

```text
Server responded with HTTP 429
##[error]Server returned HTTP 429
Process completed with exit code 1.
```

- **Cause:** The `429 Too Many Requests` response came from Render's edge/proxy in ~0.3s (before reaching the app, since `/ping` has no rate limiter). GitHub Actions runs on shared Azure egress IPs (e.g., `westus3`) used by many other repos pinging `*.onrender.com`, so those IPs get rate-limited.
- **Impact:** A `429` blocked at the edge never reaches the server and fails to reset Render's 15-minute idle timer, causing repeated failed workflow alerts while wasting GitHub Actions minutes.
- **Fix:** Moved the keep-alive job to **cron-job.org**, which uses cleaner IPs and fires reliably on schedule.

## Troubleshooting

1. Open `https://budgeity-ai-server.onrender.com/ping` in a browser — it should return `{"status":"ok","ts":...}`.
2. If cron-job.org reports failures:
   - Check **Render Dashboard → `budgeity-ai-server` → Logs**.
   - Confirm the service isn't paused or out of free monthly instance hours (750 hrs/month).
   - If the Render URL ever changes, update it in both **cron-job.org** and the frontend's `VITE_AI_BACKEND_URL`.
