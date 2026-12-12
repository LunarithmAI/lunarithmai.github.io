"""Generate the studio homepage and each product detail page with the stdlib."""
from html import escape
import json
from pathlib import Path

WORK = Path(__file__).resolve().parent
DIST = WORK.parent
PRODUCTS = json.loads((WORK / "product-content.json").read_text(encoding="utf-8-sig"))
GITHUB = "https://github.com/LunarithmAI"
ORIGIN = "https://lunarithmai.github.io"
CATEGORIES = list(dict.fromkeys(p["category"] for p in PRODUCTS))
ICONS = {
    "github": '<path fill="currentColor" stroke="none" d="M12 .95a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.53v-2.08c-3.08.66-3.73-1.31-3.73-1.31-.5-1.28-1.23-1.62-1.23-1.62-1.01-.68.08-.67.08-.67 1.11.08 1.7 1.14 1.7 1.14.99 1.7 2.6 1.2 3.24.92.1-.72.39-1.2.71-1.48-2.46-.28-5.05-1.23-5.05-5.48 0-1.21.43-2.2 1.14-2.98-.12-.28-.49-1.41.11-2.94 0 0 .93-.3 3.05 1.14a10.64 10.64 0 0 1 5.55 0c2.12-1.44 3.05-1.14 3.05-1.14.6 1.53.23 2.66.11 2.94a4.28 4.28 0 0 1 1.14 2.98c0 4.26-2.59 5.2-5.07 5.48.4.35.76 1.02.76 2.05v3.05c0 .29.2.64.77.53A11.1 11.1 0 0 0 12 .95Z"/>',
    "cube": '<path d="m12 2.6 8.4 4.8v9.3L12 21.4l-8.4-4.7V7.4L12 2.6Z M3.8 7.5 12 12l8.2-4.5 M12 12v9"/>',
    "menu": '<path d="M4 8h16M4 16h16"/>',
    "close": '<path d="m6 6 12 12M18 6 6 18"/>',
    "download": '<path d="M12 3v11m-4-4 4 4 4-4M5 16v4h14v-4"/>',
    "arrow-up": '<path d="M12 21V3M4 11l8-8 8 8"/>',
    "arrow-down": '<path d="M12 3v18m-8-8 8 8 8-8"/>',
    "arrow-left": '<path d="M21 12H3m8-8-8 8 8 8"/>',
    "arrow-right": '<path d="M3 12h18m-8-8 8 8-8 8"/>',
    "arrow-out": '<path d="M5 19 19 5M5 5h14v14"/>',
    "star": '<path stroke-width="3.3" stroke-linecap="butt" d="M12 0v24M0 12h24M3.51 3.51l16.98 16.98m0-16.98L3.51 20.49"/>',
}


def icon(key, size=18):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" '
            f'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
            f'stroke-linejoin="round" aria-hidden="true">{ICONS[key]}</svg>')


def brand(prefix, color="dark"):
    return (f'<a class="brand" href="{prefix}index.html" aria-label="LunarithmAI home">'
            f'<img src="{prefix}assets/brand/lockup-{color}.svg" width="311" height="72" alt="LunarithmAI"></a>')


def nav(prefix, current):
    links = []
    for target, label in (("overview", "Home"), ("products", "Products"), ("studio", "Studio")):
        start = prefix + "index.html" if prefix else ""
        state = ' aria-current="location"' if target == current else ""
        links.append(f'<a href="{start}#{target}"{state}>{label}</a>')
    return "\n        ".join(links)


def header(prefix):
    links = nav(prefix, "products" if prefix else "overview")
    return f'''<a class="skip" href="#content">Skip to content</a>
  <header class="header">
    <div class="shell header-row">
      {brand(prefix)}
      <nav class="desktop-nav" aria-label="Main">
        {links}
      </nav>
      <div class="nav-actions">
        <a class="github-nav" href="{GITHUB}">{icon("github", 19)} GitHub {icon("arrow-out", 15)}</a>
        <button type="button" class="mobile-toggle" aria-label="Open navigation" aria-expanded="false" aria-controls="mobile-menu">
          {icon("menu", 24)}{icon("close", 24)}
        </button>
      </div>
    </div>
    <nav class="mobile-menu" id="mobile-menu" aria-label="Mobile" hidden>
        {links}
    </nav>
  </header>'''


