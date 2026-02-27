import { useEffect } from "react";
import type { Store } from "@/lib/api";

/**
 * Apply the store's theme_config to CSS custom properties on the document root.
 * This ensures all sub-pages (ProductDetail, Cart, Checkout, etc.) reflect
 * the store's brand colors.
 */
export const useStoreTheme = (store: Store | null | undefined) => {
  useEffect(() => {
    if (!store?.theme_config) return;
    const root = document.documentElement;
    root.setAttribute("data-store-theme", "true");
    root.style.setProperty("--primary", store.theme_config.primary_color);
    root.style.setProperty("--accent", store.theme_config.accent_color);
    root.style.setProperty("--ring", store.theme_config.primary_color);
    root.style.setProperty("--background", store.theme_config.background_color);
    root.style.setProperty("--sidebar-primary", store.theme_config.primary_color);
    root.style.setProperty("--sidebar-ring", store.theme_config.primary_color);
    return () => {
      root.removeAttribute("data-store-theme");
      root.style.removeProperty("--primary");
      root.style.removeProperty("--accent");
      root.style.removeProperty("--ring");
      root.style.removeProperty("--background");
      root.style.removeProperty("--sidebar-primary");
      root.style.removeProperty("--sidebar-ring");
    };
  }, [store]);
};
