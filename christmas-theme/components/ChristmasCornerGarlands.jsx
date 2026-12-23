import { CHRISTMAS_ASSETS } from "../assets/images/decorative-manifest.js";
import "../styles/christmas-theme.css";

/**
 * Declarative corner evergreen pine sprays, hanging ornaments, top string lights,
 * gift box accent, and delicate crystal stars. Pointer-events remain none.
 */
export default function ChristmasCornerGarlands({
  hasNavbar = true,
  showCornerPine = true,
  showLightsAndOrnaments = true,
  showGiftAccent = true
}) {
  return (
    <div className="tet-xmas-root" aria-hidden="true">
      {showLightsAndOrnaments && (
        <div
          className={`tet-xmas-top-garland ${
            hasNavbar ? "tet-xmas-top-garland--with-navbar" : ""
          }`}
        >
          <img
            src={CHRISTMAS_ASSETS.decorations.stringLightsGarland}
            alt=""
            className="tet-xmas-top-garland-img"
          />
        </div>
      )}

      {showCornerPine && (
        <>
          <div
            className={`tet-xmas-corner-tl ${hasNavbar ? "tet-xmas-below-navbar" : ""}`}
          >
            <img
              src={CHRISTMAS_ASSETS.decorations.pineCornerTopLeft}
              alt=""
              className="tet-xmas-img-block"
            />
          </div>

          <div
            className={`tet-xmas-corner-tr ${hasNavbar ? "tet-xmas-below-navbar" : ""}`}
          >
            <img
              src={CHRISTMAS_ASSETS.decorations.pineEdgeSprayRight}
              alt=""
              className="tet-xmas-img-block"
            />
            {showLightsAndOrnaments && (
              <>
                <img
                  src={CHRISTMAS_ASSETS.icons.ornamentGold}
                  alt=""
                  className="tet-xmas-corner-tr-bauble"
                />
                <img
                  src={CHRISTMAS_ASSETS.icons.ornamentCrimson}
                  alt=""
                  className="tet-xmas-corner-tr-bauble tet-xmas-corner-tr-bauble--secondary"
                />
              </>
            )}
          </div>

          <div className="tet-xmas-corner-br">
            <img
              src={CHRISTMAS_ASSETS.decorations.pineCornerBottomRight}
              alt=""
              className="tet-xmas-img-block"
            />
          </div>

          <div className="tet-xmas-corner-bl">
            <img
              src={CHRISTMAS_ASSETS.decorations.hollySprig}
              alt=""
              className="tet-xmas-img-block"
            />
          </div>
        </>
      )}

      {showGiftAccent && (
        <div className="tet-xmas-gift-accent">
          <img
            src={CHRISTMAS_ASSETS.icons.giftBox}
            alt=""
            className="tet-xmas-img-block"
          />
        </div>
      )}
    </div>
  );
}
