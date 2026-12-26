"""Rebuild the six original FolderFox SVG sets. Run from repository root."""
from pathlib import Path
import hashlib
import json
import zipfile

ROOT = Path('icons')
STYLES = ['Fluent', 'Material', 'Minimal', 'Developer', 'Pastel', 'Glass']
# Each row contains an accent, a 16-unit optical glyph and extension aliases.
GROUPS = """
eea12d|M1 4h5l2 2h7v8H1Z|folder
73839b|M4 1h5l3 3v11H4ZM9 1v4h3|file
2378d9|M2 3h12M2 7h12M2 11h8|txt text log rtf nfo info rst org tex srt vtt ass lrc
2565cf|M1 3l3 10 4-7 4 7 3-10|doc docx docm odt ott pages wps dot dotx
099568|M2 2h12v12H2ZM2 6h12M2 10h12M7 2v12|xls xlsx xlsm xlsb ods csv tsv numbers xltx
e56b28|M1 2h14v9H1ZM8 11v4M5 15h6M5 8l3-3 2 2 2-2|ppt pptx pptm odp key pps ppsx
df3947|M2 14Q8 10 8 3Q8 -1 6 3Q5 9 13 11Q16 10 13 9Q5 8 2 14Z|pdf xps oxps
ac5c36|M8 4Q5 1 1 2v11Q5 12 8 15Q11 12 15 13V2Q11 1 8 4v11|epub mobi azw azw3 fb2 djvu cbz cbr
129c89|M1 13l5-7 4 5 2-3 3 5ZM11 3a1 1 0 1 0 2 0a1 1 0 1 0-2 0|png jpg jpeg jpe jfif bmp gif tif tiff webp avif heic heif ico icns raw cr2 cr3 nef arw dng raf rw2 jxl tga exr hdr ppm pgm pbm qoi
cb4b8a|M8 1l6 8-4 5H6L2 9ZM8 1v7M7 9h2|svg svgz ai eps ps cdr fig sketch afdesign
2867b5|M1 5l7-4 7 4-7 4ZM1 9l7 4 7-4|psd psb xcf kra ora afphoto indd
8251d6|M3 2l11 6-11 6Z|mp4 mkv mov avi webm flv m4v mpeg mpg wmv 3gp m2ts mts ogv vob rmvb asf divx
d23d84|M6 12V4l8-2v8M6 12a2.3 2 0 1 1-4.6 0a2.3 2 0 1 1 4.6 0M14 10a2.3 2 0 1 1-4.6 0a2.3 2 0 1 1 4.6 0|mp3 wav flac aac ogg opus m4a wma aiff ape alac mid midi mka ac3 aif m4b amr
8354b6|M1 3h9M1 7h6M1 11h4M10 8l5 3-5 3Z|m3u m3u8 pls cue xspf
c08019|M6 1h2M8 4h2M6 7h2M6 10h4l1 5H5Z|zip rar 7z tar gz bz2 xz tgz zst lz lz4 lzma tbz2 txz cab arj bz lha jar war xpi
4e79aa|M15 8a7 7 0 1 1-14 0a7 7 0 1 1 14 0M10 8a2 2 0 1 1-4 0a2 2 0 1 1 4 0|iso img dmg vhd vhdx vdi vmdk qcow2 bin nrg
4986a4|M1 4l7-3 7 3v8l-7 3-7-3ZM1 4l7 4 7-4M8 8v7|exe msi msix appx deb rpm apk ipa pkg appimage flatpak snap dll so dylib
9451c3|M2 5Q2 0 8 0Q14 0 14 5V11Q14 16 8 16Q2 16 2 11ZM2 5Q8 10 14 5M2 9Q8 14 14 9|sql sqlite sqlite3 db db3 mdb accdb parquet dbf
157a78|M2 3h12M2 8h12M2 13h12M5 1v4M11 6v4M7 11v4|ini cfg conf config prefs properties env reg toml yaml yml lock service desktop
1a9c74|M2 3l5 5-5 5M9 13h6|sh bash zsh fish bat cmd ps1 psm1 ksh run
c95633|M5 4L1 8l4 4M11 4l4 4-4 4M10 1L6 15|rs html htm css scss sass less xml xsl vue svelte php erb astro
2878c8|M5 4L1 8l4 4M11 4l4 4-4 4M10 1L6 15|py pyw pyc pyi cpp c cc h hpp cxx cs ts tsx go lua dart ipynb r
ba8110|M5 4L1 8l4 4M11 4l4 4-4 4M10 1L6 15|js jsx mjs cjs java kt kts swift rb pl scala groovy gradle zig
c08623|M6 1Q4 1 4 4T1 8Q4 8 4 12T6 15M10 1Q12 1 12 4T15 8Q12 8 12 12T10 15|json json5 jsonl geojson ndjson
327aa5|M1 13V3l4 6 4-6v10M13 3v9m-2-2 2 3 2-3|md mdx markdown
aa4b71|M1 13L6 2l5 11M3 9h6M13 5v8|ttf otf woff woff2 eot ttc
4b779d|M4 7V5a4 4 0 1 1 8 0v2M2 7h12v8H2ZM8 10v2|pem cer crt p12 pfx gpg asc sig minisig kdbx
cb6432|M2 4l6-3 6 3v8l-6 3-6-3ZM2 4l6 4 6-4M8 8v7|obj fbx stl glb gltf blend dae 3ds step stp dwg dxf
337abe|M1 3h14v10H1ZM1 3l7 6 7-6|eml msg mbox
066eaf|M3 1h10v14H3ZM3 5h10M6 9h1M10 9h1M6 12h1|ics ical
"""
# Compact monoline letterforms for developer labels, independent of system fonts.
LETTERS = dict(zip("ABCDEFGHIJKLMNOPQRSTUVWXYZ", [
"M0 7L2 0 4 7M1 4H3","M0 0v7h2Q6 6 2 3.5Q6 1 2 0ZM0 3.5h2","M4 0H1L0 1v5l1 1h3",
"M0 0v7h2l2-2V2L2 0Z","M4 0H0v7h4M0 3.5h3","M4 0H0v7M0 3h3","M4 0H0v7h4V4H2",
"M0 0v7M4 0v7M0 3h4","M0 0h4M2 0v7M0 7h4","M4 0v5Q4 8 0 6","M0 0v7M4 0L0 4l4 3","M0 0v7h4",
"M0 7V0l2 4 2-4v7","M0 7V0l4 7V0","M0 1L1 0h2l1 1v5L3 7H1L0 6Z","M0 7V0h4v4H0",
"M0 0h4v7H0ZM2 5l3 3","M0 7V0h4v4H0m2 0 2 3","M4 0H0v3l4 1v3H0","M0 0h4M2 0v7",
"M0 0v6l1 1h2l1-1V0","M0 0l2 7 2-7","M0 0v7l2-4 2 4V0","M0 0l4 7M4 0L0 7","M0 0l2 4 2-4M2 4v3","M0 0h4L0 7h4"]))

