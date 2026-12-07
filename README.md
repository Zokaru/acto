# Acto

Website accessibility checker inspired by [WAVE](https://wave.webaim.org/). Web app and CLI share one analyzer (`src/analyzer.js`).

## Setup
    npm install
    npm link        # optional: makes the `acto` command global

## Web app
    npm start       # http://localhost:3000
Enter a URL. The page is fetched through a local proxy (scripts do not run), then shown with markers.
Modes: Overview, Contrast (AA, AAA, color blindness), Structure (tree), Navigation (tab order).

## CLI
    acto check <website> [output-file]   # http(s) URL or local file; plain text report
    acto help
    acto -v

## Notes
- Runs locally. The proxy fetches any URL you enter, so do not expose it publicly.
- Contrast ignores text over images and gradients. Pages are analyzed as static HTML (JavaScript-rendered content is not included).
- Checks are heuristics; review warnings manually.