def footer(prefix):
    return f'''<footer>
    <div class="shell footer-row">
      {brand(prefix, "light")}
      <nav aria-label="Footer">
        <a href="{prefix}index.html#products">Products</a>
        <a href="{prefix}index.html#studio">Studio</a>
        <a href="{GITHUB}">GitHub {icon("arrow-out", 14)}</a>
      </nav>
      <a class="back-top" href="#overview">Back to top {icon("arrow-up", 15)}</a>
    </div>
  </footer>'''


def viewer_button(model, label, poster):
    return (f'<button type="button" class="viewer-trigger" data-model="{model}" aria-haspopup="dialog" '
            f'data-label="{escape(label)}" data-poster="{poster}">{icon("cube", 18)} View in 3D</button>')


def dialog():
    return f'''<dialog class="viewer-dialog" aria-labelledby="viewer-title">
    <div class="viewer-bar">
      <h2 id="viewer-title">LunarithmAI</h2>
      <button type="button" class="close-viewer" aria-label="Close 3D viewer">{icon("close", 21)}</button>
    </div>
    <div id="viewer-stage"></div>
    <p class="viewer-help">Drag or use the arrow keys to rotate. Press Home to reset.</p>
  </dialog>'''


def page(title, desc, image, body, slug=""):
    route, prefix = (f'products/{slug}/', '../../') if slug else ('', '')
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f8f4ee">
  <title>{escape(title)}</title>
  <meta name="description" content="{escape(desc)}">
  <link rel="canonical" href="{ORIGIN}/{route}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="{escape(title)}">
  <meta property="og:description" content="{escape(desc)}">
  <meta property="og:url" content="{ORIGIN}/{route}">
  <meta property="og:image" content="{ORIGIN}/assets/{image}">
  <link rel="icon" href="{prefix}assets/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="{prefix}assets/geist.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="{prefix}assets/site.css">
  <script type="module" src="{prefix}assets/site.js"></script>
</head>
<body id="overview">
  {header(prefix)}
  <main id="content">
    {body}
  </main>
  {footer(prefix)}
  {dialog()}
