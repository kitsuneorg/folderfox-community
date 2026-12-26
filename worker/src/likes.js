const ALLOWED_KINDS = new Set(["theme", "icon"]);
const ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;
const LIKES_CACHE_TTL_SEC = 60;

async function hmacBucketKey(ip, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  // Rotate bucket salt daily so hashes cannot correlate across days.
  const day = new Date().toISOString().slice(0, 10);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`${day}:${ip}`));
  return Array.from(new Uint8Array(sig))
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders,
    },
  });
}

export async function handleGetLikes(request, env, ctx) {
  const cache = caches.default;
  const cacheKey = new Request(new URL("/likes", request.url).toString(), {
    method: "GET",
  });
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const { results } = await env.LIKES_DB.prepare(
    "SELECT kind, id, count FROM likes WHERE count > 0",
  ).all();

  const themes = {};
  const icons = {};
  for (const row of results || []) {
    if (row.kind === "theme") themes[row.id] = row.count;
    else if (row.kind === "icon") icons[row.id] = row.count;
  }

  const resp = jsonResponse(
    { themes, icons },
    200,
    { "Cache-Control": `public, max-age=${LIKES_CACHE_TTL_SEC}, s-maxage=${LIKES_CACHE_TTL_SEC}` },
  );
  ctx.waitUntil(cache.put(cacheKey, resp.clone()));
  return resp;
}

export async function handlePostLike(request, env) {
  if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") {
    return jsonResponse({ error: "expected application/json" }, 415, { "Cache-Control": "no-store" });
  }
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!env.LIKE_RATE_LIMITER || !env.HMAC_SECRET) {
    return jsonResponse({ error: "unavailable" }, 503, { "Cache-Control": "no-store" });
  }
  {
    const bucket = await hmacBucketKey(ip, env.HMAC_SECRET);
    const { success } = await env.LIKE_RATE_LIMITER.limit({ key: bucket });
    if (!success) {
      return jsonResponse({ error: "rate_limited" }, 429, { "Cache-Control": "no-store" });
    }
  }

  if (!request.body || Number(request.headers.get("content-length")) > 1024) {
    return jsonResponse({ error: "invalid_size" }, 413);
  }
  let body;
  try {
    const reader = request.body.getReader();
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let text = "", size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 1024) {
        await reader.cancel();
        return jsonResponse({ error: "invalid_size" }, 413);
      }
      text += decoder.decode(value, { stream: true });
    }
    body = JSON.parse(text + decoder.decode());
  } catch {
    return jsonResponse({ error: "invalid_json" }, 400, { "Cache-Control": "no-store" });
  }

  const kind = typeof body?.kind === "string" ? body.kind : "";
  const id = typeof body?.id === "string" ? body.id : "";
  const delta = body?.delta === 1 ? 1 : body?.delta === -1 ? -1 : 0;

  if (!ALLOWED_KINDS.has(kind) || !ID_RE.test(id) || delta === 0) {
    return jsonResponse({ error: "invalid_payload" }, 400, { "Cache-Control": "no-store" });
  }

  // Only known pre-seeded catalog items can be updated (atomic D1 statement).
  const row = await env.LIKES_DB.prepare(
    "UPDATE likes SET count = MAX(0, count + ?1) WHERE kind = ?2 AND id = ?3 RETURNING count",
  )
    .bind(delta, kind, id)
    .first();

  if (!row) {
    return jsonResponse({ error: "unknown_id" }, 404, { "Cache-Control": "no-store" });
  }

  return jsonResponse(
    { kind, id, count: Number(row.count) },
    200,
    { "Cache-Control": "no-store" },
  );
}
