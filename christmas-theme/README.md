# The Editing Table — Temporary Christmas Theme Module

A completely isolated, reversible festive decoration layer built strictly inside `christmas-theme/` without modifying any existing file, layout, color palette, typography, route, logo asset, or backend endpoint of **The Editing Table**.

## Folder Structure

```text
christmas-theme/
├── assets/
│   ├── animations/snowfallConfig.js       # Snowfall particle & twinkle presets
│   ├── decorations/                       # Lush pine corner branches, holly sprig, string lights garland
│   ├── icons/                             # Santa hat, crystal snowflake, gold & crimson baubles, gift box, star
│   └── images/decorative-manifest.js      # Relative-URL SVG asset manifest & stylesheet pointer
├── styles/christmas-theme.css             # Strictly `.tet-xmas-*` scoped CSS, staggered animations & reduced-motion support
├── scripts/
│   ├── svgInjector.js                     # Inline SVG hydrator with ID namespacing for per-twig/bulb/pom-pom CSS motion
│   ├── snowfallEngine.js                  # Lightweight DPR-aware HTML5 canvas snowfall renderer
│   └── christmasOverlay.js                # Section-aware `mountChristmasTheme()` / `unmountChristmasTheme()` API
├── components/
│   ├── ChristmasThemeProvider.jsx         # Single-tag React wrapper (mounts zero markup into app tree)
│   ├── ChristmasCornerGarlands.jsx        # Corner evergreen, ornament & gift layer component
│   ├── ChristmasSnowfallCanvas.jsx        # Standalone canvas snowfall React component
│   └── ChristmasLogoHat.jsx               # Standalone Santa hat ornament component
├── preview/
│   ├── index.html                         # Interactive Isolated Preview Studio (Before/After + Viewports)
│   ├── preview.css
│   ├── preview.js
│   └── serve-preview.mjs                  # Zero-dependency preview HTTP server serving `client/dist` + `/christmas-theme`
├── index.js                               # Clean barrel exports
└── README.md
```

## Features

- **Unified Full-Site Snowfall (`scripts/snowfallEngine.js`):** Single global DPR-aware canvas layer rendering small, medium, and a few larger soft-white crystalline snowflakes across every section (`LoadingScreen`, `Hero`, `GlobalReach`, `WhyChooseUs`, `Creators`, `Colour`, `Stats`, `Contact`, `Footer`, `/services`, `/portfolio`, `/about`, `/contactus`), staying visible over both light cream and dark surfaces and continuing uninterrupted while scrolling.
- **Corner & Logo Accents:** Lush evergreen pine branches with crimson berries and glowing fairy bulbs, suspended gold/crimson baubles, tilted Santa hat anchored to `BrandLogo`, wrapped gift box accent, and optional opt-in Holly intro card.

## Isolated Preview Demo (No Live Website Changes)

1. Make sure the client production bundle is built (`npm run build -w client`).
2. Start the standalone Preview Studio server:
   ```bash
   node christmas-theme/preview/serve-preview.mjs
   ```
3. Open `http://127.0.0.1:4185/preview/` to:
   - Inspect **Desktop (1440px)**, **Laptop (1280px)**, **Tablet (768px)**, and **Mobile (375px)** views.
   - Switch or **Auto-Scroll** seamlessly across **Loading**, **Hero**, **Global Reach**, **Why Us**, **Creators**, **Colour**, **Stats**, **Contact**, **Footer**, **Services Page**, **Portfolio Page**, and **About Page**.
   - Toggle **Christmas Theme ON / OFF** instantly to confirm 100% original design preservation.
   - Toggle individual layers (Full-Site Snowfall, Pine & Holly, Lights & Baubles, Santa Hat on Logo, Gift Box, Opt-in Intro Holly Card).

## Future Integration (Only After Approval)

When approved for production:
- Import `{ ChristmasThemeProvider }` from `christmas-theme` inside your root layout/app wrapper conditionally (e.g., via an environment/feature toggle).

## Instant Post-Christmas Removal

1. Remove the single conditional `<ChristmasThemeProvider />` usage (or `mountChristmasTheme()` call).
2. Delete the `christmas-theme/` directory completely.
Zero existing components, CSS tokens, routes, databases, images, or dependencies are left behind.
