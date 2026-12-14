import { APP_PRODUCT } from "@/lib/product";

export function productForArea(area: string | undefined) {
  if (APP_PRODUCT.variant === "gameplan" && area === "collective-tactics") {
    return { ...APP_PRODUCT, name: "Studies and Reports", brandLead: "Studies and ", brandStrong: "Reports" };
  }
  return APP_PRODUCT;
}
