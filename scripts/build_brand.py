"""Rebuild the outlined wordmark, favicons and press kit.

Requires fonttools[woff], Playwright for Python and a locally installed Chrome.
Only needed for changes to the identity, not for the static page build.
"""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "assets"
BRAND = ASSETS / "brand"
INK = "#191917"
PAPER = "#fffaf1"
ORANGE = "#ff521f"
NAME = "LunarithmAI"


def symbol(ink):
    return f'''<g transform="translate(36 38) rotate(-27)">
  <path d="M-38 0A38 8 0 0 1 38 0" fill="none" stroke="{ink}" stroke-width="2.9"/>
  <circle r="25.5" fill="{ORANGE}"/>
  <path d="M-38 0A38 8 0 0 0 38 0" fill="none" stroke="{ink}" stroke-width="3.8"/>
</g>
<path d="M55 1C56.4 7.3 57.6 8.6 63.8 10C57.6 11.4 56.4 12.7 55 19C53.6 12.7 52.4 11.4 46.2 10C52.4 8.6 53.6 7.3 55 1Z" fill="{ink}"/>'''


def wordmark():
    font = instantiateVariableFont(TTFont(ASSETS / "geist.woff2"), {"wght": 680})
    glyphs = font.getGlyphSet()
    scale = 41 / font["head"].unitsPerEm
    pen = SVGPathPen(glyphs, ntos=lambda n: f'{n:.3f}'.rstrip('0').rstrip('.') or '0')
    x = 80
    spacing = {"ri": -2, "it": -1.2, "th": -1.8, "mA": -1.05, "AI": -1.25}
    for i, char in enumerate(NAME):
        glyph = glyphs[font.getBestCmap()[ord(char)]]
        glyph.draw(TransformPen(pen, (scale, 0, 0, -scale, x, 51.5)))
        x += glyph.width * scale + spacing.get(NAME[i:i+2], -2.25)
    return round(x + 3), pen.getCommands()


def svg(body, width=72):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="72" viewBox="0 0 {width} 72" role="img" aria-label="{NAME}">
{body}
</svg>
'''


def build():
    width, letters = wordmark()
    favicon = '<style>:root{color:' + INK + '}@media(prefers-color-scheme:dark){:root{color:' + PAPER + '}}</style>'
    (ASSETS / 'favicon.svg').write_text(svg(favicon + symbol('currentColor')), encoding="utf-8")
    with sync_playwright() as pw, ZipFile(BRAND / 'lunarithm-brand-kit.zip', 'w', ZIP_DEFLATED) as kit:
        browser = pw.chromium.launch(channel="chrome")
        page = browser.new_page(device_scale_factor=12)
        for color, ink in [('dark', INK), ('light', PAPER)]:
            for kind in ['mark', 'lockup']:
                name = f'{kind}-{color}'
                body = symbol(ink)
                if kind == "lockup":
                    body += f'\n<path fill="{ink}" d="{letters}"/>'
                w = width if kind == 'lockup' else 72
                markup = svg(body, w)
                (BRAND / f'{name}.svg').write_text(markup, encoding="utf-8")
                page.set_viewport_size({"width": w, "height": 72})
                page.set_content('<style>body{margin:0}svg{display:block}</style>' + markup)
                page.screenshot(path=BRAND / f'{name}.png', omit_background=True)
                for kind_ext in ['svg', 'png']:
                    path = BRAND / f'{name}.{kind_ext}'
                    kit.write(path, path.name)
        browser.close()
        kit.writestr("README.txt", "LunarithmAI\n\nUse the dark lettering on light surfaces and the light lettering on dark surfaces. "
                     "The SVG files contain outlines and require no external fonts.\n\n"
                     f"Vermilion  {ORANGE}\nInk        {INK}\nIvory      {PAPER}\n\n"
                     "Wordmark set in Geist. Font license included.\n")
        kit.write(ASSETS / "geist-license.txt", "geist-license.txt")


if __name__ == "__main__":
    build()
