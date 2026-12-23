import { CHRISTMAS_ASSETS } from "../assets/images/decorative-manifest.js";
import "../styles/christmas-theme.css";

/**
 * Standalone tilted Santa hat accessory designed to overlay cleanly on the
 * upper-left corner of BrandLogo without modifying the logo asset.
 */
export default function ChristmasLogoHat({ style = {}, className = "", compact = false }) {
  return (
    <div
      aria-hidden="true"
      className={`tet-xmas-logo-hat-wrap ${compact ? "tet-xmas-logo-hat-wrap--sm" : ""} ${className}`.trim()}
      style={style}
    >
      <img
        src={CHRISTMAS_ASSETS.icons.santaHat}
        alt=""
        className="tet-xmas-svg-block"
      />
    </div>
  );
}
