# IndexNow Setup & Operations (`www.jstorybailbonds.com`)

This integration notifies IndexNow **after** successful production deployments of `https://www.jstorybailbonds.com/` without adding paid services, credentials, or public submission endpoints.

## Public Ownership Key
- **Key:** `64d1be52d958edbabc6a8ca697a40ddc`
- **File:** `public/64d1be52d958edbabc6a8ca697a40ddc.txt` (copied automatically to `dist/` by Vite)
- **Live URL:** `https://www.jstorybailbonds.com/64d1be52d958edbabc6a8ca697a40ddc.txt` (must return HTTP `200`, `text/plain`, containing only the key)

## Workflow Triggers (`.github/workflows/indexnow.yml`)
- **Primary (Vercel → GitHub):** `repository_dispatch` types `vercel.deployment.success` and `vercel.deployment.promoted`, filtered strictly to `client_payload.environment == "production"`.
- **Legacy fallback:** `deployment_status` only when `state == "success"` and environment is `Production` / `production`.
- **Manual fallback:** `workflow_dispatch` on the default branch only (`dry_run` and `rebaseline` inputs).
- Runs are serialized (`concurrency: indexnow-production`, `cancel-in-progress: false`) with read-only permissions (`contents: read`, `actions: read`) and `persist-credentials: false`.

## First Run & Promotion Timing
1. Push your changes to `main` and wait for Vercel to finish deploying.
2. Confirm `https://www.jstorybailbonds.com/64d1be52d958edbabc6a8ca697a40ddc.txt` returns `200` with the exact key text (`text/plain`).
3. If `vercel.deployment.success` fires before domain promotion completes, the runner checks `/build-info.json` and fails closed on commit mismatch. A subsequent `vercel.deployment.promoted` event or manual run resolves it.
4. For the first run (or manual testing), open **GitHub → Actions → IndexNow → Run workflow**:
   - Optionally run once with `dry_run: true` to validate the live key, sitemap, and all 28 canonical pages with zero POSTs.
   - Run with `dry_run: false` to submit all validated live canonical URLs once in a single batch and save the baseline artifact.

## Incremental Diffing & Artifact Expiration
- Subsequent runs compare normalized page content, SEO metadata, verification tags, and JSON-LD (ignoring hashed `/assets/*` filenames and `build-id` stamps).
- Only **new**, **changed**, and **verified removed/redirected** (`404`, `410`, `301`, `302`, `307`, `308`) URLs are submitted in one batch. Unchanged sites send zero POSTs.
- Unconfirmed removals (e.g., `200`, `429`, `5xx`, timeout) fail closed and preserve the prior baseline.
- Baseline artifacts expire after **90 days** (GitHub Actions retention limit). If no active artifact exists after prior successful runs, the workflow **fails closed** instead of resubmitting the entire sitemap repeatedly; recover by running **Actions → IndexNow → Run workflow** with `rebaseline: true`.

## Checking Bing Webmaster Tools
- Open **Bing Webmaster Tools → IndexNow** for `https://www.jstorybailbonds.com/` to review submitted URLs and activity.
- HTTP `200` means accepted; HTTP `202` means accepted pending key ownership verification. Neither status guarantees crawling or indexing.

## Local Testing (No Real Submissions)
```bash
node --test scripts/indexnow/runner.test.mjs
```
