from pathlib import Path
from html import escape
import json

WORK = Path(__file__).resolve().parent
DIST = WORK.parent
PRODUCTS = json.loads((WORK / "product-content.json").read_text(encoding="utf-8-sig"))
GITHUB = "https://github.com/LunarithmAI"
ORIGIN = "https://lunarithmai.github.io"

ICONS = {
    "github": '<path fill="currentColor" stroke="none" d="M12 .95a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.53v-2.08c-3.08.66-3.73-1.31-3.73-1.31-.5-1.28-1.23-1.62-1.23-1.62-1.01-.68.08-.67.08-.67 1.11.08 1.7 1.14 1.7 1.14.99 1.7 2.6 1.2 3.24.92.1-.72.39-1.2.71-1.48-2.46-.28-5.05-1.23-5.05-5.48 0-1.21.43-2.2 1.14-2.98-.12-.28-.49-1.41.11-2.94 0 0 .93-.3 3.05 1.14a10.64 10.64 0 0 1 5.55 0c2.12-1.44 3.05-1.14 3.05-1.14.6 1.53.23 2.66.11 2.94a4.28 4.28 0 0 1 1.14 2.98c0 4.26-2.59 5.2-5.07 5.48.4.35.76 1.02.76 2.05v3.05c0 .29.2.64.77.53A11.1 11.1 0 0 0 12 .95Z"/>',
    "cube": '<path d="m12 2.6 8.4 4.8v9.3L12 21.4l-8.4-4.7V7.4L12 2.6Z M3.8 7.5 12 12l8.2-4.5 M12 12v9"/>',
    "orbit": '<ellipse cx="12" cy="12" rx="10" ry="4.1" transform="rotate(-31 12 12)"/><circle cx="12" cy="12" r="5.1"/>',
    "menu": '<path d="M4 8h16M4 16h16"/>',
    "close": '<path d="m6 6 12 12M18 6 6 18"/>',
    "chevron": '<path d="m9 5 7 7-7 7"/>',
    "download": '<path d="M12 3v11m-4-4 4 4 4-4M5 16v4h14v-4"/>',
    "grid": '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
    "focus": '<circle cx="12" cy="13" r="7.4"/><path d="M12 13V9M9.5 2h5M12 2v3"/>',
    "scan": '<path d="M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-4M5 12h14"/>',
    "spark": '<path d="M11 3c.8 5.3 2.4 7 7.5 8-5.1.9-6.7 2.6-7.5 8-.8-5.4-2.4-7.1-7.5-8C8.6 10 10.2 8.3 11 3Z M18.5 2v4m-2-2h4"/>',
}

def icon(key, size=18):
    return f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONS[key]}</svg>'

def brand(prefix):
    return f'<a class="brand" href="{prefix}index.html" aria-label="LunarithmAI homepage"><img width="40" height="40" src="{prefix}assets/brand/mark-light.svg" alt=""><span>Lunarithm<span class="brand-ai">AI</span></span></a>'

def header(prefix, home):
    start = "" if home else prefix + "index.html"
    return f'''<a class="skip" href="#content">Skip to content</a>
    <header class="header"><div class="shell header-row">{brand(prefix)}
    <nav class="desktop-nav" aria-label="Main menu">
      <a href="{start}#overview" {'aria-current="page"' if home else ''}>Overview</a>
      <a href="{start}#products" {'' if home else 'aria-current="location"'}>Products</a>
      <a href="{start}#studio">Studio</a>
    </nav><div class="nav-actions"><a class="github-nav" href="{GITHUB}">{icon("github",17)} GitHub</a>
      <button class="mobile-toggle" aria-label="Open navigation" aria-controls="mobile-menu" aria-expanded="false">{icon("menu",22)}</button>
    </div></div>
    <nav class="mobile-menu" id="mobile-menu" aria-label="Mobile navigation" hidden><a href="{start}#overview">Overview</a><a href="{start}#products">Products</a><a href="{start}#studio">Studio</a></nav></header>'''

def footer(prefix):
    return f'''<footer class="footer"><div class="shell footer-row">{brand(prefix)}
    <nav aria-label="Footer links"><a href="{prefix}index.html#products">Products</a><a href="{prefix}index.html#studio">Studio</a><a href="{GITHUB}">GitHub</a></nav></div></footer>'''

def viewer_button(model, label, asset):
    return f'<button class="viewer-trigger" data-model="{model}" data-label="{escape(label)}" data-poster="{asset}">{icon("cube",17)}<span>View in 3D</span></button>'

