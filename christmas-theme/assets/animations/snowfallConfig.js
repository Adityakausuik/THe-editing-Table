/**
 * Full-website snowfall & festive layer configuration for The Editing Table.
 * Balanced across three crystalline size tiers (small, medium, and a few larger
 * feature flakes) with gentle winter sage micro-rims so soft-white snowflakes
 * remain clearly visible over both cream (#F7F4EC) and dark (#1A241A) sections.
 */
export const SNOWFALL_CONFIG = {
  maxDpr: 1.5,
  desktop: {
    flakeCount: 52,
    tiers: [
      { name: "small", weight: 0.48, minRadius: 3.0, maxRadius: 4.8, minSpeedY: 18, maxSpeedY: 30, windAmp: 10, minOpacity: 0.68, maxOpacity: 0.86, depth: 0.35 },
      { name: "medium", weight: 0.38, minRadius: 5.8, maxRadius: 8.8, minSpeedY: 27, maxSpeedY: 42, windAmp: 14, minOpacity: 0.78, maxOpacity: 0.92, depth: 0.68 },
      { name: "large", weight: 0.14, minRadius: 10.6, maxRadius: 14.2, minSpeedY: 34, maxSpeedY: 48, windAmp: 18, minOpacity: 0.82, maxOpacity: 0.95, depth: 1.0 }
    ]
  },
  tablet: {
    flakeCount: 36,
    tiers: [
      { name: "small", weight: 0.48, minRadius: 2.8, maxRadius: 4.5, minSpeedY: 17, maxSpeedY: 28, windAmp: 9, minOpacity: 0.68, maxOpacity: 0.85, depth: 0.35 },
      { name: "medium", weight: 0.38, minRadius: 5.4, maxRadius: 8.2, minSpeedY: 25, maxSpeedY: 39, windAmp: 12, minOpacity: 0.78, maxOpacity: 0.92, depth: 0.68 },
      { name: "large", weight: 0.14, minRadius: 9.8, maxRadius: 12.8, minSpeedY: 32, maxSpeedY: 45, windAmp: 15, minOpacity: 0.82, maxOpacity: 0.94, depth: 1.0 }
    ]
  },
  mobile: {
    flakeCount: 24,
    tiers: [
      { name: "small", weight: 0.50, minRadius: 2.6, maxRadius: 4.0, minSpeedY: 16, maxSpeedY: 26, windAmp: 7, minOpacity: 0.68, maxOpacity: 0.85, depth: 0.35 },
      { name: "medium", weight: 0.36, minRadius: 5.0, maxRadius: 7.4, minSpeedY: 23, maxSpeedY: 36, windAmp: 10, minOpacity: 0.78, maxOpacity: 0.91, depth: 0.68 },
      { name: "large", weight: 0.14, minRadius: 8.8, maxRadius: 11.2, minSpeedY: 29, maxSpeedY: 41, windAmp: 13, minOpacity: 0.82, maxOpacity: 0.94, depth: 1.0 }
    ]
  },
  palette: {
    coreColor: "rgba(255, 255, 255, 0.98)",
    rimColor: "rgba(68, 98, 72, 0.36)",
    shadowColor: "rgba(30, 52, 34, 0.24)",
    glowColor: "rgba(255, 255, 255, 0.65)"
  }
};

export const DEFAULT_CHRISTMAS_LAYERS = {
  cornerPineBranches: true,
  hangingLightsAndOrnaments: true,
  santaHatLogo: true,
  snowfall: true,
  giftAccent: true,
  welcomeBadge: false
};
