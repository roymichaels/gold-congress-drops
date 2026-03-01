import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowLeft, Copy, Check } from "lucide-react";
import { useStore } from "@/hooks/useStoreData";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { useStoreTheme } from "@/hooks/useStoreTheme";
import { useLanguage } from "@/contexts/LanguageContext";
import { createOrder, getStorePaymentOptions, StorePaymentOption } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { addressSchema, phoneSchema, notesSchema } from "@/lib/validation";
import { useQuery } from "@tanstack/react-query";

const Checkout = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: store } = useStore(slug!);
  const { getStoreItems, getStoreTotal, clearCart } = useCart();
  const { user } = useAuth();
  const { t, isRTL } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();
  useStoreTheme(store);

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [copiedAddress, setCopiedAddress] = useState(false);

  const { data: paymentOptions = [] } = useQuery({
    queryKey: ["store_payment_options", store?.id],
    queryFn: () => getStorePaymentOptions(store!.id),
    enabled: !!store?.id,
  });

  useEffect(() => {
    if (paymentOptions.length === 1 && !selectedPaymentId) {
      setSelectedPaymentId(paymentOptions[0].id);
    }
  }, [paymentOptions, selectedPaymentId]);

  const selectedPayment = paymentOptions.find(p => p.id === selectedPaymentId);
  const items = store ? getStoreItems(store.id) : [];
  const subtotal = store ? getStoreTotal(store.id) : 0;
  const deliveryFee = store?.delivery_fee ?? 0;
  const total = subtotal + deliveryFee;
  const hasCryptoOptions = paymentOptions.length > 0;

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    const aRes = addressSchema.safeParse(address);
    if (!aRes.success) errs.address = aRes.error.errors[0].message;
    const pRes = phoneSchema.safeParse(phone);
    if (!pRes.success || !phone.trim()) errs.phone = t("checkout.phoneRequired");
    const nRes = notesSchema.safeParse(notes);
    if (!nRes.success) errs.notes = nRes.error.errors[0].message;
    if (hasCryptoOptions && !selectedPaymentId) errs.payment = t("checkout.selectPayment");
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const copyWalletAddress = async () => {
    if (!selectedPayment) return;
    await navigator.clipboard.writeText(selectedPayment.wallet_address);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    if (!user || !store) {
      toast({ title: t("checkout.loginFirst"), variant: "destructive" });
      navigate("/login");
      return;
    }
    if (store.min_order && subtotal < store.min_order) {
      toast({ title: t("checkout.minOrder"), description: `${t("checkout.minOrderDesc")} ₪${store.min_order}`, variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const order = await createOrder(
        { store_id: store.id, customer_id: user.id, total, delivery_address: address.trim(), contact_phone: phone.trim(), notes: notes.trim() || null, payment_option_id: selectedPaymentId || null },
        items.map(item => ({ product_id: item.productId, quantity: item.quantity, unit_price: item.unitPrice, tier_label: item.tierLabel }))
      );
      clearCart();
      toast({ title: t("checkout.success"), description: t("checkout.successDesc") });
      navigate(`/store/${slug}/track/${order.id}`);
    } catch {
      toast({ title: t("common.error"), description: t("checkout.errorSubmit"), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-6">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}/cart`} className="text-muted-foreground"><BackArrow className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">{t("checkout.title")}</h1>
        <div className="w-5" />
      </header>

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        {hasCryptoOptions ? (
          <div className="space-y-2">
            <h3 className="font-bold text-sm">{t("checkout.paymentMethod")}</h3>
            {paymentOptions.length === 1 ? (
              <div className="bg-surface rounded-xl p-4 border-2 border-primary">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm">{paymentOptions[0].coin_name}</span>
                  <span className="text-xs text-muted-foreground">{paymentOptions[0].network}</span>
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-xs text-muted-foreground truncate flex-1" dir="ltr">{paymentOptions[0].wallet_address}</p>
                  <button type="button" onClick={copyWalletAddress} className="text-primary shrink-0">
                    {copiedAddress ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {paymentOptions.map(opt => (
                  <button key={opt.id} type="button"
                    onClick={() => { setSelectedPaymentId(opt.id); setErrors(p => ({ ...p, payment: "" })); }}
                    className={`w-full text-start bg-surface rounded-xl p-4 transition-colors ${selectedPaymentId === opt.id ? "border-2 border-primary" : "border border-border/50"}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-sm">{opt.coin_name}</span>
                      <span className="text-xs text-muted-foreground">{opt.network}</span>
                    </div>
                    {selectedPaymentId === opt.id && (
                      <div className="flex items-center gap-2 mt-2">
                        <p className="text-xs text-muted-foreground truncate flex-1" dir="ltr">{opt.wallet_address}</p>
                        <span onClick={(e) => { e.stopPropagation(); copyWalletAddress(); }} className="text-primary shrink-0 cursor-pointer">
                          {copiedAddress ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </span>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
            {errors.payment && <p className="text-xs text-destructive">{errors.payment}</p>}
            <p className="text-xs text-muted-foreground">{t("checkout.transferDesc")}</p>
          </div>
        ) : (
          <div className="bg-surface rounded-xl p-4">
            <h3 className="font-bold mb-1 text-sm">{t("checkout.cashOnly")}</h3>
            <p className="text-xs text-muted-foreground">{t("checkout.cashDesc")}</p>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <Input placeholder={t("checkout.address")} value={address} onChange={e => { setAddress(e.target.value); setErrors(p => ({ ...p, address: "" })); }}
              className={`h-12 bg-surface border-border/50 rounded-xl ${errors.address ? "border-destructive" : ""}`} required maxLength={500} />
            {errors.address && <p className="text-xs text-destructive mt-1">{errors.address}</p>}
          </div>
          <div>
            <Input placeholder={t("checkout.phone")} value={phone} onChange={e => { setPhone(e.target.value); setErrors(p => ({ ...p, phone: "" })); }}
              className={`h-12 bg-surface border-border/50 rounded-xl ${errors.phone ? "border-destructive" : ""}`} required dir="ltr" type="tel" maxLength={20} />
            {errors.phone && <p className="text-xs text-destructive mt-1">{errors.phone}</p>}
          </div>
          <div>
            <Textarea placeholder={t("checkout.notes")} value={notes} onChange={e => { setNotes(e.target.value); setErrors(p => ({ ...p, notes: "" })); }}
              className="bg-surface border-border/50 rounded-xl min-h-[80px]" maxLength={1000} />
            {errors.notes && <p className="text-xs text-destructive mt-1">{errors.notes}</p>}
          </div>
        </div>

        <div className="bg-surface rounded-xl p-4 space-y-2">
          <div className="flex justify-between text-sm"><span className="text-muted-foreground">{t("cart.subtotal")}</span><span>₪{subtotal.toFixed(0)}</span></div>
          <div className="flex justify-between text-sm"><span className="text-muted-foreground">{t("cart.deliveryFee")}</span><span>₪{deliveryFee}</span></div>
          <div className="flex justify-between font-bold text-lg pt-2 border-t border-border/50"><span>{t("checkout.totalToPay")}</span><span>₪{total.toFixed(0)}</span></div>
        </div>

        <Button type="submit" className="w-full h-12 rounded-xl text-base font-bold" disabled={loading || items.length === 0}>
          {loading ? t("checkout.submitting") : `${t("checkout.submit")} • ₪${total.toFixed(0)}`}
        </Button>
      </form>
    </div>
  );
};

export default Checkout;
