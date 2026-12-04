"use client";

import { useEffect } from "react";
import type { ProductVariant } from "@/lib/product";

export function AreaTheme({ variant }: { variant: ProductVariant }) {
  useEffect(() => {
    if (variant !== "tactidraw" && variant !== "gameplan") return;
    const area = new URLSearchParams(window.location.search).get("area");
    const valid = area === "opponent-teams" || area === "collective-tactics" || (variant === "tactidraw" && area === "individual-technique");
    try {
      if (valid) sessionStorage.setItem("ecosystem-area", area);
      const saved = valid ? area : sessionStorage.getItem("ecosystem-area");
      document.documentElement.dataset.area = saved === "collective-tactics" || (variant === "tactidraw" && saved === "individual-technique") ? saved : "opponent-teams";
    } catch { document.documentElement.dataset.area = valid ? area : "opponent-teams"; }
  }, [variant]);
  return null;
}
