import { useEffect, useRef } from "react";
import { DEFAULT_CHRISTMAS_LAYERS } from "../assets/animations/snowfallConfig.js";
import { mountChristmasTheme } from "../scripts/christmasOverlay.js";

/**
 * Drop-in modular wrapper for future reversible React integration.
 * Renders zero markup inside the existing component tree and mounts purely
 * into a detached root node on `document.body` so unmounting or deleting
 * `christmas-theme/` restores 100% of original DOM & CSS immediately.
 */
export default function ChristmasThemeProvider({
  enabled = true,
  layers = DEFAULT_CHRISTMAS_LAYERS
}) {
  const controllerRef = useRef(null);

  useEffect(() => {
    if (!enabled || typeof document === "undefined") {
      if (controllerRef.current) {
        controllerRef.current.unmount();
        controllerRef.current = null;
      }
      return undefined;
    }

    const controller = mountChristmasTheme(document, { layers });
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
