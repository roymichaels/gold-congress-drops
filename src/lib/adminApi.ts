import { supabase } from "@/integrations/supabase/client";
import type { Product, Category, PriceTier, StoreContent, Store, Order } from "@/lib/api";

// ============ Products ============
export const adminCreateProduct = async (product: {
  store_id: string;
  category_id?: string;
  name: string;
  name_en?: string;
  description?: string;
  strain_type?: "indica" | "sativa" | "hybrid";
  images?: string[];
}) => {
  const { data, error } = await supabase
    .from("products")
    .insert({
      ...product,
      images: product.images ?? [],
    })
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const adminUpdateProduct = async (id: string, updates: Partial<{
  name: string;
  name_en: string;
  description: string;
  strain_type: "indica" | "sativa" | "hybrid";
  category_id: string;
  images: string[];
  is_active: boolean;
}>) => {
  const { error } = await supabase.from("products").update(updates).eq("id", id);
  if (error) throw error;
};

export const adminDeleteProduct = async (id: string) => {
  const { error } = await supabase.from("products").update({ is_active: false }).eq("id", id);
  if (error) throw error;
};

// ============ Categories ============
export const adminCreateCategory = async (cat: {
  store_id: string;
  name: string;
  name_en?: string;
  image_url?: string;
  sort_order?: number;
  parent_id?: string;
  group_key?: string;
}) => {
  const { data, error } = await supabase.from("categories").insert(cat).select().single();
  if (error) throw error;
  return data;
};

export const adminUpdateCategory = async (id: string, updates: Partial<{
  name: string;
  name_en: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
  parent_id: string | null;
}>) => {
  const { error } = await supabase.from("categories").update(updates).eq("id", id);
  if (error) throw error;
};

export const adminDeleteCategory = async (id: string) => {
  const { error } = await supabase.from("categories").update({ is_active: false }).eq("id", id);
  if (error) throw error;
};

// ============ Price Tiers ============
export const adminSetPriceTiers = async (productId: string, tiers: {
  min_quantity: number;
  max_quantity: number | null;
  price_per_unit: number;
  label: string;
}[]) => {
  // Delete existing then insert new
  const { error: delErr } = await supabase.from("price_tiers").delete().eq("product_id", productId);
  if (delErr) throw delErr;
  if (tiers.length > 0) {
    const { error } = await supabase.from("price_tiers").insert(
      tiers.map(t => ({ ...t, product_id: productId }))
    );
    if (error) throw error;
  }
};

// ============ Orders ============
export const adminGetStoreOrders = async (storeId: string) => {
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as Order[];
};

export const adminUpdateOrderStatus = async (orderId: string, status: Order["status"]) => {
  const { error } = await supabase.from("orders").update({ status }).eq("id", orderId);
  if (error) throw error;
};

// ============ Content ============
export const adminCreateContent = async (content: {
  store_id: string;
  type: "post" | "story" | "highlight" | "reel";
  title?: string;
  media_urls?: string[];
  caption?: string;
  expires_at?: string;
}) => {
  const { data, error } = await supabase
    .from("store_content")
    .insert({ ...content, media_urls: content.media_urls ?? [] })
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const adminDeleteContent = async (id: string) => {
  const { error } = await supabase.from("store_content").update({ is_active: false }).eq("id", id);
  if (error) throw error;
};

// ============ Store Settings ============
export const adminUpdateStore = async (id: string, updates: Partial<{
  name: string;
  bio: string;
  logo_url: string | null;
  cover_url: string | null;
  theme_config: Store["theme_config"];
  contact_phone: string;
  contact_whatsapp: string | null;
  contact_telegram: string | null;
  delivery_zones: string[];
  min_order: number;
  delivery_fee: number;
}>) => {
  const { error } = await supabase.from("stores").update(updates).eq("id", id);
  if (error) throw error;
};

// ============ Store Payment Options ============
export const adminGetStorePaymentOptions = async (storeId: string) => {
  const { data, error } = await supabase
    .from("store_payment_options")
    .select("*")
    .eq("store_id", storeId)
    .order("created_at");
  if (error) throw error;
  return data;
};

export const adminCreateStorePaymentOption = async (option: {
  store_id: string;
  coin_name: string;
  network: string;
  wallet_address: string;
}) => {
  const { data, error } = await supabase
    .from("store_payment_options")
    .insert(option)
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const adminUpdateStorePaymentOption = async (id: string, updates: Partial<{
  coin_name: string;
  network: string;
  wallet_address: string;
  is_active: boolean;
}>) => {
  const { error } = await supabase.from("store_payment_options").update(updates).eq("id", id);
  if (error) throw error;
};

export const adminDeleteStorePaymentOption = async (id: string) => {
  const { error } = await supabase.from("store_payment_options").delete().eq("id", id);
  if (error) throw error;
};

// ============ Image Upload ============
export const uploadImage = async (bucket: string, file: File, path: string): Promise<string> => {
  const { data, error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
  if (error) throw error;
  const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(data.path);
  return urlData.publicUrl;
};
