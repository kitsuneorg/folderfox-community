# FolderFox Themes

Community theme catalog for [FolderFox](https://github.com/kitsuneorg/folderfox).

- **Catalog index:** `https://raw.githubusercontent.com/kitsuneorg/folderfox-themes/main/index.json`
- **Submit from FolderFox:** **Settings → Appearance → Theme & Palette → Publish…** (opens a PR here automatically for review).
- **Submit manually:** add `themes/<slug>.json` and open a Pull Request. CI validates the palette and rebuilds `index.json` on merge.

## Theme JSON format

```json
{
  "name": "Midnight Fox",
  "author": "kitsuneorg",
  "mode": "dark",
  "colors": {
    "bg": "#10141c",
    "panel": "#171d28",
    "fg": "#e6ebf5",
    "muted": "#94a0b8",
    "border": "#273145",
    "hover": "#1f2838",
    "accent": "#e5714a"
  }
}
```