def mix(color, target, ratio):
    return '#' + ''.join(f'{round(int(color[i:i+2],16)*(1-ratio)+target*ratio):02x}' for i in (0,2,4))


def draw(style, stem, color, glyph):
    light, dark = mix(color, 255, .65), mix(color, 0, .35)
    mid = '#' + color
    folder = stem == 'folder'
    sheet = 'M5 5Q5 2 8 2H19L27 10V27Q27 30 24 30H8Q5 30 5 27Z'
    fold = 'M19 2V8Q19 10 21 10H27'
    tab = 'M2 9Q2 6 5 6H12L16 10H27Q30 10 30 13V25Q30 28 27 28H5Q2 28 2 25Z'
    front = 'M2 15Q2 12 5 12H27Q30 12 30 15V25Q30 28 27 28H5Q2 28 2 25Z'
    parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" stroke-linecap="round" stroke-linejoin="round">']
    def path(d, fill, extra=''):
        parts.append(f'<path d="{d}" fill="{fill}" {extra}/>')
    def grad(name, a, b):
        parts.append(f'<defs><linearGradient id="{name}" x2="75%" y2="100%"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient></defs>')
        return f'url(#{name})'
    def mark(ink, x=8, y=10, scale=1, weight=2):
        path(glyph, 'none', f'stroke="{ink}" stroke-width="{weight}" transform="translate({x} {y}) scale({scale})"')
    if style == 'Fluent':
        if folder:
            path(tab, '#da7812')
            path('M5 9H13L16 12H27V20H5Z','#fff2c6')
            path(front, grad('f','#ffe68d','#f69a12'))
            path('M5 13H26','none','stroke="#fff9cc"')
        else:
            path(sheet, grad('p','#f9fcff',light),f'stroke="{light}"')
            path(fold,mid)
            path('M3 15Q3 11 7 11H18Q22 11 22 15V25Q22 29 18 29H7Q3 29 3 25Z',grad('b',mid,dark))
            mark('white',5.5,13,.87,2.2)
    elif style == 'Material':
        if folder:
            path(tab,'#ec8e08')
            path('M2 12H30V25Q30 28 27 28H5Q2 28 2 25Z','#ffbf26')
        else:
            path('M5 2H19L27 10V30H5Z',mid)
            path('M19 10H27V18Z',dark,'opacity=".46"')
            path('M19 2V10H27Z',light)
            mark('white',8,11,1,2.25)
    elif style == 'Minimal':
        line = 'stroke="#79899f" stroke-width="1.9"'
        path(tab if folder else sheet,'none',line)
        path('M2 13H30' if folder else fold,'none',line)
        if not folder:
            mark('#79899f',9,12,.87,2)
    elif style == 'Developer':
        border=mix(color,255,.32)
        path(tab if folder else 'M3 5L6 2H23L29 8V27L26 30H3Z','#192236',f'stroke="{border}" stroke-width="1.6"')
        if folder:
            path('M2 13H30V26H2Z','#304565')
            path('M9 16L13 19L9 22M16 22H22','none','stroke="#ffbd58" stroke-width="2"')
        else:
            path('M7 7h8','none',f'stroke="{border}" stroke-width="3"')
            tag={'html':'HT','jsx':'JSX','tsx':'TSX','swift':'SW','java':'JV','vue':'VUE','json':'JSN','scss':'SCS','rust':'RS','yaml':'YML','dart':'DT','zig':'ZIG','scala':'SC'}.get(stem,stem).upper()
            if len(tag)<=3 and tag.isalpha() and stem not in 'png jpg gif zip rar mp3 mp4 sh txt'.split():
                scale=1.25 if len(tag)==3 else 1.65
                x=16-(len(tag)*6-2)*scale/2
                for i,c in enumerate(tag):
                    path(LETTERS[c],'none',f'stroke="{border}" stroke-width="1.35" transform="translate({x+i*6*scale} {19-3.5*scale}) scale({scale})"')
            else:
                mark(border,8,11)
    elif style == 'Pastel':
        if folder:
            path(tab,'#e69b88')
            path(front,'#ffcead')
            path('M12 19Q13 23 16 19Q19 23 20 19','none','stroke="#a65449" stroke-width="1.6"')
        else:
            parts.append(f'<rect x="2" y="2" width="28" height="28" rx="10" fill="{light}"/>')
            mark(dark,7,7,1.125,2.1)
    else:
        if folder:
            path(tab,grad('t','#9561ff','#349bea'))
            path('M6 10L25 7L28 21H6Z','#ddfaff','opacity=".85"')
        else:
            path('M4 8L22 2L29 24L11 30Z',grad('t',mid,light))
        path(front if folder else 'M4 10Q4 6 8 6H24Q28 6 28 10V26Q28 30 24 30H8Q4 30 4 26Z',
             grad('g','#e7fbff', '#68bafa' if folder else mid),'fill-opacity=".76" stroke="#d4f7ff" stroke-width="1.3"')
        if not folder:
            mark(mix(color,0,.59),8,10)
        path('M6 15H24' if folder else 'M8 9H18','none','stroke="white" opacity=".8" stroke-width="1.4"')
    return ''.join(parts)+'</svg>'


