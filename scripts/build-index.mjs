#!/usr/bin/env node
import { designFields } from "../worker/src/design.mjs";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const CHECK_ONLY = process.argv.includes("--check");
const THEMES_DIR = path.resolve("themes");
const INDEX_PATH = path.resolve("index.json");
const RAW_BASE = "https://raw.githubusercontent.com/kitsuneorg/folderfox-community/main/themes";
const ROLES = ["bg", "panel", "fg", "muted", "border", "hover"];
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const MAX_BYTES = 16 * 1024;

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const chan = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * chan((n >> 16) & 255) + 0.7152 * chan((n >> 8) & 255) + 0.0722 * chan(n & 255);
}

function contrast(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const files = fs.readdirSync(THEMES_DIR).filter((f) => f.endsWith(".json")).sort();
const entries = [];
const errors = [];

for (const file of files) {
  const id = file.slice(0, -5);
  if (!SLUG_RE.test(id)) {
    errors.push(`${file}: invalid filename slug (expected lowercase a-z0-9_-)`);
    continue;
  }
  const full = path.join(THEMES_DIR, file);
  const raw = fs.readFileSync(full);
  if (raw.length > MAX_BYTES) {
    errors.push(`${file}: exceeds ${MAX_BYTES} bytes`);
    continue;
  }
  let data;
  try {
    data = JSON.parse(raw.toString("utf8"));
  } catch (e) {
    errors.push(`${file}: invalid JSON: ${e.message}`);
    continue;
  }
  try { designFields(data); } catch (e) {
    errors.push(file + ": " + e.message);
    continue;
  }
  const name = typeof data.name === "string" ? data.name.trim() : "";
  if (!name || [...name].length > 40 || /\p{Cc}/u.test(name)) {
    errors.push(`${file}: name must be 1..=40 printable characters`);
    continue;
  }
  const author = typeof data.author === "string" ? data.author.trim().slice(0, 48) : "community";
  if (data.mode !== "dark" && data.mode !== "light") {
    errors.push(`${file}: mode must be "dark" or "light"`);
    continue;
  }
  const c = data.colors;
  if (!c || typeof c !== "object") {
    errors.push(`${file}: missing colors object`);
    continue;
  }
  const colors = [];
  let bad = false;
  for (const role of ROLES) {
    if (typeof c[role] !== "string" || !HEX_RE.test(c[role])) {
      errors.push(`${file}: colors.${role} must be #RRGGBB`);
      bad = true;
    } else {
      colors.push(c[role].toLowerCase());
    }
  }
  if (typeof c.accent !== "string" || !HEX_RE.test(c.accent)) {
    errors.push(`${file}: colors.accent must be #RRGGBB`);
    bad = true;
  }
  if (bad) continue;
  const fgRatio = contrast(colors[2], colors[0]);
  if (fgRatio < 3.0) {
    errors.push(`${file}: fg/bg contrast ratio ${fgRatio.toFixed(2)}:1 is below 3.0:1`);
    continue;
  }
  const sha256 = crypto.createHash("sha256").update(raw).digest("hex");
  entries.push({
    id,
    ...(data.design_version === 2 ? { design_version: 2 } : {}),
    published_at: new Date(execFileSync("git", ["log", "--diff-filter=A", "-1", "--format=%aI", "--", "themes/" + file], { encoding: "utf8" }).trim() || Date.now()).toISOString(),
    name,
    author: author || "community",
    dark: data.mode === "dark",
    colors,
    accent: c.accent.toLowerCase(),
    url: `${RAW_BASE}/${file}`,
    sha256,
  });
}

if (errors.length > 0) {
  for (const err of errors) console.error("ERROR:", err);
  process.exit(1);
}

console.log(`Validated ${entries.length} themes.`);
if (!CHECK_ONLY) {
  const out = {
    version: 1,
    updated_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
    themes: entries,
  };
  fs.writeFileSync(INDEX_PATH, JSON.stringify(out, null, 2) + "\n");
  console.log(`Wrote ${INDEX_PATH}`);
}
