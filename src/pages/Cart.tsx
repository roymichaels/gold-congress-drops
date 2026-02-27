import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowRight, Trash2, Minus, Plus } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useStore } from "@/hooks/useStoreData";
import { useStoreTheme } from "@/hooks/useStoreTheme";
import { Button } from "@/components/ui/button";

const Cart = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: store } = useStore(slug!);
  const { getStoreItems, getStoreTotal, removeItem, updateQuantity } = useCart();
  const navigate = useNavigate();
  useStoreTheme(store);

  const items = store ? getStoreItems(store.id) : [];
  const subtotal = store ? getStoreTotal(store.id) : 0;
  const deliveryFee = store?.delivery_fee ?? 0;
  const total = subtotal + deliveryFee;

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}`} className="text-muted-foreground"><ArrowRight className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">עגלת קניות</h1>
        <div className="w-5" />
      </header>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <p className="text-lg mb-2">העגלה ריקה</p>
          <Link to={`/store/${slug}`} className="text-primary text-sm hover:underline">חזרה לחנות</Link>
        </div>
      ) : (
        <>
          <div className="p-4 space-y-3">
            {items.map(item => (
              <div key={item.productId} className="bg-surface rounded-xl p-3 flex gap-3">
                <div className="w-16 h-16 bg-background rounded-lg overflow-hidden shrink-0">
                  {item.image ? (
                    /\.(mp4|webm|mov|avi|mkv)(\?|$)/i.test(item.image) ? (
                      <video src={item.image} className="w-full h-full object-cover" muted playsInline preload="metadata" />
                    ) : (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    )
                  ) : <div className="w-full h-full flex items-center justify-center text-xs font-bold text-muted-foreground">{item.name[0]}</div>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.tierLabel} • ₪{item.unitPrice} ליחידה</p>
                  <div className="flex items-center gap-2 mt-1">
                    <button onClick={() => updateQuantity(item.productId, item.quantity - 1, item.unitPrice, item.tierLabel)} className="w-7 h-7 bg-background rounded-lg flex items-center justify-center"><Minus className="w-3 h-3" /></button>
                    <span className="text-sm font-bold w-6 text-center">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.productId, item.quantity + 1, item.unitPrice, item.tierLabel)} className="w-7 h-7 bg-background rounded-lg flex items-center justify-center"><Plus className="w-3 h-3" /></button>
                  </div>
                </div>
                <div className="flex flex-col items-end justify-between">
                  <button onClick={() => removeItem(item.productId)} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-4 h-4" /></button>
                  <p className="font-bold text-sm">₪{(item.quantity * item.unitPrice).toFixed(0)}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="p-4 space-y-2 border-t border-border/50">
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">סה"כ מוצרים</span><span>₪{subtotal.toFixed(0)}</span></div>
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">משלוח</span><span>₪{deliveryFee}</span></div>
            <div className="flex justify-between font-bold text-lg pt-2 border-t border-border/50"><span>סה"כ</span><span>₪{total.toFixed(0)}</span></div>
          </div>

          <div className="fixed bottom-0 inset-x-0 z-50 glass border-t border-border/50 p-4">
            <Button onClick={() => navigate(`/store/${slug}/checkout`)} className="w-full h-12 rounded-xl text-base font-bold">
              המשך לתשלום • ₪{total.toFixed(0)}
            </Button>
          </div>
        </>
      )}
    </div>
  );
};

export default Cart;