def dialog():
    return f'''<dialog class="viewer-dialog" aria-labelledby="viewer-title"><div class="viewer-bar"><div><span class="viewer-type">3D OBJECT</span><h2 id="viewer-title">LunarithmAI emblem</h2></div>
    <button class="close-viewer" aria-label="Close 3D viewer">{icon("close",21)}</button></div>
    <div id="viewer-stage"><div class="model-loading" role="status">Loading model…</div></div>
    <p class="viewer-help">Drag to rotate <span>·</span> Use the arrow keys</p></dialog>'''

def page(title, desc, route, social_img, prefix, body):
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#070910">
    <title>{escape(title)}</title><meta name="description" content="{escape(desc)}"><link rel="canonical" href="{ORIGIN}/{route}">
    <meta property="og:type" content="website"><meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(desc)}"><meta property="og:url" content="{ORIGIN}/{route}"><meta property="og:image" content="{ORIGIN}/assets/{social_img}">
    <link rel="icon" href="{prefix}assets/favicon.svg" type="image/svg+xml"><link rel="preload" href="{prefix}assets/geist.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="{prefix}assets/site.css"><script type="module" src="{prefix}assets/site.js"></script></head>
    <body id="overview">{header(prefix,not route)}{body}{footer(prefix)}{dialog()}</body></html>'''

CATS = {
    "Productivity": ("focus", "#b59bff"),
    "Personal care": ("spark", "#eaa5b6"),
    "Attendance": ("scan", "#8bbef6")
}
DESCS = {
    "zenfocus": "A calm Pomodoro workspace for planning tasks and finding your focus.",
    "lumiface": "Portrait analysis for cosmetic insights and personal styling ideas.",
    "facelogix": "Self-hosted face recognition for attendance and verified check-ins.",
    "uface": "On-device face measurements and grooming routines tailored to your goals.",
    "facelogixplus": "A FaceLogix fork with kiosk check-ins and live attendance reporting."
}
ALT = {
    "zenfocus":"A floating stack of lilac meditation stones",
    "lumiface":"A sculpted face in rose and amber light",
    "facelogix":"Blue glass scanner plates framing a fingerprint",
    "uface":"A translucent teal facial contour sculpture",
    "facelogixplus":"Nested violet glass cubes with luminous cores"
}

def card(p, prefix=""):
    slug, name, category = p["slug"], p["name"], p["category"]
    tag, color = CATS[category]
    return f'''<a class="product-card" data-category="{category}" href="{prefix}products/{slug}/index.html" style="--accent:{color}">
    <div class="card-art"><img src="{prefix}assets/{slug}.webp" alt="{ALT[slug]}" width="700" height="450" decoding="async" loading="lazy"></div>
    <div class="card-copy"><span class="category">{icon(tag,15)}{category}</span><h3>{name}</h3><p>{DESCS[slug]}</p></div></a>'''

def home():
    buttons = ''.join(f'<button type="button" class="filter" data-filter="{c}" aria-pressed="{str(c == "All").lower()}">{("All products" if c == "All" else c)}</button>' for c in ["All","Productivity","Personal care","Attendance"])
    cards = ''.join(card(p) for p in PRODUCTS)
    content = f'''<main id="content">
    <section class="hero-chapter scroll-chapter" data-scroll-model="lunarithm" aria-labelledby="hero-heading"><div class="hero scroll-sticky">
    <div class="hero-scene scroll-poster" aria-hidden="true"><img src="assets/lunar-orbit.webp" decoding="async" fetchpriority="high" alt=""></div>
    <div class="hero-live scroll-stage" aria-hidden="true"></div>
    <div class="shell hero-inner"><div class="hero-copy">
    <div class="eyebrow"><span class="eyebrow-rule"></span>CUSTOM AI STUDIO</div>
    <h1 id="hero-heading">Intelligence<br><em>in orbit.</em></h1>
    <p>We build custom AI systems for focused work, personal care, and the way teams check in.</p>
    <a class="button primary" href="#products">{icon("grid",16)}Explore products</a></div>
    <div class="orbit-copy" inert aria-hidden="true"><div class="eyebrow"><span class="eyebrow-rule"></span>VISUAL IDENTITY</div><h2>The lunar<br><em>emblem.</em></h2>
    <p>A crescent, a four-point star, and a single orbit form the LunarithmAI mark.</p>
    <a class="button quiet" href="assets/brand/lunarithm-brand-kit.zip" download>{icon("download",16)}Download logo kit</a></div>
    <a class="scroll-cue" href="#products"><span class="scroll-meter" aria-hidden="true"></span><span class="cue-label">Scroll to orbit</span></a>
    <div class="hero-viewer">{viewer_button("lunarithm","LunarithmAI emblem","assets/lunar-orbit.webp")}</div></div></div></section>
    <section class="collection shell" aria-labelledby="products" id="collection"><div class="collection-top"><h2 id="products">Our products<span class="period">.</span></h2>
    <div class="filters" aria-label="Filter products by category" role="group">{buttons}</div></div>
    <div class="product-grid">{cards}</div><div aria-live="polite" class="sr-only" id="filter-result"></div></section>
    <section class="studio shell" id="studio" aria-labelledby="studio-title"><div class="studio-panel"><div class="studio-info">
    <div class="eyebrow"><span class="eyebrow-rule"></span>THE STUDIO</div><h2 id="studio-title">Inside Lunarithm<span class="period">AI</span>.</h2>
    <p>Our work ranges from planning one focus session to checking in an entire team. We share our projects on GitHub, where you can explore the code and see how each system works.</p>
    <a class="text-link" href="{GITHUB}">{icon("github",17)}Visit the studio on GitHub</a></div>
    <div class="identity"><img alt="LunarithmAI crescent, star, and orbit emblem" class="identity-mark" src="assets/brand/mark-light.svg" width="130" height="130">
    <a class="kit-download" href="assets/brand/lunarithm-brand-kit.zip" download>{icon("download",16)}Download logo kit</a></div></div></section></main>'''
    return page("LunarithmAI — Intelligence in orbit", "Explore LunarithmAI’s custom AI systems for productivity, personal care, and attendance.", "", "lunar-orbit.webp", "", content)

def product(p):
    prefix = "../../"
    slug, category, name = p["slug"], p["category"], p["name"]
    tag, color = CATS[category]
    secondary = ""
    if "liveUrl" in p:
        secondary=f'<a class="button primary" href="{p["liveUrl"]}">{p["liveLabel"]}</a>'
    if "projectUrl" in p:
        secondary=f'<a class="button primary" href="{p["projectUrl"]}">{p["projectLabel"]}</a>'
    repo_class = "quiet" if secondary else "primary"
    features=''.join(f'<div class="feature"><h3>{f["label"]}</h3><p>{f["description"]}</p></div>' for f in p["features"])
    related=sorted((q for q in PRODUCTS if q != p),key=lambda q:q["category"]!=category)[:2]
    others=''.join(f'<a class="related" href="../{q["slug"]}/index.html"><img src="{prefix}assets/{q["slug"]}.webp" alt="" loading="lazy"><span><small>{q["category"]}</small><strong>{q["name"]}</strong></span></a>' for q in related)
    content=f'''<main id="content" class="product-main shell" style="--accent:{color}">
    <nav class="breadcrumb" aria-label="Breadcrumb"><a href="{prefix}index.html#products">Products</a>{icon("chevron",13)}<span>{name}</span></nav>
    <div class="detail-story scroll-chapter" data-scroll-model="{slug}"><section class="detail-copy"><div class="eyebrow">{icon(tag,17)}{category.upper()}</div>
    <h1>{name}</h1><h2>{p["heading"]}</h2><p>{p["intro"]}</p><div class="detail-actions">{secondary}<a class="button {repo_class}" href="{p["repositoryUrl"]}">{icon("github",17)}View source</a></div></section>
    <div class="detail-art scroll-sticky"><img class="scroll-poster" src="{prefix}assets/{slug}.webp" alt="{ALT[slug]}" fetchpriority="high"><div class="scroll-stage" aria-hidden="true"></div>{viewer_button(slug,name+" sculpture",prefix+"assets/"+slug+".webp")}</div>
    <section class="features"><h2>What you can do<span class="period">.</span></h2><div class="feature-grid">{features}</div></section></div>
    <section class="related-section"><h2>More from the studio<span class="period">.</span></h2><div class="related-grid">{others}</div></section></main>'''
    return page(name+" — LunarithmAI",p["summary"],"products/"+slug+"/",slug+".webp",prefix,content)

(DIST/"index.html").write_text(home(), encoding="utf-8")
for item in PRODUCTS:
    folder = DIST/"products"/item["slug"]
    folder.mkdir(parents=True,exist_ok=True)
    (folder/"index.html").write_text(product(item),encoding="utf-8")
(DIST/".nojekyll").touch()
