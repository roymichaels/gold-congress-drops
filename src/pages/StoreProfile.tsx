import { useState, useMemo, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Grid3X3, Film, Info, ShoppingBag, ArrowRight, Share2, Plus, Edit2 } from "lucide-react";
import { useStore, useCategories, useProducts, useStoreContent, usePriceTiers } from "@/hooks/useStoreData";
import { useCart } from "@/contexts/CartContext";
import { useUserRole } from "@/hooks/useUserRole";
import ProductWizard from "@/components/ProductWizard";
import congressLogo1 from "@/assets/congress-logo-1.jpg";
import congressLogo2 from "@/assets/congress-logo-2.jpg";
import type { Category, Product } from "@/lib/api";

type Tab = "grid" | "reels" | "info";

// Define category groups — parent categories that contain subcategories
interface CategoryGroup {
  key: string;
  label: string;
  /** Category IDs that belong to this group (subcategories) */
  categoryIds: string[];
  /** Labels for subcategory tabs */
  subcategories: { id: string; label: string }[];
}

/**
 * Build category groups from flat category list.
 * Groups together categories that share a common parent concept.
 */
const buildCategoryGroups = (categories: Category[]): {
  groups: CategoryGroup[];
  standalone: Category[];
} => {
  const byId = new Map(categories.map(c => [c.id, c]));
  const used = new Set<string>();

  // Define known groupings by english name patterns
  const groupDefs: { key: string; label: string; matches: (c: Category) => boolean }[] = [
    {
      key: "top",
      label: "טופ מיובא",
      matches: c => {
        const en = (c.name_en ?? "").toUpperCase();
        return en.includes("TOP") && (en.includes("LARGE") || en.includes("MEDIUM") || en.includes("SMALL") || en === "TOP IMPORTED");
      },
    },
    {
      key: "boutique",
      label: "בוטיק",
      matches: c => {
        const en = (c.name_en ?? "").toUpperCase();
        return en.includes("BOUTIQUE") || en === "SMALL BOUTIQUE";
      },
    },
    {
      key: "vapes",
      label: "וייפ",
      matches: c => {
        const en = (c.name_en ?? "").toUpperCase();
        return en.includes("VAPE") || en === "CARTS" || en === "2ML VAPES";
      },
    },
  ];

  const groups: CategoryGroup[] = [];

  for (const def of groupDefs) {
    const matched = categories.filter(c => def.matches(c));
    if (matched.length > 1) {
      groups.push({
        key: def.key,
        label: def.label,
        categoryIds: matched.map(c => c.id),
        subcategories: matched.map(c => ({ id: c.id, label: c.name })),
      });
      matched.forEach(c => used.add(c.id));
    }
  }

  const standalone = categories.filter(c => !used.has(c.id));
  return { groups, standalone };
};

