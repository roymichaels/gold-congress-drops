import { useState, useMemo, useEffect, useRef } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Grid3X3, Film, Info, ShoppingBag, ArrowRight, Share2, Plus, Camera, Search, X } from "lucide-react";
import { useStore, useCategories, useProducts, useStoreContent, usePriceTiers } from "@/hooks/useStoreData";
import { useCart } from "@/contexts/CartContext";
import { useUserRole } from "@/hooks/useUserRole";
import { useQueryClient } from "@tanstack/react-query";
import { uploadImage, adminUpdateCategory } from "@/lib/adminApi";
import { useStoreTheme } from "@/hooks/useStoreTheme";
import ProductWizard from "@/components/ProductWizard";
import type { Category } from "@/lib/api";

type Tab = "grid" | "reels" | "info";

const isVideoUrl = (url: string) => /\.(mp4|webm|mov|avi|mkv)(\?|$)/i.test(url);

// Define category groups — parent categories that contain subcategories
interface CategoryGroup {
  key: string;
  label: string;
  categoryIds: string[];
  subcategories: { id: string; label: string }[];
}

/**
 * Build category groups from flat category list using group_key from DB.
 */
const buildCategoryGroups = (categories: Category[]): {
  groups: CategoryGroup[];
  standalone: Category[];
} => {
  const used = new Set<string>();
  const groupMap = new Map<string, Category[]>();

  // Group categories by group_key
  for (const cat of categories) {
    const gk = (cat as any).group_key as string | null;
    if (gk) {
      if (!groupMap.has(gk)) groupMap.set(gk, []);
      groupMap.get(gk)!.push(cat);
    }
  }

  const groups: CategoryGroup[] = [];
  for (const [key, cats] of groupMap) {
    if (cats.length > 1) {
      // Use the first category's name as group label
      const label = cats[0].name;
      groups.push({
        key,
        label,
        categoryIds: cats.map(c => c.id),
        subcategories: cats.map(c => ({ id: c.id, label: c.name })),
      });
      cats.forEach(c => used.add(c.id));
    }
  }

  const standalone = categories.filter(c => !used.has(c.id));
  return { groups, standalone };
};

