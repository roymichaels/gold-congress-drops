import { useQuery } from "@tanstack/react-query";
import { getStoreBySlug, getCategories, getProducts, getProduct, getPriceTiers, getStoreContent, getOrders, getOrder, getOrderItems, getStores } from "@/lib/api";

export const useStores = () =>
  useQuery({ queryKey: ["stores"], queryFn: getStores });

export const useStore = (slug: string) =>
  useQuery({ queryKey: ["store", slug], queryFn: () => getStoreBySlug(slug), enabled: !!slug });

export const useCategories = (storeId: string) =>
  useQuery({ queryKey: ["categories", storeId], queryFn: () => getCategories(storeId), enabled: !!storeId });

export const useProducts = (storeId: string, categoryId?: string) =>
  useQuery({ queryKey: ["products", storeId, categoryId], queryFn: () => getProducts(storeId, categoryId), enabled: !!storeId });

export const useProduct = (productId: string) =>
  useQuery({ queryKey: ["product", productId], queryFn: () => getProduct(productId), enabled: !!productId });

export const usePriceTiers = (productId: string) =>
  useQuery({ queryKey: ["price_tiers", productId], queryFn: () => getPriceTiers(productId), enabled: !!productId });

export const useStoreContent = (storeId: string, type?: "post" | "story" | "highlight" | "reel") =>
  useQuery({ queryKey: ["store_content", storeId, type], queryFn: () => getStoreContent(storeId, type), enabled: !!storeId });

export const useOrders = (storeId?: string) =>
  useQuery({ queryKey: ["orders", storeId], queryFn: () => getOrders(storeId) });

export const useOrder = (orderId: string) =>
  useQuery({ queryKey: ["order", orderId], queryFn: () => getOrder(orderId), enabled: !!orderId });

export const useOrderItems = (orderId: string) =>
  useQuery({ queryKey: ["order_items", orderId], queryFn: () => getOrderItems(orderId), enabled: !!orderId });