const StoreProfile = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: store, isLoading: storeLoading } = useStore(slug!);
  const { data: categories } = useCategories(store?.id ?? "");
  const { data: products } = useProducts(store?.id ?? "");
  const { data: content } = useStoreContent(store?.id ?? "");
  const { getStoreItems } = useCart();
  const { isStoreAdmin } = useUserRole(store?.id);
  const [activeTab, setActiveTab] = useState<Tab>("grid");
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null);
  const [showWizard, setShowWizard] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const { groups, standalone } = useMemo(() => {
    if (!categories) return { groups: [], standalone: [] };
    return buildCategoryGroups(categories);
  }, [categories]);

  // Find active group (if any)
  const activeGroup = groups.find(g => g.key === selectedGroup);

  // Determine which category IDs to filter by
  const activeCategoryIds = useMemo(() => {
    if (!selectedGroup) return null; // show all
    if (activeGroup) {
      // If a subcategory is selected within the group, filter to just that
      if (selectedSubCategory) return [selectedSubCategory];
      // Otherwise show all subcategories of the group
      return activeGroup.categoryIds;
    }
    // It's a standalone category id
    return [selectedGroup];
  }, [selectedGroup, activeGroup, selectedSubCategory]);

  const filteredProducts = useMemo(() => {
    if (!products) return [];
    if (!activeCategoryIds) return products;
    return products.filter(p => p.category_id && activeCategoryIds.includes(p.category_id));
  }, [products, activeCategoryIds]);

  const cartItemCount = store ? getStoreItems(store.id).length : 0;

  // Apply store theme
  useEffect(() => {
    if (store?.theme_config) {
      const root = document.documentElement;
      root.setAttribute("data-store-theme", "true");
      root.style.setProperty("--store-primary", store.theme_config.primary_color);
      root.style.setProperty("--store-accent", store.theme_config.accent_color);
      root.style.setProperty("--background", store.theme_config.background_color);
      return () => {
        root.removeAttribute("data-store-theme");
        root.style.removeProperty("--store-primary");
        root.style.removeProperty("--store-accent");
        root.style.removeProperty("--background");
      };
    }
  }, [store]);

  // Reset subcategory when group changes
  useEffect(() => {
    setSelectedSubCategory(null);
  }, [selectedGroup]);

  const isCongress = slug === "congress";
  const logoUrl = store?.logo_url ?? (isCongress ? congressLogo1 : null);
  const storeName = store?.name ?? (isCongress ? "הקונגרס" : slug);
  const storeBio = store?.bio ?? (isCongress ? "🌿 Premium Quality | משלוח מהיר | תשלום במזומן" : "");

  if (storeLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Top bar — Instagram style */}
      <header className="sticky top-0 z-50 glass border-b border-border/50">
        <div className="flex items-center justify-between h-12 px-4">
          <Link to="/" className="text-muted-foreground hover:text-foreground">
            <ArrowRight className="w-5 h-5" />
          </Link>
          <h1 className="font-bold text-lg">{storeName}</h1>
          <div className="flex gap-3 items-center">
            {isStoreAdmin && (
              <button
                onClick={() => { setEditingProduct(null); setShowWizard(true); }}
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
        </div>
      </header>

      {/* Profile header — Instagram style */}
      <section className="px-4 pt-4">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-primary/50 shrink-0">
            {logoUrl ? (
              <img src={logoUrl} alt={storeName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-surface flex items-center justify-center text-2xl font-bold text-muted-foreground">
                {storeName?.[0]}
              </div>
            )}
          </div>
          <div className="flex-1 flex justify-around text-center">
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
        </div>

        <div className="mb-3">
          <p className="font-bold text-sm">{storeName}</p>
          <p className="text-sm text-muted-foreground whitespace-pre-line">{storeBio}</p>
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
          <button className="h-9 px-4 bg-surface rounded-lg text-sm font-medium text-foreground flex items-center gap-1 hover:bg-surface-hover transition-colors">
            <Share2 className="w-4 h-4" />
            שתף
          </button>
          {store?.contact_phone && (
            <a href={`https://t.me/${store.contact_phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="h-9 px-3 bg-[hsl(200_80%_50%)] text-white rounded-lg flex items-center hover:opacity-90 transition-opacity">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
            </a>
          )}
        </div>
      </section>

      {/* Category highlights — Instagram stories style */}
      {(groups.length > 0 || standalone.length > 0) && (
        <section className="px-4 mb-4">
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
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
            {groups.map(group => (
              <button
                key={group.key}
                onClick={() => setSelectedGroup(selectedGroup === group.key ? null : group.key)}
                className={`flex flex-col items-center gap-1 shrink-0 transition-opacity ${selectedGroup === group.key ? "opacity-100" : "opacity-60"}`}
              >
                <div className="w-16 h-16 rounded-full bg-surface border-2 border-primary/50 flex items-center justify-center text-xs font-bold">
                  {group.label.slice(0, 3)}
                </div>
                <span className="text-[10px] text-muted-foreground max-w-16 truncate">{group.label}</span>
              </button>
            ))}

            {/* Standalone categories */}
            {standalone.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedGroup(selectedGroup === cat.id ? null : cat.id)}
                className={`flex flex-col items-center gap-1 shrink-0 transition-opacity ${selectedGroup === cat.id ? "opacity-100" : "opacity-60"}`}
              >
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-primary/50">
                  {cat.image_url ? (
                    <img src={cat.image_url} alt={cat.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-surface flex items-center justify-center text-xs font-bold">
                      {cat.name.slice(0, 2)}
                    </div>
                  )}
                </div>
                <span className="text-[10px] text-muted-foreground max-w-16 truncate">{cat.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Tab bar — shows subcategory tabs when a group is selected, otherwise shows info/grid/reels */}
      <div className="flex border-b border-border/50">
        {activeGroup ? (
          // Subcategory tabs for the selected group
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
          // Default Instagram-style tabs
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
            filteredProducts.map((product, i) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.03 }}
              >
                <Link to={`/store/${slug}/product/${product.id}`}>
                  <div className="aspect-square bg-surface overflow-hidden relative group">
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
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
                    {/* Admin edit button */}
                    {isStoreAdmin && (
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setEditingProduct(product);
                          setShowWizard(true);
                        }}
                        className="absolute top-1.5 left-1.5 w-7 h-7 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-white" />
                      </button>
                    )}
                  </div>
                </Link>
              </motion.div>
            ))
          ) : (
            <div className="col-span-3 py-20 text-center text-muted-foreground">
              <p className="text-sm">אין מוצרים עדיין</p>
              {isStoreAdmin ? (
                <button onClick={() => { setEditingProduct(null); setShowWizard(true); }} className="text-primary text-xs mt-1 hover:underline">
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
        <div className="py-20 text-center text-muted-foreground">
          <Film className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">אין תוכן עדיין</p>
        </div>
      )}

      {activeTab === "info" && !activeGroup && (
        <div className="p-4 space-y-4">
          <div className="bg-surface rounded-xl p-4">
            <h3 className="font-bold mb-2">אודות</h3>
            <p className="text-sm text-muted-foreground">{storeBio || "אין תיאור"}</p>
          </div>
          {store?.contact_phone && (
            <div className="bg-surface rounded-xl p-4">
              <h3 className="font-bold mb-2">יצירת קשר</h3>
              <a href={`tel:${store.contact_phone}`} className="text-sm text-primary">{store.contact_phone}</a>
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
            onClose={() => { setShowWizard(false); setEditingProduct(null); }}
            editProduct={editingProduct}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default StoreProfile;
