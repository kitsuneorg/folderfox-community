-- FolderFox Community Catalog Privacy-First Likes (Cloudflare D1)
-- Atomic counter table; pre-seeded from kitsuneorg/folderfox-community indexes.
-- Zero accounts, zero raw IPs, zero telemetry.

CREATE TABLE IF NOT EXISTS likes (
    kind  TEXT NOT NULL CHECK (kind IN ('theme', 'icon')),
    id    TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0),
    PRIMARY KEY (kind, id)
);

CREATE INDEX IF NOT EXISTS idx_likes_kind ON likes (kind);
