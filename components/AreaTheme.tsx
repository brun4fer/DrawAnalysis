"use client";

import { useEffect } from "react";
import type { ProductVariant } from "@/lib/product";
import { productForArea } from "@/lib/area-product";

export function AreaTheme({ variant }: { variant: ProductVariant }) {
  useEffect(() => {
    if (variant !== "tactidraw" && variant !== "gameplan") return;
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");
    const area = params.get("area") || (next?.startsWith("/") && !next.startsWith("//")
      ? new URL(next, window.location.origin).searchParams.get("area") : null);
    const valid = area === "opponent-teams" || area === "collective-tactics" || (variant === "tactidraw" && area === "individual-technique");
    try {
      if (valid) sessionStorage.setItem("ecosystem-area", area);
      const saved = valid ? area : sessionStorage.getItem("ecosystem-area");
      document.documentElement.dataset.area = saved === "collective-tactics" || (variant === "tactidraw" && saved === "individual-technique") ? saved : "opponent-teams";
    } catch { document.documentElement.dataset.area = valid ? area : "opponent-teams"; }
    if (variant === "gameplan") document.title = `${productForArea(document.documentElement.dataset.area).name} — Football Video Analysis`;
  }, [variant]);
  return null;
}
