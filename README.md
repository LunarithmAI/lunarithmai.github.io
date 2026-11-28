# LunarithmAI

The [LunarithmAI studio website](https://lunarithmai.github.io/) presents ZenFocus, LumiFace, FaceLogix, UFace, and FaceLogixPlus. Scrolling the homepage moves the camera around the studio emblem. Each product page pairs its features with a scroll-driven Three.js sculpture, a drag-to-rotate viewer, and links to the source repository. Reduced-motion preferences switch the scroll scenes to still artwork.

## Run locally

Serve the repository as a static site with `python -m http.server 8000` and open [localhost on port 8000](http://localhost:8000/). The pages, fonts, models, and images are self-hosted.

## Edit the site

Product descriptions and reference links live in [the product catalog](scripts/product-content.json). After changing the catalog or [page templates](scripts/build_pages.py), run `python scripts/build_pages.py` and commit the generated HTML. Shared styles, interactions, and procedural 3D models live in the assets directory.

GitHub Pages publishes the root of the main branch. The [logo kit](assets/brand/lunarithm-brand-kit.zip) contains light and dark SVG and PNG versions of the mark and wordmark. The [design directory](design/) contains the ImageGen prompts for the hero and product artwork.
