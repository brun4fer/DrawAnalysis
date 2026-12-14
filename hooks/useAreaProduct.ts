"use client";

import { useSyncExternalStore } from "react";
import { productForArea } from "@/lib/area-product";

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-area"] });
  return () => observer.disconnect();
}

export function useAreaProduct() {
  const area = useSyncExternalStore(subscribe, () => document.documentElement.dataset.area, () => undefined);
  return productForArea(area);
}
