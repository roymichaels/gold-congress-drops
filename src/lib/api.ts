import { supabase } from "@/integrations/supabase/client";

export interface Store {
  id: string;
  slug: string;
  name: string;
  bio: string | null;
  logo_url: string | null;
  cover_url: string | null;
  theme_config: {
    primary_color: string;
    accent_color: string;
    background_color: string;
    font: string;
  };
  contact_phone: string | null;
  contact_whatsapp: string | null;
  contact_telegram: string | null;
  delivery_zones: string[] | null;
  min_order: number;
  delivery_fee: number;
  is_active: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  store_id: string;
  name: string;
  name_en: string | null;
  image_url: string | null;
  group_key: string | null;
  parent_id: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface Product {
  id: string;
  store_id: string;
  category_id: string | null;
  name: string;
  name_en: string | null;
  description: string | null;
  strain_type: "indica" | "sativa" | "hybrid" | null;
  images: string[];
  is_active: boolean;
  created_at: string;
}

export interface PriceTier {
  id: string;
  product_id: string;
  min_quantity: number;
  max_quantity: number | null;
  price_per_unit: number;
  label: string | null;
}

export interface Order {
  id: string;
  store_id: string;
  customer_id: string;
  status: "received" | "preparing" | "en_route" | "delivered" | "cancelled";
  total: number;
  delivery_address: string;
  contact_phone: string;
  notes: string | null;
  payment_option_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  tier_label: string | null;
}

export interface StoreContent {
  id: string;
  store_id: string;
  type: "post" | "story" | "highlight" | "reel";
  title: string | null;
  media_urls: string[];
  caption: string | null;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

// Stores
export const getStores = async (): Promise<Store[]> => {
  const { data, error } = await supabase.from("stores").select("*").eq("is_active", true);
  if (error) throw error;
  return (data ?? []).map(s => ({
    ...s,
    theme_config: s.theme_config as Store["theme_config"],
    images: [],
  })) as Store[];
};

export const getStoreBySlug = async (slug: string): Promise<Store | null> => {
  const { data, error } = await supabase.from("stores").select("*").eq("slug", slug).eq("is_active", true).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { ...data, theme_config: data.theme_config as Store["theme_config"] } as Store;
};

// Categories
export const getCategories = async (storeId: string): Promise<Category[]> => {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw error;
  return (data ?? []) as Category[];
};

// Products
export const getProducts = async (storeId: string, categoryId?: string): Promise<Product[]> => {
  let query = supabase.from("products").select("*").eq("store_id", storeId).eq("is_active", true);
  if (categoryId) query = query.eq("category_id", categoryId);
  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(p => ({ ...p, images: (p.images as string[]) ?? [] })) as Product[];
};

export const getProduct = async (productId: string): Promise<Product | null> => {
  const { data, error } = await supabase.from("products").select("*").eq("id", productId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { ...data, images: (data.images as string[]) ?? [] } as Product;
};

// Price Tiers
export const getPriceTiers = async (productId: string): Promise<PriceTier[]> => {
  const { data, error } = await supabase
    .from("price_tiers")
    .select("*")
    .eq("product_id", productId)
    .order("min_quantity");
  if (error) throw error;
  return (data ?? []) as PriceTier[];
};

// Orders
export const createOrder = async (order: Omit<Order, "id" | "created_at" | "updated_at" | "status">, items: Omit<OrderItem, "id" | "order_id" | "created_at">[]) => {
  const { data: orderData, error: orderError } = await supabase
    .from("orders")
    .insert(order)
    .select()
    .single();
  if (orderError) throw orderError;

  const orderItems = items.map(item => ({ ...item, order_id: orderData.id }));
  const { error: itemsError } = await supabase.from("order_items").insert(orderItems);
  if (itemsError) throw itemsError;

  return orderData;
};

export const getOrders = async (storeId?: string): Promise<Order[]> => {
  let query = supabase.from("orders").select("*");
  if (storeId) query = query.eq("store_id", storeId);
  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Order[];
};

export const getOrder = async (orderId: string): Promise<Order | null> => {
  const { data, error } = await supabase.from("orders").select("*").eq("id", orderId).maybeSingle();
  if (error) throw error;
  return data as Order | null;
};

export const getOrderItems = async (orderId: string): Promise<OrderItem[]> => {
  const { data, error } = await supabase.from("order_items").select("*").eq("order_id", orderId);
  if (error) throw error;
  return (data ?? []) as OrderItem[];
};

export const updateOrderStatus = async (orderId: string, status: Order["status"]) => {
  const { error } = await supabase.from("orders").update({ status }).eq("id", orderId);
  if (error) throw error;
};

// Store Payment Options
export interface StorePaymentOption {
  id: string;
  store_id: string;
  coin_name: string;
  network: string;
  wallet_address: string;
  is_active: boolean;
  created_at: string;
}

export const getStorePaymentOptions = async (storeId: string): Promise<StorePaymentOption[]> => {
  const { data, error } = await supabase
    .from("store_payment_options")
    .select("*")
    .eq("store_id", storeId)
    .eq("is_active", true);
  if (error) throw error;
  return (data ?? []) as StorePaymentOption[];
};

// Store Content
export const getStoreContent = async (storeId: string, type?: StoreContent["type"]): Promise<StoreContent[]> => {
  let query = supabase.from("store_content").select("*").eq("store_id", storeId).eq("is_active", true);
  if (type) query = query.eq("type", type);
  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(c => ({ ...c, media_urls: (c.media_urls as string[]) ?? [] })) as StoreContent[];
};
