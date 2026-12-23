/**
 * Central asset manifest resolving all Christmas decorative graphics via
 * relative module URLs so assets work identically in standalone preview
 * environments and ES module / Vite bundles without touching app directories.
 */
export const CHRISTMAS_ASSETS = {
  decorations: {
    pineCornerTopLeft: new URL("../decorations/pine-corner-top-left.svg", import.meta.url).href,
    pineCornerBottomRight: new URL("../decorations/pine-corner-bottom-right.svg", import.meta.url).href,
    pineEdgeSprayRight: new URL("../decorations/pine-edge-spray-right.svg", import.meta.url).href,
    hollySprig: new URL("../decorations/holly-sprig.svg", import.meta.url).href,
    stringLightsGarland: new URL("../decorations/string-lights-garland.svg", import.meta.url).href
  },
  icons: {
    santaHat: new URL("../icons/santa-hat.svg", import.meta.url).href,
    ornamentGold: new URL("../icons/ornament-gold.svg", import.meta.url).href,
    ornamentCrimson: new URL("../icons/ornament-crimson.svg", import.meta.url).href,
    snowflakeCrystal: new URL("../icons/snowflake-crystal.svg", import.meta.url).href,
    giftBox: new URL("../icons/gift-box.svg", import.meta.url).href,
    starSparkle: new URL("../icons/star-sparkle.svg", import.meta.url).href
  }
};

export const CHRISTMAS_STYLESHEET_URL = new URL("../../styles/christmas-theme.css", import.meta.url).href;
