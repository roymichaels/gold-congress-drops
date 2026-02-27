import { useParams, Link, Navigate } from "react-router-dom";
import { Package, ShoppingBag, FileText, Settings, Layers } from "lucide-react";
import { useStore, useProducts } from "@/hooks/useStoreData";
import { adminGetStoreOrders } from "@/lib/adminApi";
import { useQuery } from "@tanstack/react-query";
import { useUserRole } from "@/hooks/useUserRole";
import { useAuth } from "@/contexts/AuthContext";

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

  const todayOrders = orders?.filter(o => {
    const today = new Date().toDateString();
    return new Date(o.created_at).toDateString() === today;
  }) ?? [];
  const pendingOrders = orders?.filter(o => o.status === "received" || o.status === "preparing") ?? [];
  const todayRevenue = todayOrders.reduce((sum, o) => sum + Number(o.total), 0);

  const links = [
    { to: `/store/${slug}/admin/products`, icon: Package, label: "מוצרים", desc: "ניהול מוצרים ומחירים" },
    { to: `/store/${slug}/admin/categories`, icon: Layers, label: "קטגוריות", desc: "ניהול קטגוריות" },
    { to: `/store/${slug}/admin/orders`, icon: ShoppingBag, label: "הזמנות", desc: "ניהול הזמנות ומשלוחים" },
    { to: `/store/${slug}/admin/content`, icon: FileText, label: "תוכן", desc: "פוסטים, סטוריז ומבצעים" },
    { to: `/store/${slug}/admin/settings`, icon: Settings, label: "הגדרות", desc: "הגדרות חנות ועיצוב" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}`} className="text-muted-foreground hover:text-foreground text-sm">← חזרה לחנות</Link>
        <h1 className="flex-1 text-center font-bold">ניהול {store?.name ?? "חנות"}</h1>
        <div className="w-16" />
      </header>

      <div className="grid grid-cols-2 gap-3 p-4">
        <div className="bg-surface rounded-xl p-4"><p className="text-2xl font-bold">{todayOrders.length}</p><p className="text-xs text-muted-foreground">הזמנות היום</p></div>
        <div className="bg-surface rounded-xl p-4"><p className="text-2xl font-bold">₪{todayRevenue}</p><p className="text-xs text-muted-foreground">הכנסות היום</p></div>
        <div className="bg-surface rounded-xl p-4"><p className="text-2xl font-bold">{pendingOrders.length}</p><p className="text-xs text-muted-foreground">ממתינות</p></div>
        <div className="bg-surface rounded-xl p-4"><p className="text-2xl font-bold">{products?.length ?? 0}</p><p className="text-xs text-muted-foreground">מוצרים</p></div>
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
