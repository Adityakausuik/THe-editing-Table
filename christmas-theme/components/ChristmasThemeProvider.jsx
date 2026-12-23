import { useEffect, useRef } from "react";
import { DEFAULT_CHRISTMAS_LAYERS } from "../assets/animations/snowfallConfig.js";
import { mountChristmasTheme } from "../scripts/christmasOverlay.js";
import "../styles/christmas-theme.css";

/**
 * Drop-in modular wrapper for reversible React integration.
 * Renders zero markup inside the existing component tree and mounts purely
 * into a detached root node on `document.body` so disabling or removing
 * `christmas-theme/` restores 100% of original DOM & functionality immediately.
 */
export default function ChristmasThemeProvider({
  enabled = true,
  layers = DEFAULT_CHRISTMAS_LAYERS
}) {
  const controllerRef = useRef(null);
  const layersRef = useRef(layers);
  layersRef.current = layers;

  useEffect(() => {
    if (!enabled || typeof document === "undefined") {
      if (controllerRef.current) {
        controllerRef.current.unmount();
        controllerRef.current = null;
      }
      return undefined;
    }

    const controller = mountChristmasTheme(document, {
      layers: layersRef.current,
      skipStylesheet: true
    });
    controllerRef.current = controller;

    return () => {
      controller.unmount();
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
    };
  }, [enabled]);

  useEffect(() => {
    if (controllerRef.current && enabled) {
      controllerRef.current.updateLayers(layers);
    }
  }, [enabled, layers]);

  return null;
}
