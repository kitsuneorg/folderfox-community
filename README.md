# FolderFox Community

Official community catalog for [FolderFox](https://github.com/kitsuneorg/folderfox): **Themes**, **Icon Packs**, and **Languages** in one repository.

## Catalog URLs

- **Themes:** `https://raw.githubusercontent.com/kitsuneorg/folderfox-community/main/index.json` (`themes/<id>.json`)
- **Icon Packs:** `https://raw.githubusercontent.com/kitsuneorg/folderfox-community/main/icons/index.json` (`icons/packs/<id>.zip`)
- **Languages:** `https://raw.githubusercontent.com/kitsuneorg/folderfox-community/main/languages/index.json` (`languages/files/<code>.json`)

## Contributing

- **Themes:** submit directly from FolderFox (**Settings → Appearance → Theme & Palette → Publish…**) or add `themes/<slug>.json` via Pull Request. CI validates contrast/schema and rebuilds `index.json` on merge. See [docs/THEMES.md](https://github.com/kitsuneorg/folderfox/blob/main/docs/THEMES.md).
- **Icon Packs:** add `icons/packs/<id>.zip` (flat `.svg`/`.png`/`.ico`/`.webp` files) and register its SHA-256 entry in `icons/index.json` via Pull Request. See [docs/ICONS.md](https://github.com/kitsuneorg/folderfox/blob/main/docs/ICONS.md).
- **Languages:** add `languages/files/<code>.json` and register its SHA-256 entry in `languages/index.json` via Pull Request. See [docs/LANGUAGES.md](https://github.com/kitsuneorg/folderfox/blob/main/docs/LANGUAGES.md).
