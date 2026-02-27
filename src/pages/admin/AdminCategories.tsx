import { useState } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { ArrowRight, Plus, Edit2, Trash2, X, GripVertical } from "lucide-react";
import { useStore, useCategories } from "@/hooks/useStoreData";
import { adminCreateCategory, adminUpdateCategory, adminDeleteCategory } from "@/lib/adminApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useUserRole } from "@/hooks/useUserRole";
import { useAuth } from "@/contexts/AuthContext";

const AdminCategories = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: store, isLoading: storeLoading } = useStore(slug!);
  const { data: categories, isLoading } = useCategories(store?.id ?? "");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, loading: authLoading } = useAuth();
  const { isStoreAdmin, isPlatformAdmin } = useUserRole(store?.id);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [saving, setSaving] = useState(false);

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

  const resetForm = () => { setName(""); setNameEn(""); setEditingId(null); setShowForm(false); };

  const openEdit = (cat: any) => {
    setEditingId(cat.id); setName(cat.name); setNameEn(cat.name_en ?? ""); setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store || !name) return;
    setSaving(true);
    try {
      if (editingId) {
        await adminUpdateCategory(editingId, { name, name_en: nameEn || undefined });
        toast({ title: "הקטגוריה עודכנה" });
      } else {
        const nextSort = (categories?.length ?? 0) + 1;
        await adminCreateCategory({ store_id: store.id, name, name_en: nameEn || undefined, sort_order: nextSort });
        toast({ title: "הקטגוריה נוצרה" });
      }
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      resetForm();
    } catch (err: any) {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminDeleteCategory(id);
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast({ title: "הקטגוריה הוסרה" });
    } catch (err: any) {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-background pb-6">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}/admin`} className="text-muted-foreground"><ArrowRight className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">ניהול קטגוריות</h1>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="text-primary"><Plus className="w-5 h-5" /></button>
      </header>

      {showForm && (
        <div className="p-4 bg-surface border-b border-border/50">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">{editingId ? "עריכת קטגוריה" : "קטגוריה חדשה"}</h3>
              <button type="button" onClick={resetForm} className="text-muted-foreground"><X className="w-4 h-4" /></button>
            </div>
            <Input placeholder="שם הקטגוריה (עברית)" value={name} onChange={e => setName(e.target.value)} className="h-10 bg-background border-border/50 rounded-xl" required />
            <Input placeholder="שם באנגלית" value={nameEn} onChange={e => setNameEn(e.target.value)} className="h-10 bg-background border-border/50 rounded-xl" dir="ltr" />
            <Button type="submit" className="w-full h-10 rounded-xl" disabled={saving || !name}>
              {saving ? "שומר..." : editingId ? "עדכן" : "צור"}
            </Button>
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="p-4 space-y-2">{[1,2,3].map(i => <div key={i} className="h-14 bg-surface rounded-xl animate-pulse" />)}</div>
      ) : categories && categories.length > 0 ? (
        <div className="p-4 space-y-2">
          {categories.map((cat, i) => (
            <div key={cat.id} className="bg-surface rounded-xl p-3 flex items-center gap-3">
              <GripVertical className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center text-xs font-bold shrink-0">
                {cat.image_url ? <img src={cat.image_url} alt="" className="w-full h-full rounded-full object-cover" /> : cat.name.slice(0, 2)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm">{cat.name}</p>
                {cat.name_en && <p className="text-xs text-muted-foreground" dir="ltr">{cat.name_en}</p>}
              </div>
              <div className="flex gap-1">
                <button onClick={() => openEdit(cat)} className="w-8 h-8 rounded-lg bg-background flex items-center justify-center text-muted-foreground hover:text-primary">
                  <Edit2 className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(cat.id)} className="w-8 h-8 rounded-lg bg-background flex items-center justify-center text-muted-foreground hover:text-destructive">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <p>אין קטגוריות</p>
          <button onClick={() => setShowForm(true)} className="text-primary text-sm mt-2 hover:underline">הוסף קטגוריה ראשונה</button>
        </div>
      )}
    </div>
  );
};

export default AdminCategories;