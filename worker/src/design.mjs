const range = max => n => Number.isFinite(n) && n >= 0 && n <= max;
const oneOf = (...values) => value => values.includes(value);
const color = value => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
const tint = value => value === null || color(value);
const fields = {
  surface: {
    mode: oneOf("solid", "blur", "mica", "wallpaper"),
    opacity: range(1), rim: range(1), tint_top: tint, tint_bottom: tint,
    solid_files: value => typeof value === "boolean",
    contrast_policy: oneOf("warn", "protect", "high_contrast"),
  },
  layout: {
    radius: range(14), islands_gap: range(12),
    density: oneOf("compact", "normal", "cozy"),
    border_style: oneOf("none", "hairline", "crisp"),
    selection_style: oneOf("fill", "outline", "left_bar", "pill"),
    tab_style: oneOf("attached", "underline", "pill"),
  },
  states: { raised: color, selection: color, danger: color },
};

export function designFields(theme) {
  if (!theme || typeof theme !== "object" || Array.isArray(theme)) throw Error("Expected theme object");
  if ("schema_version" in theme) throw Error("Use design_version");
  const v2 = "design_version" in theme;
  if (v2 && theme.design_version !== 2) throw Error("Unsupported design_version");
  const result = v2 ? { design_version: 2 } : {};
  if (v2) {
    const allowed = ["name", "author", "mode", "colors", "design_version", ...Object.keys(fields)];
    if (Object.keys(theme).some(k => !allowed.includes(k))) throw Error("Unknown theme field");
    if (Object.keys(theme.colors ?? {}).some(k => !["bg","panel","fg","muted","border","hover","accent"].includes(k)))
      throw Error("Unknown color role");
  }
  for (const [section, rules] of Object.entries(fields)) {
    const obj = theme[section];
    if (obj == null) continue;
    if (!v2 && section !== "states") throw Error("Missing design_version");
    if (typeof obj !== "object" || Array.isArray(obj)) throw Error("Invalid " + section);
    for (const [key, value] of Object.entries(obj)) {
      if (!Object.hasOwn(rules, key) || !rules[key](value)) throw Error("Invalid " + section + "." + key);
    }
    if (section === "states" && Object.keys(obj).length !== 3) throw Error("Incomplete states");
    result[section] = obj;
  }
  return result;
}