def ui_masks(style):
    """Adapt bundled Lucide geometry to GPUI's foreground-tinted alpha masks."""
    from xml.etree import ElementTree as ET
    source = next((Path.home()/'.cargo/registry/src').glob('*/gpui-kit-assets-1.1.0'))
    license_text = (source/'LICENSE-LUCIDE').read_text().replace('---', '')
    assert '--' not in license_text
    ET.register_namespace('', 'http://www.w3.org/2000/svg')
    stroke, scale, cap, join, backdrop = {
        'Fluent': ('2.25', .94, 'round', 'round', ''),
        'Material': ('2.65', .94, 'butt', 'miter', ''),
        'Minimal': ('1.5', 1, 'round', 'round', ''),
        'Developer': ('2.05', .88, 'square', 'miter',
                      '<path d="M1 7V1H7M17 23H23V17" stroke="currentColor" stroke-width="1.7" opacity=".58"/>'),
        'Pastel': ('2.5', .79, 'round', 'round',
                   '<rect width="24" height="24" rx="9" fill="currentColor" opacity=".19"/>'),
        'Glass': ('2.1', .78, 'round', 'round',
                  '<rect x=".65" y=".65" width="22.7" height="22.7" rx="6" fill="currentColor" fill-opacity=".09" stroke="currentColor" stroke-opacity=".46"/>'
                  '<path d="M2 7Q2 2 7 2H17Q21 2 22 6L2 13Z" fill="currentColor" opacity=".15"/>'),
    }[style]
    for name in Path('scripts/ui-icons.txt').read_text().splitlines():
        svg = ET.parse(source/'assets'/name).getroot()
        assert svg.get('viewBox') == '0 0 24 24'
        for el in svg.iter():
            el.attrib.pop('class', None)
            el.attrib.pop('id', None)
            if style == 'Material' and el.tag.endswith('rect'):
                el.set('rx', '.65')
                el.set('ry', '.65')
        fill = svg.get('fill', 'none')
        tint = ''
        if (fill == 'none' and style in ('Fluent', 'Material')
                and any(el.tag.endswith(('rect', 'circle', 'polygon')) or
                        el.get('d', '').lower().endswith('z') for el in svg)):
            fill = 'currentColor'
            tint = 'fill-opacity=".26"' if style == 'Fluent' else 'fill-opacity=".49"'
        if style == 'Developer':
            for el in svg.iter():
                if el.tag.endswith('rect'):
                    el.set('rx', '0')
                    el.set('ry', '0')
        offset = round(12*(1-scale), 3)
        shapes = ''.join(ET.tostring(child, encoding='unicode') for child in svg)
        mask = (f'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">'
                f'<!-- Adapted from Lucide via gpui-kit-assets 1.1.0.\n{license_text}\n-->'
                f'{backdrop}<g transform="translate({offset} {offset}) scale({scale})" '
                f'fill="{fill}" {tint} stroke="currentColor" stroke-width="{stroke}" '
                f'stroke-linecap="{cap}" stroke-linejoin="{join}">{shapes}</g></svg>')
        yield 'ui-'+Path(name).name, mask


