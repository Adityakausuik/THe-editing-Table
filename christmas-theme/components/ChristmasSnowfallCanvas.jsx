import { useEffect, useRef } from "react";
import { startSnowfallEngine } from "../scripts/snowfallEngine.js";
import "../styles/christmas-theme.css";

/**
 * Lightweight standalone React wrapper for the canvas snowfall layer.
 */
export default function ChristmasSnowfallCanvas({ flakeCount } = {}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    return startSnowfallEngine(canvas, { flakeCount });
  }, [flakeCount]);

  return (
    <canvas
      ref={canvasRef}
      className="tet-xmas-snow-canvas"
      aria-hidden="true"
    />
  );
}
