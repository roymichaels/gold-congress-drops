import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useStore } from "@/hooks/useStoreData";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { useStoreTheme } from "@/hooks/useStoreTheme";
import { createOrder } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

const Checkout = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: store } = useStore(slug!);
  const { getStoreItems, getStoreTotal, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  useStoreTheme(store);

  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  const items = store ? getStoreItems(store.id) : [];
  const subtotal = store ? getStoreTotal(store.id) : 0;
  const deliveryFee = store?.delivery_fee ?? 0;
  const total = subtotal + deliveryFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !store) {
      toast({ title: "יש להתחבר תחילה", variant: "destructive" });
      navigate("/login");
      return;
    }
    if (store.min_order && subtotal < store.min_order) {
      toast({ title: "הזמנה מינימלית", description: `הזמנה מינימלית בחנות זו היא ₪${store.min_order}`, variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const order = await createOrder(
        { store_id: store.id, customer_id: user.id, total, delivery_address: address, contact_phone: phone, notes: notes || null },
        items.map(item => ({ product_id: item.productId, quantity: item.quantity, unit_price: item.unitPrice, tier_label: item.tierLabel }))
      );
      clearCart();
      toast({ title: "ההזמנה נשלחה!", description: "נעדכן אותך כשהיא בדרך" });
      navigate(`/store/${slug}/track/${order.id}`);
    } catch (err: any) {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-6">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}/cart`} className="text-muted-foreground"><ArrowRight className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">תשלום</h1>
        <div className="w-5" />
      </header>

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        <div className="bg-surface rounded-xl p-4">
          <h3 className="font-bold mb-1 text-sm">💵 תשלום במזומן בלבד</h3>
          <p className="text-xs text-muted-foreground">התשלום יתבצע בעת קבלת המשלוח</p>
        </div>

        <div className="space-y-3">
          <Input placeholder="כתובת למשלוח" value={address} onChange={e => setAddress(e.target.value)} className="h-12 bg-surface border-border/50 rounded-xl" required />
          <Input placeholder="טלפון" value={phone} onChange={e => setPhone(e.target.value)} className="h-12 bg-surface border-border/50 rounded-xl" required dir="ltr" type="tel" />
          <Textarea placeholder="הערות להזמנה (אופציונלי)" value={notes} onChange={e => setNotes(e.target.value)} className="bg-surface border-border/50 rounded-xl min-h-[80px]" />
        </div>

        <div className="bg-surface rounded-xl p-4 space-y-2">
          <div className="flex justify-between text-sm"><span className="text-muted-foreground">סה"כ מוצרים</span><span>₪{subtotal.toFixed(0)}</span></div>
          <div className="flex justify-between text-sm"><span className="text-muted-foreground">משלוח</span><span>₪{deliveryFee}</span></div>
          <div className="flex justify-between font-bold text-lg pt-2 border-t border-border/50"><span>סה"כ לתשלום</span><span>₪{total.toFixed(0)}</span></div>
        </div>

        <Button type="submit" className="w-full h-12 rounded-xl text-base font-bold" disabled={loading || items.length === 0}>
          {loading ? "שולח הזמנה..." : `אשר הזמנה • ₪${total.toFixed(0)}`}
        </Button>
      </form>
    </div>
  );
};

export default Checkout;
