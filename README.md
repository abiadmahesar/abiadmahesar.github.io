# Abiad Mahesar — Environmental & Documentary Photography

A single-page, immersive photography portfolio. Dark, earthy, nature-forward.
Three quiet chapters, a scroll-driven horizontal gallery, and a minimal poetic voice.

## How to view it

**Easiest:** double-click `index.html` — it opens directly in your browser.

**Or run the tiny local server** (nicer for testing, needs Node.js):

```bash
node server.js
# then open http://localhost:5178
```

## Structure

```
website/
├── index.html        # page markup
├── styles.css        # all styling / design system
├── app.js            # gallery builder, scroll engine, lightbox
├── server.js         # optional local preview server
└── assets/
    ├── data.js       # ← ALL content: photo list, captions, chapters, about, contact
    └── photos/       # web-optimized images (2560px, ~48 MB total)
```

## Editing content

Everything you'll want to change lives in **`assets/data.js`**:

- **Chapter titles / intro lines**, the **statement**, the **hero intro** text.
- **About** paragraphs, **contact** email, Instagram, location.
- **The 7 zoom-parallax hero images** (`heroSet`) — index 0 is the one you land on.
- **Which photo is a chapter cover** (`cover`).

Photos are shown **numbered only** (no captions). To reorder, edit the `photos`
arrays. The background is a live WebGL shader (in `app.js`, `initShader`) — the
muddy colours live there and in the `--accent` / palette variables in `styles.css`.

To reorder or add/remove photos, edit the `photos` arrays. Each entry needs an
`id`, `src`, width/height, `lqip` (blur placeholder) and `caption`. If you add a
brand-new photo, drop the optimized JPG in `assets/photos/` and add its record.

## Design

- Palette: deep warm charcoal `#0d0c0a` ground, warm sand `#ece3d1` text, gold accent `#c99a5b`.
- Type: **Fraunces** (display serif) + **Inter** (labels/body), via Google Fonts.
- Desktop: chapters pin and pan horizontally as you scroll. Mobile: native swipe.
- Respects `prefers-reduced-motion`; lazy-loads images with blur-up placeholders.

## The three chapters

1. **Tidelines** — coast, sea, dunes, fishermen at golden hour (19 frames)
2. **Where Green Persists** — nature reclaiming built spaces (16 frames)
3. **Human Traces** — street, structures, and the surreal (24 frames)
