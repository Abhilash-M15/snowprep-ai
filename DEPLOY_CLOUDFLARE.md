# Deploying SnowPrep AI to Cloudflare Pages + KV (Free for Lifetime)

## Why Cloudflare Pages + KV?
- **Free Tier (No Credit Card Required):** Unlimited static bandwidth, 100,000 Pages Function requests/day, and free KV storage for backing up previous question sets on the server.
- **24/7 Availability:** Accessible from any device/browser even when your local PC is offline.

## Option 1: Zero-CLI Browser Setup (Recommended)
1. **Create a free GitHub repo** (e.g. `snowprep-ai`) and upload all files from `C:\Users\abhil\.gemini\antigravity\scratch\snowprep-ai` (including the `functions/`, `data/`, `engine/` folders, `index.html`, `styles.css`, `app.js`, and `wrangler.toml`).
2. **Sign in to Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → select your `snowprep-ai` repository.
   - **Build command:** *(leave empty)*
   - **Build output directory:** `.`
3. **Create the Free Server Backup Store (KV):**
   - Go to **Storage & Databases** → **KV** → **Create a namespace** → name it `QUESTIONS_KV`.
4. **Bind KV to your Pages Function:**
   - Open your `snowprep-ai` Pages project → **Settings** → **Functions** → **KV namespace bindings** → **Add binding**:
     - Variable name: `QUESTIONS_KV`
     - KV namespace: `QUESTIONS_KV`
   - Trigger a **Retry deployment** (or push a commit) so the binding takes effect.
5. Open your live `https://snowprep-ai.pages.dev` URL from any device!

## Option 2: CLI Deploy (if `node` / `wrangler` is installed)
```bash
npx wrangler kv namespace create QUESTIONS_KV
# Paste the returned id into wrangler.toml
npx wrangler pages deploy . --project-name snowprep-ai
```
