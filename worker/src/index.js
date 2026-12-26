import { handleGetLikes, handlePostLike } from "./likes.js";
import { designFields } from "./design.mjs";
const ROLES = ["bg", "panel", "fg", "muted", "border", "hover"];
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const MAX_BODY = 16 * 1024;
const RATE_LIMIT_MAX = 3;
const RATE_LIMIT_WINDOW_S = 3600;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
    },
  });
}

function slugify(name) {
  const s = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return s || "theme";
}

async function checkRateLimit(request) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const cache = caches.default;
  const key = new Request(`https://rate.internal/submit/${encodeURIComponent(ip)}`);
  const hit = await cache.match(key);
  let count = 0;
  if (hit) {
    count = parseInt(await hit.text(), 10) || 0;
  }
  if (count >= RATE_LIMIT_MAX) {
    return false;
  }
  await cache.put(
    key,
    new Response(String(count + 1), {
      headers: { "cache-control": `public, max-age=${RATE_LIMIT_WINDOW_S}` },
    }),
  );
  return true;
}

async function gh(env, method, apiPath, body) {
  const res = await fetch(`https://api.github.com${apiPath}`, {
    method,
    headers: {
      authorization: `Bearer ${env.GITHUB_TOKEN}`,
      accept: "application/vnd.github+json",
      "user-agent": "folderfox-theme-submit-worker",
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `GitHub API ${res.status}`);
  }
  return data;
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "POST, OPTIONS",
          "access-control-allow-headers": "content-type",
        },
      });
    }
    const url = new URL(request.url);
    if (url.pathname === "/likes" && request.method === "GET") return handleGetLikes(request, env, ctx);
    if (url.pathname === "/like" && request.method === "POST") return handlePostLike(request, env);
    if (request.method !== "POST" || url.pathname !== "/submit") {
      return json({ ok: false, error: "Not found" }, 404);
    }
    if (!env.GITHUB_TOKEN) {
      return json({ ok: false, error: "Server is not configured" }, 503);
    }
    const len = parseInt(request.headers.get("content-length") || "0", 10);
    if (len > MAX_BODY) {
      return json({ ok: false, error: "Payload too large" }, 413);
    }
    const raw = await request.text();
    if (raw.length > MAX_BODY) {
      return json({ ok: false, error: "Payload too large" }, 413);
    }
    let payload;
    try {
      payload = JSON.parse(raw);
    } catch {
      return json({ ok: false, error: "Invalid JSON" }, 400);
    }

    let design;
    try { design = designFields(payload); } catch (e) {
      return json({ ok: false, error: e.message }, 400);
    }
    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    if (!name || [...name].length > 40 || /\p{Cc}/u.test(name)) {
      return json({ ok: false, error: "Theme name must be 1..=40 printable characters" }, 400);
    }
    const author =
      typeof payload.author === "string" && payload.author.trim()
        ? payload.author.trim().replace(/[\x00-\x1f]/g, "").slice(0, 48)
        : "anonymous";
    const mode = payload.mode === "dark" || payload.mode === "light" ? payload.mode : null;
    if (!mode) {
      return json({ ok: false, error: "mode must be 'dark' or 'light'" }, 400);
    }
    const c = payload.colors;
    if (!c || typeof c !== "object") {
      return json({ ok: false, error: "Missing colors object" }, 400);
    }
    const cleanColors = {};
    for (const role of [...ROLES, "accent"]) {
      if (typeof c[role] !== "string" || !HEX_RE.test(c[role])) {
        return json({ ok: false, error: `Invalid colors.${role} (expected #RRGGBB)` }, 400);
      }
      cleanColors[role] = c[role].toLowerCase();
    }

    if (!(await checkRateLimit(request))) {
      return json({ ok: false, error: "Rate limit exceeded (max 3 submissions per hour)" }, 429);
    }

    const owner = env.GITHUB_OWNER || "kitsuneorg";
    const repo = env.GITHUB_REPO || "folderfox-community";
    const base = env.GITHUB_BASE || "main";
    const stamp = Date.now().toString(36);
    const slug = slugify(name);
    const fileSlug = `${slug}-${stamp.slice(-4)}`;
    const branch = `submit/${fileSlug}`;
    const filePath = `themes/${fileSlug}.json`;
    const themeJson = JSON.stringify({ ...design, name, author, mode, colors: cleanColors }, null, 2) + "\n";
    const contentB64 = btoa(unescape(encodeURIComponent(themeJson)));

    try {
      const ref = await gh(env, "GET", `/repos/${owner}/${repo}/git/ref/heads/${base}`);
      const baseSha = ref.object.sha;
      await gh(env, "POST", `/repos/${owner}/${repo}/git/refs`, {
        ref: `refs/heads/${branch}`,
        sha: baseSha,
      });
      await gh(env, "PUT", `/repos/${owner}/${repo}/contents/${filePath}`, {
        message: `feat(themes): add ${name} by ${author}`,
        content: contentB64,
        branch,
      });
      const prBody = [
        `Submitted from FolderFox.`,
        ``,
        `- **Name:** ${name}`,
        `- **Author:** ${author}`,
        `- **Mode:** ${mode}`,
        `- **Colors:** \`bg ${cleanColors.bg}\` · \`panel ${cleanColors.panel}\` · \`fg ${cleanColors.fg}\` · \`muted ${cleanColors.muted}\` · \`border ${cleanColors.border}\` · \`hover ${cleanColors.hover}\` · \`accent ${cleanColors.accent}\``,
        ``,
        `Merge this PR to publish the theme to the FolderFox catalog automatically.`,
      ].join("\n");
      const pr = await gh(env, "POST", `/repos/${owner}/${repo}/pulls`, {
        title: `Theme: ${name} (${mode}) by ${author}`,
        head: branch,
        base,
        body: prBody,
      });
      return json({ ok: true, pr_url: pr.html_url, pr_number: pr.number }, 201);
    } catch (err) {
      return json({ ok: false, error: String(err.message || err) }, 502);
    }
  },
};