def build():
    index = ROOT/'index.json'
    data = json.loads(index.read_text())
    for style in STYLES:
        slug = 'fox-'+style.lower()
        target = ROOT/'packs'/f'{slug}.zip'
        names = set()
        with zipfile.ZipFile(target,'w') as archive:
            for row in GROUPS.strip().splitlines():
                color, glyph, aliases = row.split('|')
                for stem in aliases.split():
                    assert stem not in names
                    names.add(stem)
                    info = zipfile.ZipInfo(stem+'.svg', (2026,12,26,0,0,0))
                    info.external_attr = 0o100644 << 16
                    archive.writestr(info,draw(style,stem,color,glyph),zipfile.ZIP_DEFLATED)
            for filename, mask in ui_masks(style):
                info = zipfile.ZipInfo(filename, (2026,12,26,0,0,0))
                info.external_attr = 0o100644 << 16
                archive.writestr(info, mask, zipfile.ZIP_DEFLATED)
                names.add(filename[:-4])
        entry = dict(id=slug,name='Fox '+style,author='FolderFox',count=len(names),
                     published_at='2026-12-26T22:34:31Z',
                     url='https://raw.githubusercontent.com/kitsuneorg/folderfox-community/main/'+str(target),
                     sha256=hashlib.sha256(target.read_bytes()).hexdigest())
        current = next((p for p in data['packs'] if p['id']==slug),None)
        if current is None:
            data['packs'].append(entry)
        else:
            current.update(entry)
        print(style,len(names),'icons')
    index.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')


if __name__ == '__main__':
    build()
