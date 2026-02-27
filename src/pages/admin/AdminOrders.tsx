import { useState } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { ArrowRight, Clock, Package, Truck, CheckCircle, XCircle, ChevronDown, ChevronUp } from "lucide-react";
import { useStore } from "@/hooks/useStoreData";
import { adminGetStoreOrders, adminUpdateOrderStatus } from "@/lib/adminApi";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useUserRole } from "@/hooks/useUserRole";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { Order } from "@/lib/api";

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  received: { label: "התקבלה", color: "bg-blue-500/20 text-blue-300", icon: Clock },
  preparing: { label: "בהכנה", color: "bg-yellow-500/20 text-yellow-300", icon: Package },
  en_route: { label: "בדרך", color: "bg-orange-500/20 text-orange-300", icon: Truck },
  delivered: { label: "נמסרה", color: "bg-green-500/20 text-green-300", icon: CheckCircle },
  cancelled: { label: "בוטלה", color: "bg-red-500/20 text-red-300", icon: XCircle },
};

const statusFlow: Order["status"][] = ["received", "preparing", "en_route", "delivered"];

const AdminOrders = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: store, isLoading: storeLoading } = useStore(slug!);
  const { data: orders, isLoading } = useQuery({
    queryKey: ["admin-orders", store?.id],
    queryFn: () => adminGetStoreOrders(store!.id),
    enabled: !!store?.id,
  });
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
  const { isStoreAdmin, isPlatformAdmin } = useUserRole(store?.id);
  const [filter, setFilter] = useState<string>("all");
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  // Fetch order items + product names for expanded order
  const { data: orderItems } = useQuery({
    queryKey: ["admin-order-items", expandedOrder],
    queryFn: async () => {
      if (!expandedOrder) return [];
      const { data: items, error } = await supabase
        .from("order_items")
        .select("*, products(name, name_en)")
        .eq("order_id", expandedOrder);
      if (error) throw error;
      return items ?? [];
    },
    enabled: !!expandedOrder,
  });

  // Auth guard
  if (authLoading || storeLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!isStoreAdmin && !isPlatformAdmin) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <p>אין לך הרשאה לצפות בדף זה</p>
        <Link to={`/store/${slug}`} className="text-primary hover:underline">חזרה לחנות</Link>
      </div>
    );
  }

  const filteredOrders = orders?.filter(o => filter === "all" || o.status === filter) ?? [];

  const advanceStatus = async (order: Order) => {
    const currentIdx = statusFlow.indexOf(order.status);
    if (currentIdx < 0 || currentIdx >= statusFlow.length - 1) return;
    const next = statusFlow[currentIdx + 1];
    try {
      await adminUpdateOrderStatus(order.id, next);
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      toast({ title: `הסטטוס עודכן ל${statusConfig[next].label}` });
    } catch (err: any) {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
    }
  };

  const cancelOrder = async (order: Order) => {
    if (!confirm("לבטל את ההזמנה?")) return;
    try {
      await adminUpdateOrderStatus(order.id, "cancelled");
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      toast({ title: "ההזמנה בוטלה" });
    } catch (err: any) {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-background pb-6">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}/admin`} className="text-muted-foreground"><ArrowRight className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">ניהול הזמנות</h1>
        <div className="w-5" />
      </header>

      {/* Filter tabs */}
      <div className="flex gap-2 p-4 overflow-x-auto scrollbar-hide">
        {[{ key: "all", label: "הכל" }, ...Object.entries(statusConfig).map(([key, v]) => ({ key, label: v.label }))].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${filter === f.key ? "bg-primary text-primary-foreground" : "bg-surface text-muted-foreground hover:bg-surface-hover"}`}>
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="p-4 space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 bg-surface rounded-xl animate-pulse" />)}</div>
      ) : filteredOrders.length > 0 ? (
        <div className="p-4 space-y-3">
          {filteredOrders.map(order => {
            const cfg = statusConfig[order.status];
            const Icon = cfg.icon;
            const canAdvance = statusFlow.indexOf(order.status) >= 0 && statusFlow.indexOf(order.status) < statusFlow.length - 1;
            const isExpanded = expandedOrder === order.id;
            return (
              <div key={order.id} className="bg-surface rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleString("he-IL")}</p>
                    <p className="font-bold">₪{order.total}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium flex items-center gap-1 ${cfg.color}`}>
                    <Icon className="w-3 h-3" />{cfg.label}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <p>📍 {order.delivery_address}</p>
                  <p>📞 {order.contact_phone}</p>
                  {order.notes && <p>📝 {order.notes}</p>}
                </div>

                {/* Expandable order items */}
                <button
                  onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
                  className="flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  {isExpanded ? "הסתר פריטים" : "הצג פריטים"}
                </button>

                {isExpanded && orderItems && (
                  <div className="bg-background/50 rounded-lg p-2 space-y-1">
                    {orderItems.map((item: any) => (
                      <div key={item.id} className="flex justify-between text-xs">
                        <span className="text-foreground">
                          {(item.products as any)?.name ?? "מוצר"} {item.tier_label ? `· ${item.tier_label}` : ""} ×{item.quantity}
                        </span>
                        <span className="text-muted-foreground">₪{(item.quantity * item.unit_price).toFixed(0)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {order.status !== "delivered" && order.status !== "cancelled" && (
                  <div className="flex gap-2">
                    {canAdvance && (
                      <button onClick={() => advanceStatus(order)}
                        className="flex-1 h-9 bg-primary text-primary-foreground rounded-lg text-sm font-bold hover:bg-primary/90 transition-colors">
                        {statusConfig[statusFlow[statusFlow.indexOf(order.status) + 1]]?.label} →
                      </button>
                    )}
                    <button onClick={() => cancelOrder(order)}
                      className="h-9 px-4 bg-destructive/10 text-destructive rounded-lg text-sm font-medium hover:bg-destructive/20 transition-colors">
                      ביטול
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <p>אין הזמנות {filter !== "all" ? `בסטטוס "${statusConfig[filter]?.label}"` : ""}</p>
        </div>
      )}
    </div>
  );
};

export default AdminOrders;
