# LunarithmAI

The [LunarithmAI studio site](https://lunarithmai.github.io/) presents ZenFocus, LumiFace, FaceLogix, UFace, and FaceLogixPlus. The homepage groups the projects by category and includes the downloadable logo kit and a 3D version of the studio mark.

## Local preview

Serve the repository root with `python -m http.server 8000` and open [localhost on port 8000](http://localhost:8000/). All site fonts, illustrations, scripts, and 3D models are hosted here. GitHub Pages publishes the root directory of the main branch.

## Editing the site

- Update copy and links in [the catalog](scripts/product-content.json) and markup in [the templates](scripts/build_pages.py).
- Run `python scripts/build_pages.py` with Python 3.9 or later, then commit the generated homepage and product HTML. The page build uses only the standard library.
- Shared styles and navigation live in [site.css](assets/site.css) and [site.js](assets/site.js). Product pages load the Three.js scroll scene when visitors scroll past the product introduction. Visitors who prefer reduced motion see still illustrations and can open the interactive viewer manually. Browsers without WebGL use the illustrations as a fallback.

## Illustrations and identity

[The design folder](design/) records the prompts used with the built-in OpenAI image generator. The panoramic artwork is `assets/expedition.webp`. For each product, use a 3:2 WebP at `assets/{slug}.webp` and an 816 × 544 preview at `assets/{slug}-small.webp`.

The [brand kit](assets/brand/lunarithm-brand-kit.zip) contains the mark and wordmark for light and dark backgrounds as SVG outlines and transparent PNGs. Run [build_brand.py](scripts/build_brand.py) only when changing the identity. The export script uses FontTools, Playwright, and local Chrome. Install the Python dependencies with `python -m pip install "fonttools[woff]" playwright`.
