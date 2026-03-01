import { useParams, Link, Navigate } from "react-router-dom";
import { Package, ShoppingBag, FileText, Settings, Layers } from "lucide-react";
import { useStore, useProducts } from "@/hooks/useStoreData";
import { adminGetStoreOrders } from "@/lib/adminApi";
import { useQuery } from "@tanstack/react-query";
import { useUserRole } from "@/hooks/useUserRole";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";

const AdminDashboard = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: store, isLoading: storeLoading } = useStore(slug!);
  const { data: products } = useProducts(store?.id ?? "");
  const { data: orders } = useQuery({
    queryKey: ["admin-orders", store?.id],
    queryFn: () => adminGetStoreOrders(store!.id),
    enabled: !!store?.id,
  });
  const { user, loading: authLoading } = useAuth();
  const { isStoreAdmin, isPlatformAdmin } = useUserRole(store?.id);
  const { t } = useLanguage();

  if (authLoading || storeLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!isStoreAdmin && !isPlatformAdmin) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <p>{t("admin.noPermission")}</p>
        <Link to={`/store/${slug}`} className="text-primary hover:underline">{t("cart.backToStore")}</Link>
      </div>
    );
  }

  const todayOrders = orders?.filter(o => {
    const today = new Date().toDateString();
    return new Date(o.created_at).toDateString() === today;
  }) ?? [];
  const pendingOrders = orders?.filter(o => o.status === "received" || o.status === "preparing") ?? [];
  const todayRevenue = todayOrders.reduce((sum, o) => sum + Number(o.total), 0);

  const links = [
    { to: `/store/${slug}/admin/products`, icon: Package, label: t("admin.products"), desc: t("admin.productsDesc") },
    { to: `/store/${slug}/admin/categories`, icon: Layers, label: t("store.categories"), desc: t("admin.categoriesDesc") },
    { to: `/store/${slug}/admin/orders`, icon: ShoppingBag, label: t("store.orders"), desc: t("admin.ordersDesc") },
    { to: `/store/${slug}/admin/content`, icon: FileText, label: t("admin.content"), desc: t("admin.contentDesc") },
    { to: `/store/${slug}/admin/settings`, icon: Settings, label: t("admin.settings"), desc: t("admin.settingsDesc") },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}`} className="text-muted-foreground hover:text-foreground text-sm">{t("admin.backToStore")}</Link>
        <h1 className="flex-1 text-center font-bold">{t("admin.manage")} {store?.name ?? ""}</h1>
        <div className="w-16" />
      </header>

      <div className="grid grid-cols-2 gap-3 p-4">
        <div className="bg-surface rounded-xl p-4"><p className="text-2xl font-bold">{todayOrders.length}</p><p className="text-xs text-muted-foreground">{t("admin.todayOrders")}</p></div>
        <div className="bg-surface rounded-xl p-4"><p className="text-2xl font-bold">₪{todayRevenue}</p><p className="text-xs text-muted-foreground">{t("admin.todayRevenue")}</p></div>
        <div className="bg-surface rounded-xl p-4"><p className="text-2xl font-bold">{pendingOrders.length}</p><p className="text-xs text-muted-foreground">{t("admin.pending")}</p></div>
        <div className="bg-surface rounded-xl p-4"><p className="text-2xl font-bold">{products?.length ?? 0}</p><p className="text-xs text-muted-foreground">{t("store.products")}</p></div>
      </div>

      <div className="p-4 space-y-3">
        {links.map(link => (
          <Link key={link.to} to={link.to} className="flex items-center gap-4 bg-surface rounded-xl p-4 hover:bg-surface-hover transition-colors">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary"><link.icon className="w-5 h-5" /></div>
            <div><p className="font-bold text-sm">{link.label}</p><p className="text-xs text-muted-foreground">{link.desc}</p></div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
