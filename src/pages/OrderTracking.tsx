import { useParams, Link } from "react-router-dom";
import { ArrowRight, ArrowLeft, CheckCircle, Truck, Package, Clock } from "lucide-react";
import { useOrder, useStore } from "@/hooks/useStoreData";
import { useStoreTheme } from "@/hooks/useStoreTheme";
import { useLanguage } from "@/contexts/LanguageContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const OrderTracking = () => {
  const { slug, orderId } = useParams<{ slug: string; orderId: string }>();
  const { data: order, isLoading } = useOrder(orderId!);
  const { data: store } = useStore(slug!);
  const { t, lang, isRTL } = useLanguage();
  useStoreTheme(store);

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const steps = [
    { key: "received", label: t("status.received"), icon: Clock },
    { key: "preparing", label: t("status.preparing"), icon: Package },
    { key: "en_route", label: t("tracking.onTheWay"), icon: Truck },
    { key: "delivered", label: t("status.delivered"), icon: CheckCircle },
  ];

  const { data: itemsWithProducts } = useQuery({
    queryKey: ["order_items_with_products", orderId],
    queryFn: async () => {
      const { data, error } = await supabase.from("order_items").select("*, products(name, name_en)").eq("order_id", orderId!);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!orderId,
  });

  if (isLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (!order) {
    return <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">{t("tracking.notFound")}</div>;
  }

  const currentIdx = steps.findIndex(s => s.key === order.status);
  const isCancelled = order.status === "cancelled";

  return (
    <div className="min-h-screen bg-background pb-6">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}/orders`} className="text-muted-foreground"><BackArrow className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">{t("tracking.title")}</h1>
        <div className="w-5" />
      </header>

      <div className="p-4 space-y-6">
        {isCancelled ? (
          <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-4 text-center">
            <p className="text-destructive font-bold">{t("tracking.cancelled")}</p>
          </div>
        ) : (
          <div className="bg-surface rounded-xl p-6">
            <div className="flex flex-col">
              {steps.map((step, i) => {
                const isActive = i <= currentIdx;
                const Icon = step.icon;
                return (
                  <div key={step.key} className="relative flex items-center gap-4">
                    {i < steps.length - 1 && (
                      <div className={`absolute ${isRTL ? 'right-5' : 'left-5'} top-10 w-0.5 h-6 ${i < currentIdx ? "bg-primary" : "bg-border"}`} />
                    )}
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 z-10 ${isActive ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground"}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 pb-6">
                      <p className={`font-bold text-sm ${isActive ? "text-foreground" : "text-muted-foreground"}`}>{step.label}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="bg-surface rounded-xl p-4">
          <h3 className="font-bold text-sm mb-2">{t("tracking.details")}</h3>
          <div className="space-y-1 text-sm text-muted-foreground">
            <p>{t("tracking.address")} {order.delivery_address}</p>
            <p>{t("tracking.phone")} {order.contact_phone}</p>
            {order.notes && <p>{t("tracking.notes")} {order.notes}</p>}
            <p>{t("tracking.date")} {new Date(order.created_at).toLocaleDateString(lang === "he" ? "he-IL" : "en-US")}</p>
          </div>
        </div>

        <div className="bg-surface rounded-xl p-4">
          <h3 className="font-bold text-sm mb-3">{t("tracking.items")} · ₪{order.total}</h3>
          {itemsWithProducts && itemsWithProducts.length > 0 ? (
            <div className="space-y-2">
              {itemsWithProducts.map((item: any) => (
                <div key={item.id} className="flex justify-between items-center text-sm">
                  <div>
                    <span className="text-foreground font-medium">{(item.products as any)?.name ?? t("tracking.product")}</span>
                    {item.tier_label && <span className="text-muted-foreground text-xs mx-1">· {item.tier_label}</span>}
                    <span className="text-muted-foreground text-xs mx-1">×{item.quantity}</span>
                  </div>
                  <span className="text-muted-foreground">₪{(item.quantity * item.unit_price).toFixed(0)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t("tracking.loadingItems")}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderTracking;