</body>
</html>
'''


def card(p):
    slug = p["slug"]
    return f'''<a class="product-card" data-category="{p["category"]}" href="products/{slug}/index.html">
          <div class="card-art"><img src="assets/{slug}-small.webp" alt="" width="816" height="544" loading="lazy" decoding="async"></div>
          <div class="card-heading"><h3>{p["name"]}</h3>{icon("arrow-out", 23)}</div>
          <p>{p["blurb"]}</p>
        </a>'''


def home():
    filters = "\n          ".join(
        f'<button class="filter" type="button" data-filter="{category}" '
        f'aria-pressed="{str(category == "All").lower()}">{category}</button>'
        for category in ["All", *CATEGORIES]
    )
    cards = "\n        ".join(card(p) for p in PRODUCTS)
    body = f'''<section class="hero" aria-labelledby="headline">
      <img class="expedition" src="assets/expedition.webp" width="1921" height="819" fetchpriority="high" alt="An astronaut on a rocky ridge looks up at a vast orange moon.">
      <div class="shell hero-inner">
        <div class="hero-copy">
          <div class="eyebrow">{icon("star", 19)} Custom AI studio</div>
          <h1 id="headline">AI built for<br>everyday life<span>.</span></h1>
          <p>We design and build AI tools for focused work, personal care, and team attendance.</p>
          <div class="hero-actions">
            <a class="button" href="#products">Explore products {icon("arrow-down", 18)}</a>
            <a class="text-link" href="#studio">About the studio {icon("arrow-right", 17)}</a>
          </div>
        </div>
      </div>
    </section>
    <section class="collection shell" id="products" aria-labelledby="collection-title">
      <div class="collection-head">
        <h2 id="collection-title">Our products<sup>({len(PRODUCTS):02d})</sup></h2>
        <div class="filters" aria-label="Filter by product category" role="group">
          {filters}
        </div>
      </div>
      <div class="product-grid">
        {cards}
      </div>
      <div aria-live="polite" class="sr-only" id="filter-result"></div>
    </section>
    <section class="studio" id="studio" aria-labelledby="studio-title">
      <div class="shell studio-inner">
        <div class="studio-copy">
          <div class="eyebrow">{icon("star", 19)} The studio</div>
          <h2 id="studio-title">LunarithmAI<span>.</span></h2>
          <p>We build custom AI systems around everyday tasks, from planning a focus session to checking in a whole team. We share our code on GitHub so you can see how each tool works.</p>
          <a class="button" href="{GITHUB}">{icon("github", 20)} Visit GitHub {icon("arrow-out", 16)}</a>
        </div>
        <div class="identity">
          <img src="assets/brand/mark-light.svg" width="175" height="175" alt="LunarithmAI planet and star emblem" loading="lazy">
          <div class="identity-actions">
            {viewer_button("lunarithm", "LunarithmAI emblem", "assets/brand/mark-dark.svg")}
            <a download href="assets/brand/lunarithm-brand-kit.zip">{icon("download", 17)} Download logo kit</a>
          </div>
        </div>
      </div>
    </section>'''
    return page("LunarithmAI — AI built for everyday life",
                "Explore LunarithmAI’s tools for focus, personal care and attendance. Discover all five products and their source code.",
                "expedition.webp", body)


def product(p):
    slug, name = p["slug"], p["name"]
    actions = []
    for key in ("live", "project"):
        if url := p.get(key + "Url"):
            actions.append(f'<a class="button" href="{url}">{p[key+"Label"]} {icon("arrow-out", 17)}</a>')
    style = "button outline" if actions else "button"
    actions.append(f'<a class="{style}" href="{p["repositoryUrl"]}">{icon("github", 18)} View source {icon("arrow-out", 16)}</a>')
    features = "\n          ".join(
        f'<li><h3>{f["label"]}</h3><p>{f["description"]}</p></li>' for f in p["features"]
    )
    suggestions = sorted((q for q in PRODUCTS if q != p), key=lambda q: q["category"] != p["category"])[:2]
    others = "\n        ".join(
        f'<a class="related" href="../{q["slug"]}/index.html"><img src="../../assets/{q["slug"]}-small.webp" width="816" height="544" alt="" loading="lazy">'
        f'<span><small>{q["category"]}</small>{q["name"]}</span>{icon("arrow-out", 21)}</a>' for q in suggestions
    )
    body = f'''<div class="shell detail">
      <a class="text-link return" href="../../index.html#products">{icon("arrow-left", 16)} All products</a>
      <article class="detail-story scroll-chapter" data-scroll-model="{slug}" style="--tint:{p['tint']}">
        <div class="detail-intro">
          <div class="eyebrow">{icon("star", 18)} {p["category"]}</div>
          <h1>{name}<span>.</span></h1>
          <h2>{p["heading"]}</h2>
          <p>{p["intro"]}</p>
          <div class="detail-actions">{" ".join(actions)}</div>
        </div>
        <div class="detail-art scroll-sticky">
          <img class="scroll-poster" src="../../assets/{slug}.webp" alt="{p['alt']}" width="1536" height="1024" fetchpriority="high"
               srcset="../../assets/{slug}-small.webp 816w, ../../assets/{slug}.webp 1536w" sizes="(max-width: 740px) 90vw, (min-width: 1780px) 760px, 44vw">
          <div class="scroll-stage" aria-hidden="true"></div>
          {viewer_button(slug, name + " sculpture", "../../assets/"+slug+".webp")}
        </div>
        <ol class="features" aria-label="Features">
          {features}
        </ol>
      </article>
      <section class="related-section" aria-labelledby="more-title">
        <h2 id="more-title">More products</h2>
        <div class="related-grid">
          {others}
        </div>
      </section>
    </div>'''
    return page(f"{name} — LunarithmAI", p["summary"], f"{slug}.webp", body, slug)


def build():
    (DIST / "index.html").write_text(home(), encoding="utf-8")
    for item in PRODUCTS:
        folder = DIST / "products" / item["slug"]
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "index.html").write_text(product(item), encoding="utf-8")
    (DIST / ".nojekyll").touch()


if __name__ == "__main__":
    build()
