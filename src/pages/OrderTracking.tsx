import { useParams, Link } from "react-router-dom";
import { ArrowRight, CheckCircle, Truck, Package, Clock } from "lucide-react";
import { useOrder, useOrderItems, useStore } from "@/hooks/useStoreData";
import { useProduct } from "@/hooks/useStoreData";
import { useStoreTheme } from "@/hooks/useStoreTheme";

const steps = [
  { key: "received", label: "התקבלה", icon: Clock },
  { key: "preparing", label: "בהכנה", icon: Package },
  { key: "en_route", label: "בדרך אליך", icon: Truck },
  { key: "delivered", label: "נמסרה", icon: CheckCircle },
];

const OrderTracking = () => {
  const { slug, orderId } = useParams<{ slug: string; orderId: string }>();
  const { data: order, isLoading } = useOrder(orderId!);
  const { data: items } = useOrderItems(orderId!);
  const { data: store } = useStore(slug!);
  useStoreTheme(store);

  if (isLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (!order) {
    return <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">הזמנה לא נמצאה</div>;
  }

  const currentIdx = steps.findIndex(s => s.key === order.status);
  const isCancelled = order.status === "cancelled";

  return (
    <div className="min-h-screen bg-background pb-6">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}/orders`} className="text-muted-foreground"><ArrowRight className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">מעקב הזמנה</h1>
        <div className="w-5" />
      </header>

      <div className="p-4 space-y-6">
        {isCancelled ? (
          <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-4 text-center">
            <p className="text-destructive font-bold">ההזמנה בוטלה</p>
          </div>
        ) : (
          <div className="bg-surface rounded-xl p-6">
            <div className="flex flex-col">
              {steps.map((step, i) => {
                const isActive = i <= currentIdx;
                const Icon = step.icon;
                return (
                  <div key={step.key} className="relative flex items-center gap-4">
                    {/* Connector line */}
                    {i < steps.length - 1 && (
                      <div className={`absolute right-5 top-10 w-0.5 h-6 ${i < currentIdx ? "bg-primary" : "bg-border"}`} />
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
          <h3 className="font-bold text-sm mb-2">פרטי הזמנה</h3>
          <div className="space-y-1 text-sm text-muted-foreground">
            <p>כתובת: {order.delivery_address}</p>
            <p>טלפון: {order.contact_phone}</p>
            {order.notes && <p>הערות: {order.notes}</p>}
            <p>תאריך: {new Date(order.created_at).toLocaleDateString("he-IL")}</p>
          </div>
        </div>

        <div className="bg-surface rounded-xl p-4">
          <h3 className="font-bold text-sm mb-2">סה"כ: ₪{order.total}</h3>
          {items && items.length > 0 && (
            <div className="space-y-1">
              {items.map(item => (
                <div key={item.id} className="flex justify-between text-sm text-muted-foreground">
                  <span>{item.tier_label} x{item.quantity}</span>
                  <span>₪{(item.quantity * item.unit_price).toFixed(0)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderTracking;