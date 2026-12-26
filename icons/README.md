# Fox icon packs

FolderFox 0.9.0 can install these packs from the icon catalog in Appearance settings. Each ZIP contains 303 extension mappings, a folder icon and a fallback file icon. Related extensions share artwork. The file manager uses a single folder icon for all directories.

| Pack | Visual treatment |
| --- | --- |
| Fox Fluent | Layered pages and shaded badges |
| Fox Material | Solid colors with a folded corner |
| Fox Minimal | Monochrome outlines |
| Fox Developer | Dark tiles with language and file labels |
| Fox Pastel | Rounded tiles and soft colors |
| Fox Glass | Translucent overlapping surfaces |

The original vector paths and lettering are defined in [the generator](../scripts/fox-icons.py). No external fonts or third-party artwork are needed. Run `python3 scripts/fox-icons.py` from the repository root to regenerate the six packs and their index entries. Keep the original publication dates on rebuilds. Seed new IDs following the [Worker instructions](../worker/README.md).

## Interface icons

Each pack also contains 170 optional monochrome interface masks (475 SVG files total).
FolderFox 0.9.0 uses only file icons. Builds supporting interface packs resolve
`ui-search.svg` and other `ui-*.svg` files independently of file extensions.
Reinstall a pack to get the new files.

The interface masks adapt Lucide via gpui-kit-assets 1.1.0. Each SVG carries the
upstream ISC and MIT notices. To rebuild, first fetch the FolderFox Cargo
dependencies into the default Cargo home. The generator reads the installed
gpui-kit-assets 1.1.0 crate and [the UI asset list](../scripts/ui-icons.txt).
