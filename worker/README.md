# FolderFox community Worker

`POST /submit` validates a theme and opens a pull request in `kitsuneorg/folderfox-community`. Names are limited to 40 Unicode characters. Theme Schema v2 uses `design_version: 2` and preserves surface, layout and state colors. Validation rules are shared with the index builder.

`GET /likes` returns the nonzero theme and icon counts, cached for 60 seconds. `POST /like` accepts a known catalog ID, a kind of `theme` or `icon`, and a delta of 1 or -1. Counts cannot fall below zero. This anonymous counter does not enforce one vote per person. Rate limiting uses a daily HMAC bucket. The likes table contains no IP addresses.

## Deployment

Run from the worker directory with Wrangler 4 and access to the target account. For a new environment create a D1 database, set the database ID and rate limiter namespace in wrangler.toml, then configure two Worker secrets. Use a fine-grained GITHUB_TOKEN scoped to this repository with contents and pull requests write access, and an independently generated random HMAC_SECRET. Keep both in Cloudflare Secrets.

```sh
npx wrangler d1 execute folderfox-catalog-likes --remote --file=schema.sql
node seed.mjs > /tmp/folderfox-seed.sql
npx wrangler d1 execute folderfox-catalog-likes --remote --file=/tmp/folderfox-seed.sql
npx wrangler deploy --dry-run
npx wrangler deploy
```

Repeat the seed step after publishing new themes or icon packs. It preserves existing counts. Review retired IDs separately. To roll back the Worker, use Wrangler rollback with the previous version ID and retain the database.
