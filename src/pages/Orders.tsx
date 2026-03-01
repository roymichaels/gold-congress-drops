import { Link, useParams } from "react-router-dom";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { useStore } from "@/hooks/useStoreData";
import { useAuth } from "@/contexts/AuthContext";
import { useStoreTheme } from "@/hooks/useStoreTheme";
import { useLanguage } from "@/contexts/LanguageContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Order } from "@/lib/api";

const Orders = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { data: store } = useStore(slug!);
  const { t, lang, isRTL } = useLanguage();
  useStoreTheme(store);

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const statusLabels: Record<string, string> = {
    received: t("status.received"), preparing: t("status.preparing"),
    en_route: t("status.en_route"), delivered: t("status.delivered"), cancelled: t("status.cancelled"),
  };

  const statusColors: Record<string, string> = {
    received: "bg-blue-500/20 text-blue-300", preparing: "bg-yellow-500/20 text-yellow-300",
    en_route: "bg-orange-500/20 text-orange-300", delivered: "bg-green-500/20 text-green-300",
    cancelled: "bg-red-500/20 text-red-300",
  };

  const { data: orders, isLoading } = useQuery({
    queryKey: ["my-orders", store?.id, user?.id],
    queryFn: async () => {
      if (!store?.id || !user?.id) return [];
      const { data, error } = await supabase.from("orders").select("*").eq("store_id", store.id).eq("customer_id", user.id).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Order[];
    },
    enabled: !!store?.id && !!user?.id,
  });

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3">
        <p className="text-muted-foreground">{t("orders.loginRequired")}</p>
        <Link to="/login" className="text-primary hover:underline">{t("nav.login")}</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}`} className="text-muted-foreground"><BackArrow className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">{t("orders.title")}</h1>
        <div className="w-5" />
      </header>

      {isLoading ? (
        <div className="p-4 space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-surface rounded-xl animate-pulse" />)}</div>
      ) : orders && orders.length > 0 ? (
        <div className="p-4 space-y-3">
          {orders.map(order => (
            <Link key={order.id} to={`/store/${slug}/track/${order.id}`} className="block bg-surface rounded-xl p-4 hover:bg-surface-hover transition-colors">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleDateString(lang === "he" ? "he-IL" : "en-US")}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[order.status]}`}>{statusLabels[order.status]}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-bold">₪{order.total}</span>
                <span className="text-xs text-muted-foreground">{order.delivery_address}</span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <p>{t("orders.none")}</p>
        </div>
      )}
    </div>
  );
};

export default Orders;