const StoreProfile = ({ sandboxed = false }: { sandboxed?: boolean }) => {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const isSandboxed = sandboxed || location.pathname.startsWith("/s/");
  const { data: store, isLoading: storeLoading } = useStore(slug!);
  const { data: categories } = useCategories(store?.id ?? "");
  const { data: products } = useProducts(store?.id ?? "");
  const { data: content } = useStoreContent(store?.id ?? "");
  const { getStoreItems } = useCart();
  const { isStoreAdmin } = useUserRole(store?.id);
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>("grid");
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null);
  const [showWizard, setShowWizard] = useState(false);
  const categoryFileRef = useRef<HTMLInputElement>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { groups, standalone } = useMemo(() => {
    if (!categories) return { groups: [], standalone: [] };
    return buildCategoryGroups(categories);
  }, [categories]);

  // Build a map: categoryId -> first product image (fallback for categories without image_url)
  const categoryFirstImage = useMemo(() => {
    const map = new Map<string, string>();
    if (!products) return map;
    for (const p of products) {
      if (p.category_id && !map.has(p.category_id) && p.images?.[0]) {
        map.set(p.category_id, p.images[0]);
      }
    }
    return map;
  }, [products]);

  // Find active group (if any)
  const activeGroup = groups.find(g => g.key === selectedGroup);

  // Determine which category IDs to filter by
  const activeCategoryIds = useMemo(() => {
    if (!selectedGroup) return null; // show all
    if (activeGroup) {
      if (selectedSubCategory) return [selectedSubCategory];
      return activeGroup.categoryIds;
    }
    return [selectedGroup];
  }, [selectedGroup, activeGroup, selectedSubCategory]);

  const filteredProducts = useMemo(() => {
    if (!products) return [];
    let result = products;
    if (activeCategoryIds) {
      result = result.filter(p => p.category_id && activeCategoryIds.includes(p.category_id));
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(p =>
        p.name.toLowerCase().includes(q) ||
        (p.name_en ?? "").toLowerCase().includes(q) ||
        (p.description ?? "").toLowerCase().includes(q)
      );
    }
    return result;
  }, [products, activeCategoryIds, searchQuery]);

  const cartItemCount = store ? getStoreItems(store.id).length : 0;

  // Apply store theme — override core CSS variables so all components reflect the store brand
  useEffect(() => {
    if (store?.theme_config) {
      const root = document.documentElement;
      root.setAttribute("data-store-theme", "true");
      // Override the core design tokens that components actually use
      root.style.setProperty("--primary", store.theme_config.primary_color);
      root.style.setProperty("--accent", store.theme_config.accent_color);
      root.style.setProperty("--ring", store.theme_config.primary_color);
      root.style.setProperty("--background", store.theme_config.background_color);
      // Also set sidebar tokens for consistency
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
    }
  }, [store]);

  // Reset subcategory when group changes
  useEffect(() => {
    setSelectedSubCategory(null);
  }, [selectedGroup]);

  const logoUrl = store?.logo_url ?? null;
  const storeName = store?.name ?? slug;
  const storeBio = store?.bio ?? "";

  // Handle category image upload
  const handleCategoryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0] || !editingCategoryId || !store) return;
    const file = e.target.files[0];
    try {
      const path = `categories/${store.id}/${editingCategoryId}-${Date.now()}.${file.name.split('.').pop()}`;
      const url = await uploadImage("store-assets", file, path);
      await adminUpdateCategory(editingCategoryId, { image_url: url });
      queryClient.invalidateQueries({ queryKey: ["categories", store.id] });
      import("sonner").then(({ toast }) => toast.success("תמונת קטגוריה עודכנה"));
    } catch (err) {
      import("sonner").then(({ toast }) => toast.error("שגיאה בהעלאת תמונה"));
    }
    setEditingCategoryId(null);
    if (categoryFileRef.current) categoryFileRef.current.value = "";
  };

  // Render category circle image/video with fallback to first product image
  const renderCategoryImage = (cat: Category) => {
    const imgUrl = cat.image_url || categoryFirstImage.get(cat.id);
    if (imgUrl) {
      if (isVideoUrl(imgUrl)) {
        return <video src={imgUrl} className="w-full h-full object-cover" muted autoPlay loop playsInline />;
      }
      return <img src={imgUrl} alt={cat.name} className="w-full h-full object-cover" />;
    }
    return (
      <div className="w-full h-full bg-surface flex items-center justify-center text-xs font-bold">
        {cat.name.slice(0, 2)}
      </div>
    );
  };

  // Get first image for a group (from first category in group)
  const getGroupImage = (group: CategoryGroup) => {
    for (const catId of group.categoryIds) {
      const cat = categories?.find(c => c.id === catId);
      if (cat?.image_url) return cat.image_url;
      const productImg = categoryFirstImage.get(catId);
      if (productImg) return productImg;
    }
    return null;
  };

  if (storeLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Hidden file input for category image upload */}
      <input
        ref={categoryFileRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={handleCategoryImageUpload}
      />

      {/* Top bar — Instagram style */}
      <header className="sticky top-0 z-50 glass border-b border-border/50">
        <div className="flex items-center justify-between h-12 px-4">
          <AnimatePresence mode="wait">
            {searchOpen ? (
              <motion.div
                key="search"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 w-full"
              >
                <button
                  onClick={() => { setSearchOpen(false); setSearchQuery(""); }}
                  className="text-muted-foreground hover:text-foreground shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="חפש מוצרים..."
                  className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground outline-none text-sm"
                  autoFocus
                  dir="rtl"
                />
              </motion.div>
            ) : (
              <motion.div
                key="header"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center justify-between w-full"
              >
                {isSandboxed ? (
                  <div className="w-5" />
                ) : (
                  <Link to="/" className="text-muted-foreground hover:text-foreground">
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                )}
                <h1 className="font-bold text-lg">{storeName}</h1>
                <div className="flex gap-3 items-center">
                  <button
                    onClick={() => { setSearchOpen(true); setTimeout(() => searchInputRef.current?.focus(), 100); }}
                    className="text-foreground hover:text-primary transition-colors"
                  >
                    <Search className="w-5 h-5" />
                  </button>
                  {isStoreAdmin && (
                    <button
                      onClick={() => setShowWizard(true)}
                      className="text-foreground hover:text-primary transition-colors"
                    >
                      <Plus className="w-6 h-6" />
                    </button>
                  )}
                  {cartItemCount > 0 && (
                    <Link to={`/store/${slug}/cart`} className="relative text-foreground">
                      <ShoppingBag className="w-5 h-5" />
                      <span className="absolute -top-1 -left-1 w-4 h-4 bg-primary rounded-full text-[10px] flex items-center justify-center text-primary-foreground font-bold">
                        {cartItemCount}
                      </span>
                    </Link>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Profile header — Instagram style with big avatar on top */}
      <section className="px-4 pt-4">
        {/* Big centered profile picture */}
        <div className="flex justify-center mb-6 pt-6">
          <div className="w-32 h-32 sm:w-44 sm:h-44 md:w-56 md:h-56 lg:w-[17.5rem] lg:h-[17.5rem] rounded-full overflow-hidden border-4 border-primary/60 shrink-0 shadow-xl p-1">
            {logoUrl ? (
              <img src={logoUrl} alt={storeName} className="w-full h-full object-cover rounded-full" />
            ) : (
              <div className="w-full h-full bg-surface flex items-center justify-center text-3xl font-bold text-muted-foreground rounded-full">
                {storeName?.[0]}
              </div>
            )}
          </div>
        </div>

        {/* Stats row */}
        <div className="flex justify-around text-center mb-4">
          <div>
            <p className="font-bold text-lg">{products?.length ?? 0}</p>
            <p className="text-xs text-muted-foreground">מוצרים</p>
          </div>
          <div>
            <p className="font-bold text-lg">{categories?.length ?? 0}</p>
            <p className="text-xs text-muted-foreground">קטגוריות</p>
          </div>
          <div>
            <p className="font-bold text-lg">{content?.length ?? 0}</p>
            <p className="text-xs text-muted-foreground">פוסטים</p>
          </div>
        </div>

        <div className="mb-3">
          <p className="font-bold text-sm">{storeName}</p>
          <p className="text-sm text-muted-foreground whitespace-pre-line">{storeBio || "אין תיאור"}</p>
        </div>

        <div className="flex gap-2 mb-4">
          {isStoreAdmin ? (
            <Link
              to={`/store/${slug}/admin`}
              className="flex-1 h-9 bg-surface text-foreground rounded-lg text-sm font-bold flex items-center justify-center hover:bg-surface-hover transition-colors border border-border/50"
            >
              ערוך חנות
            </Link>
          ) : (
            <Link
              to={`/store/${slug}/cart`}
              className="flex-1 h-9 bg-primary text-primary-foreground rounded-lg text-sm font-bold flex items-center justify-center hover:bg-primary/90 transition-colors"
            >
              <ShoppingBag className="w-4 h-4 ml-1" />
              הזמן עכשיו
            </Link>
          )}
          <button
            onClick={() => {
              const sandboxUrl = `${window.location.origin}/s/${slug}`;
              navigator.clipboard.writeText(sandboxUrl);
              import("sonner").then(({ toast }) => toast.success("הלינק הועתק!"));
            }}
            className="h-9 px-4 bg-surface rounded-lg text-sm font-medium text-foreground flex items-center gap-1 hover:bg-surface-hover transition-colors"
          >
            <Share2 className="w-4 h-4" />
            שתף
          </button>
          {store?.contact_whatsapp && (
            <a
              href={`https://wa.me/${store.contact_whatsapp.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 bg-[#25D366] text-white rounded-lg flex items-center gap-1.5 hover:opacity-90 transition-opacity text-sm font-medium"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            </a>
          )}
          {store?.contact_telegram && (
            <a
              href={`https://t.me/${store.contact_telegram.replace(/^@/, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 bg-[#2AABEE] text-white rounded-lg flex items-center gap-1.5 hover:opacity-90 transition-opacity text-sm font-medium"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
            </a>
          )}
        </div>
      </section>

      {/* Category highlights — Instagram stories style */}
      {(groups.length > 0 || standalone.length > 0) && (
        <section className="px-4 mb-4">
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide md:justify-center" dir="rtl">
            {/* "All" button */}
            <button
              onClick={() => setSelectedGroup(null)}
              className={`flex flex-col items-center gap-1 shrink-0 transition-opacity ${!selectedGroup ? "opacity-100" : "opacity-60"}`}
            >
              <div className="w-16 h-16 rounded-full bg-surface border-2 border-primary/50 flex items-center justify-center text-xs font-bold">
                הכל
              </div>
              <span className="text-[10px] text-muted-foreground">הכל</span>
            </button>

            {/* Groups (parent categories with subcategories) */}
            {groups.map(group => {
              const groupImg = getGroupImage(group);
              return (
                <button
                  key={group.key}
                  onClick={() => setSelectedGroup(selectedGroup === group.key ? null : group.key)}
                  className={`flex flex-col items-center gap-1 shrink-0 transition-opacity ${selectedGroup === group.key ? "opacity-100" : "opacity-60"}`}
                >
                  <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-primary/50">
                    {groupImg ? (
                      isVideoUrl(groupImg) ? (
                        <video src={groupImg} className="w-full h-full object-cover" muted autoPlay loop playsInline />
                      ) : (
                        <img src={groupImg} alt={group.label} className="w-full h-full object-cover" />
                      )
                    ) : (
                      <div className="w-full h-full bg-surface flex items-center justify-center text-xs font-bold">
                        {group.label.slice(0, 3)}
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground max-w-16 truncate">{group.label}</span>
                </button>
              );
            })}

            {/* Standalone categories */}
            {standalone.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedGroup(selectedGroup === cat.id ? null : cat.id)}
                onDoubleClick={() => {
                  if (isStoreAdmin) {
                    setEditingCategoryId(cat.id);
                    categoryFileRef.current?.click();
                  }
                }}
                className={`flex flex-col items-center gap-1 shrink-0 transition-opacity relative ${selectedGroup === cat.id ? "opacity-100" : "opacity-60"}`}
              >
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-primary/50">
                  {renderCategoryImage(cat)}
                </div>
                {isStoreAdmin && (
                  <div
                    className="absolute top-0 right-0 w-5 h-5 bg-primary rounded-full flex items-center justify-center cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingCategoryId(cat.id);
                      categoryFileRef.current?.click();
                    }}
                  >
                    <Camera className="w-3 h-3 text-primary-foreground" />
                  </div>
                )}
                <span className="text-[10px] text-muted-foreground max-w-16 truncate">{cat.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Tab bar — shows subcategory tabs when a group is selected, otherwise shows info/grid/reels */}
      <div className="flex border-b border-border/50">
        {activeGroup ? (
          <>
            {activeGroup.subcategories.map(sub => (
              <button
                key={sub.id}
                onClick={() => setSelectedSubCategory(selectedSubCategory === sub.id ? null : sub.id)}
                className={`flex-1 py-3 text-xs font-medium text-center border-b-2 transition-colors ${
                  selectedSubCategory === sub.id
                    ? "border-foreground text-foreground"
                    : !selectedSubCategory
                    ? "border-transparent text-muted-foreground/80"
                    : "border-transparent text-muted-foreground"
                }`}
              >
                {sub.label}
              </button>
            ))}
          </>
        ) : (
          <>
            <button
              onClick={() => setActiveTab("grid")}
              className={`flex-1 py-3 flex justify-center border-b-2 transition-colors ${activeTab === "grid" ? "border-foreground text-foreground" : "border-transparent text-muted-foreground"}`}
            >
              <Grid3X3 className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab("reels")}
              className={`flex-1 py-3 flex justify-center border-b-2 transition-colors ${activeTab === "reels" ? "border-foreground text-foreground" : "border-transparent text-muted-foreground"}`}
            >
              <Film className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab("info")}
              className={`flex-1 py-3 flex justify-center border-b-2 transition-colors ${activeTab === "info" ? "border-foreground text-foreground" : "border-transparent text-muted-foreground"}`}
            >
              <Info className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Content */}
      {(activeTab === "grid" || activeGroup) && (
        <div className="grid grid-cols-3 gap-0.5">
          {filteredProducts.length > 0 ? (
            filteredProducts.map((product, i) => {
              const firstMedia = product.images?.[0];
              const isVideo = firstMedia && isVideoUrl(firstMedia);
              return (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Link to={`/store/${slug}/product/${product.id}`}>
                    <div className="aspect-square bg-surface overflow-hidden relative group">
                      {firstMedia ? (
                        isVideo ? (
                          <video
                            src={firstMedia}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            muted
                            playsInline
                            preload="metadata"
                          />
                        ) : (
                          <img
                            src={firstMedia}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            loading="lazy"
                          />
                        )
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center">
                          <span className="text-xs font-bold text-foreground">{product.name}</span>
                          {product.strain_type && (
                            <span className="text-[10px] text-muted-foreground mt-1">
                              {product.strain_type === "indica" ? "אינדיקה" : product.strain_type === "sativa" ? "סאטיבה" : "היברידי"}
                            </span>
                          )}
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="text-white text-xs font-bold">{product.name}</span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })
          ) : (
            <div className="col-span-3 py-20 text-center text-muted-foreground">
              <p className="text-sm">אין מוצרים עדיין</p>
              {isStoreAdmin ? (
                <button onClick={() => setShowWizard(true)} className="text-primary text-xs mt-1 hover:underline">
                  + הוסף מוצר ראשון
                </button>
              ) : (
                <p className="text-xs mt-1">המנהל יוסיף מוצרים בקרוב</p>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === "reels" && !activeGroup && (
        <div>
          {content && content.length > 0 ? (
            <div className="grid grid-cols-3 gap-0.5">
              {content.map((item, i) => {
                const firstMedia = item.media_urls?.[0];
                const isVideo = firstMedia && isVideoUrl(firstMedia);
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <div className="aspect-square bg-surface overflow-hidden relative group">
                      {firstMedia ? (
                        isVideo ? (
                          <video
                            src={firstMedia}
                            className="w-full h-full object-cover"
                            muted
                            playsInline
                            preload="metadata"
                          />
                        ) : (
                          <img src={firstMedia} alt="" className="w-full h-full object-cover" loading="lazy" />
                        )
                      ) : (
                        <div className="w-full h-full flex items-center justify-center p-2 text-center">
                          <span className="text-xs text-muted-foreground">{item.caption?.slice(0, 50) ?? item.title ?? "תוכן"}</span>
                        </div>
                      )}
                      {isVideo && (
                        <div className="absolute top-1 left-1">
                          <Film className="w-4 h-4 text-white drop-shadow" />
                        </div>
                      )}
                      <div className="absolute bottom-1 right-1">
                        <span className="text-[9px] bg-black/60 text-white px-1.5 py-0.5 rounded-full">
                          {item.type === "post" ? "פוסט" : item.type === "story" ? "סטורי" : item.type === "highlight" ? "היילייט" : "ריל"}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="py-20 text-center text-muted-foreground">
              <Film className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">אין תוכן עדיין</p>
            </div>
          )}
        </div>
      )}

      {activeTab === "info" && !activeGroup && (
        <div className="p-4 space-y-4">
          <div className="bg-surface rounded-xl p-4">
            <h3 className="font-bold mb-2">אודות</h3>
            <p className="text-sm text-muted-foreground whitespace-pre-line">{storeBio || "אין תיאור"}</p>
          </div>
          {(store?.contact_phone || store?.contact_whatsapp || store?.contact_telegram) && (
            <div className="bg-surface rounded-xl p-4 space-y-3">
              <h3 className="font-bold mb-2">יצירת קשר</h3>
              {store.contact_phone && (
                <a href={`tel:${store.contact_phone}`} className="flex items-center gap-2 text-sm text-primary">
                  📞 {store.contact_phone}
                </a>
              )}
              {store.contact_whatsapp && (
                <a href={`https://wa.me/${store.contact_whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-[#25D366] font-medium">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                  WhatsApp
                </a>
              )}
              {store.contact_telegram && (
                <a href={`https://t.me/${store.contact_telegram.replace(/^@/, '')}`} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-[#2AABEE] font-medium">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
                  Telegram
                </a>
              )}
            </div>
          )}
          {store?.delivery_fee !== undefined && (
            <div className="bg-surface rounded-xl p-4">
              <h3 className="font-bold mb-2">משלוח</h3>
              <p className="text-sm text-muted-foreground">דמי משלוח: ₪{store.delivery_fee}</p>
              {store.min_order > 0 && <p className="text-sm text-muted-foreground">הזמנה מינימלית: ₪{store.min_order}</p>}
            </div>
          )}
        </div>
      )}

      {/* Bottom nav */}
      <nav className="fixed bottom-0 inset-x-0 z-50 glass border-t border-border/50">
        <div className="flex items-center justify-around h-14 max-w-md mx-auto">
          <Link to="/" className="flex flex-col items-center gap-0.5 text-muted-foreground hover:text-foreground">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
            <span className="text-[10px]">בית</span>
          </Link>
          <Link to={`/store/${slug}`} className="flex flex-col items-center gap-0.5 text-primary">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
            <span className="text-[10px]">חנות</span>
          </Link>
          <Link to={`/store/${slug}/cart`} className="flex flex-col items-center gap-0.5 text-muted-foreground hover:text-foreground relative">
            <ShoppingBag className="w-6 h-6" />
            {cartItemCount > 0 && (
              <span className="absolute -top-1 right-2 w-4 h-4 bg-primary rounded-full text-[10px] flex items-center justify-center text-primary-foreground font-bold">
                {cartItemCount}
              </span>
            )}
            <span className="text-[10px]">עגלה</span>
          </Link>
          <Link to={`/store/${slug}/orders`} className="flex flex-col items-center gap-0.5 text-muted-foreground hover:text-foreground">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
            <span className="text-[10px]">הזמנות</span>
          </Link>
        </div>
      </nav>

      {/* Product Wizard */}
      <AnimatePresence>
        {showWizard && store && categories && (
          <ProductWizard
            storeId={store.id}
            categories={categories}
            onClose={() => setShowWizard(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default StoreProfile;
