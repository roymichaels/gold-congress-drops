import { useParams, Link } from "react-router-dom";
import { ArrowRight, ShoppingBag, Edit2 } from "lucide-react";
import { useProduct, usePriceTiers, useStore, useCategories } from "@/hooks/useStoreData";
import { useCart } from "@/contexts/CartContext";
import { useUserRole } from "@/hooks/useUserRole";
import { useStoreTheme } from "@/hooks/useStoreTheme";
import { useState, useMemo } from "react";
import { AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import ProductWizard from "@/components/ProductWizard";

const ProductDetail = () => {
  const { slug, productId } = useParams<{ slug: string; productId: string }>();
  const { data: store } = useStore(slug!);
  const { data: product, isLoading } = useProduct(productId!);
  const { data: tiers } = usePriceTiers(productId!);
  const { data: categories } = useCategories(store?.id ?? "");
  const { addItem } = useCart();
  const { isStoreAdmin } = useUserRole(store?.id);
  const { toast } = useToast();
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [showWizard, setShowWizard] = useState(false);
  useStoreTheme(store);

  const currentTier = useMemo(() => {
    if (!tiers || tiers.length === 0) return null;
    return tiers.find(t => quantity >= t.min_quantity && (!t.max_quantity || quantity <= t.max_quantity)) ?? tiers[0];
  }, [tiers, quantity]);

  const handleAddToCart = () => {
    if (!product || !currentTier) return;
    addItem({
      productId: product.id,
      storeId: product.store_id,
      name: product.name,
      image: product.images?.[0] ?? "",
      quantity,
      unitPrice: currentTier.price_per_unit,
      tierLabel: currentTier.label ?? "",
    });
    toast({ title: "נוסף לעגלה", description: `${product.name} x${quantity}` });
  };

  if (isLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (!product) {
    return <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">מוצר לא נמצא</div>;
  }

  const strainLabel = product.strain_type === "indica" ? "אינדיקה" : product.strain_type === "sativa" ? "סאטיבה" : product.strain_type === "hybrid" ? "היברידי" : null;

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}`} className="text-muted-foreground hover:text-foreground"><ArrowRight className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold text-sm truncate">{product.name}</h1>
        <div className="flex items-center gap-2">
          {isStoreAdmin && (
            <button onClick={() => setShowWizard(true)} className="text-muted-foreground hover:text-primary">
              <Edit2 className="w-5 h-5" />
            </button>
          )}
          <Link to={`/store/${slug}/cart`} className="text-muted-foreground hover:text-foreground"><ShoppingBag className="w-5 h-5" /></Link>
        </div>
      </header>

      {/* Media gallery */}
      <div className="aspect-square bg-surface relative overflow-hidden">
        {product.images?.length > 0 ? (
          /\.(mp4|webm|mov|avi|mkv)(\?|$)/i.test(product.images[activeImage]) ? (
            <video src={product.images[activeImage]} className="w-full h-full object-cover" controls autoPlay muted loop />
          ) : (
            <img src={product.images[activeImage]} alt={product.name} className="w-full h-full object-cover" />
          )
        ) : (
          <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-muted-foreground">{product.name[0]}</div>
        )}
        {product.images?.length > 1 && (
          <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5">
            {product.images.map((_, i) => (
              <button key={i} onClick={() => setActiveImage(i)} className={`w-2 h-2 rounded-full transition-colors ${i === activeImage ? "bg-primary" : "bg-foreground/30"}`} />
            ))}
          </div>
        )}
      </div>

      <div className="p-4 space-y-4">
        {/* Name + strain */}
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl font-bold">{product.name}</h2>
            {strainLabel && (
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                product.strain_type === "indica" ? "bg-purple-500/20 text-purple-300" :
                product.strain_type === "sativa" ? "bg-green-500/20 text-green-300" :
                "bg-yellow-500/20 text-yellow-300"
              }`}>{strainLabel}</span>
            )}
          </div>
          {product.name_en && <p className="text-sm text-muted-foreground" dir="ltr">{product.name_en}</p>}
        </div>

        {product.description && <p className="text-sm text-muted-foreground">{product.description}</p>}

        {/* Price tiers */}
        {tiers && tiers.length > 0 && (
          <div className="bg-surface rounded-xl p-4">
            <h3 className="font-bold text-sm mb-3">מחירון</h3>
            <div className="space-y-2">
              {tiers.map(tier => (
                <div key={tier.id} className={`flex justify-between items-center p-2 rounded-lg transition-colors ${currentTier?.id === tier.id ? "bg-primary/10 border border-primary/30" : "bg-background/50"}`}>
                  <span className="text-sm">{tier.label ?? `${tier.min_quantity}${tier.max_quantity ? `-${tier.max_quantity}` : "+"}`}</span>
                  <span className="font-bold text-sm">₪{tier.price_per_unit}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quantity selector */}
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium">כמות:</span>
          <div className="flex items-center gap-3 bg-surface rounded-xl">
            <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="w-10 h-10 flex items-center justify-center text-lg font-bold hover:bg-surface-hover rounded-r-xl">-</button>
            <span className="font-bold w-8 text-center">{quantity}</span>
            <button onClick={() => setQuantity(q => q + 1)} className="w-10 h-10 flex items-center justify-center text-lg font-bold hover:bg-surface-hover rounded-l-xl">+</button>
          </div>
          {currentTier && <span className="text-sm text-muted-foreground mr-auto">₪{(quantity * currentTier.price_per_unit).toFixed(0)}</span>}
        </div>
      </div>

      {/* Fixed bottom bar */}
      <div className="fixed bottom-0 inset-x-0 z-50 glass border-t border-border/50 p-4">
        <Button onClick={handleAddToCart} className="w-full h-12 rounded-xl text-base font-bold" disabled={!currentTier}>
          <ShoppingBag className="w-5 h-5 ml-2" />
          הוסף לעגלה {currentTier ? `• ₪${(quantity * currentTier.price_per_unit).toFixed(0)}` : ""}
        </Button>
      </div>

      {/* Edit Wizard */}
      <AnimatePresence>
        {showWizard && store && categories && (
          <ProductWizard
            storeId={store.id}
            categories={categories}
            onClose={() => setShowWizard(false)}
            editProduct={product}
            editTiers={tiers}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProductDetail;