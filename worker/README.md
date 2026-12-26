# FolderFox Theme Submit Worker

Accepts `POST /submit` from FolderFox and opens a Pull Request in `kitsuneorg/folderfox-community` for maintainer review.

## Deploy (3 commands)

1. Create a GitHub **Fine-grained Personal Access Token** scoped **only** to `kitsuneorg/folderfox-community` with permissions:
   - **Contents:** Read and write
   - **Pull requests:** Read and write
2. Deploy to Cloudflare Workers:
   ```bash
   cd worker
   npx wrangler login
   npx wrangler secret put GITHUB_TOKEN
   npx wrangler deploy
   ```
3. Copy the deployed `https://folderfox-theme-submit.<your-subdomain>.workers.dev/submit` URL into `src/theme_store.rs` (`SUBMIT_URL`) in FolderFox (or set `FOLDERFOX_THEME_SUBMIT_URL` env var for testing).
