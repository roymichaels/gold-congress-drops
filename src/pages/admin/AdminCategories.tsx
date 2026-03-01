import { useState, useMemo, useRef } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { ArrowRight, ArrowLeft, Plus, Edit2, Trash2, X, GripVertical, ChevronDown, ChevronUp, Image as ImageIcon } from "lucide-react";
import { useStore, useCategories } from "@/hooks/useStoreData";
import { adminCreateCategory, adminUpdateCategory, adminDeleteCategory, uploadImage } from "@/lib/adminApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useUserRole } from "@/hooks/useUserRole";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Category } from "@/lib/api";

const AdminCategories = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: store, isLoading: storeLoading } = useStore(slug!);
  const { data: categories, isLoading } = useCategories(store?.id ?? "");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, loading: authLoading } = useAuth();
  const { isStoreAdmin, isPlatformAdmin } = useUserRole(store?.id);
  const { t, isRTL } = useLanguage();

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [parentId, setParentId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [expandedParents, setExpandedParents] = useState<Set<string>>(new Set());
  const imageInputRef = useRef<HTMLInputElement>(null);

  const { parentCategories, childrenMap, standaloneCategories } = useMemo(() => {
    if (!categories) return { parentCategories: [], childrenMap: new Map<string, Category[]>(), standaloneCategories: [] };
    const parents: Category[] = [];
    const children = new Map<string, Category[]>();
    const standalone: Category[] = [];
    const parentIds = new Set(categories.filter(c => !c.parent_id && categories.some(ch => (ch as any).parent_id === c.id)).map(c => c.id));

    for (const cat of categories) {
      const pid = (cat as any).parent_id as string | null;
      if (pid) {
        if (!children.has(pid)) children.set(pid, []);
        children.get(pid)!.push(cat);
      } else if (parentIds.has(cat.id)) {
        parents.push(cat);
      } else {
        standalone.push(cat);
      }
    }

    return { parentCategories: parents, childrenMap: children, standaloneCategories: standalone };
  }, [categories]);

  if (authLoading || storeLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!isStoreAdmin && !isPlatformAdmin) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <p>{t("common.noPermission")}</p>
        <Link to={`/store/${slug}`} className="text-primary hover:underline">{t("common.backToStore")}</Link>
      </div>
    );
  }

  const resetForm = () => { setName(""); setNameEn(""); setEditingId(null); setParentId(null); setImageFile(null); setExistingImageUrl(null); setShowForm(false); };

  const openEdit = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setNameEn(cat.name_en ?? "");
    setParentId((cat as any).parent_id ?? null);
    setExistingImageUrl(cat.image_url ?? null);
    setImageFile(null);
    setShowForm(true);
  };

  const openAddSub = (parentCatId: string) => {
    resetForm();
    setParentId(parentCatId);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store || !name) return;
    setSaving(true);
    try {
      let imageUrl = existingImageUrl;
      if (imageFile) {
        const path = `categories/${store.id}/${Date.now()}-${imageFile.name}`;
        imageUrl = await uploadImage("store-assets", imageFile, path);
      }

      if (editingId) {
        await adminUpdateCategory(editingId, { name, name_en: nameEn || undefined, parent_id: parentId, image_url: imageUrl });
        toast({ title: t("adminCategories.updated") });
      } else {
        const nextSort = (categories?.length ?? 0) + 1;
        await adminCreateCategory({
          store_id: store.id,
          name,
          name_en: nameEn || undefined,
          sort_order: nextSort,
          parent_id: parentId ?? undefined,
          image_url: imageUrl ?? undefined,
          group_key: parentId ? (categories?.find(c => c.id === parentId)?.group_key ?? undefined) : undefined,
        });
        toast({ title: t("adminCategories.created") });
      }
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      resetForm();
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("adminCategories.deleteConfirm"))) return;
    try {
      await adminDeleteCategory(id);
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast({ title: t("adminCategories.deleted") });
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedParents(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderCategoryRow = (cat: Category, isChild = false) => (
    <div key={cat.id} className={`bg-surface rounded-xl p-3 flex items-center gap-3 ${isChild ? "mr-6 border-r-2 border-primary/30" : ""}`}>
      <GripVertical className="w-4 h-4 text-muted-foreground shrink-0" />
      <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center text-xs font-bold shrink-0">
        {cat.image_url ? <img src={cat.image_url} alt="" className="w-full h-full rounded-full object-cover" /> : cat.name.slice(0, 2)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-sm">{cat.name}</p>
        {cat.name_en && <p className="text-xs text-muted-foreground" dir="ltr">{cat.name_en}</p>}
        {!isChild && childrenMap.has(cat.id) && (
          <p className="text-[10px] text-primary/70">{t("adminCategories.mainLabel")} · {childrenMap.get(cat.id)!.length} {t("adminCategories.subCategories")}</p>
        )}
      </div>
      <div className="flex gap-1">
        {!isChild && childrenMap.has(cat.id) && (
          <button onClick={() => toggleExpand(cat.id)} className="w-8 h-8 rounded-lg bg-background flex items-center justify-center text-muted-foreground hover:text-primary">
            {expandedParents.has(cat.id) ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        )}
        {!isChild && (
          <button onClick={() => openAddSub(cat.id)} className="w-8 h-8 rounded-lg bg-background flex items-center justify-center text-muted-foreground hover:text-primary">
            <Plus className="w-4 h-4" />
          </button>
        )}
        <button onClick={() => openEdit(cat)} className="w-8 h-8 rounded-lg bg-background flex items-center justify-center text-muted-foreground hover:text-primary">
          <Edit2 className="w-4 h-4" />
        </button>
        <button onClick={() => handleDelete(cat.id)} className="w-8 h-8 rounded-lg bg-background flex items-center justify-center text-muted-foreground hover:text-destructive">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  const allParentOptions = parentCategories;

  return (
    <div className="min-h-screen bg-background pb-6">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}/admin`} className="text-muted-foreground"><BackArrow className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">{t("adminCategories.title")}</h1>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="text-primary"><Plus className="w-5 h-5" /></button>
      </header>

      {showForm && (
        <div className="p-4 bg-surface border-b border-border/50">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {editingId ? t("adminCategories.editCategory") : parentId ? t("adminCategories.newSubCategory") : t("adminCategories.newMainCategory")}
              </h3>
              <button type="button" onClick={resetForm} className="text-muted-foreground"><X className="w-4 h-4" /></button>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">{t("adminCategories.categoryType")}</label>
              <select
                value={parentId ?? ""}
                onChange={e => setParentId(e.target.value || null)}
                className="w-full h-10 bg-background border border-border/50 rounded-xl px-3 text-foreground text-sm"
              >
                <option value="">{t("adminCategories.mainCategory")}</option>
                {[...allParentOptions, ...standaloneCategories].map(p => (
                  <option key={p.id} value={p.id}>{t("adminCategories.subOf")} {p.name}</option>
                ))}
              </select>
            </div>

            <Input placeholder={t("adminCategories.nameHe")} value={name} onChange={e => setName(e.target.value)} className="h-10 bg-background border-border/50 rounded-xl" required />
            <Input placeholder={t("adminCategories.nameEn")} value={nameEn} onChange={e => setNameEn(e.target.value)} className="h-10 bg-background border-border/50 rounded-xl" dir="ltr" />

            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">{t("adminCategories.image")}</label>
              <label className="flex items-center gap-3 bg-background rounded-xl p-2.5 cursor-pointer hover:bg-background/80 transition-colors border border-border/50">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-surface shrink-0 flex items-center justify-center">
                  {imageFile ? (
                    <img src={URL.createObjectURL(imageFile)} alt="" className="w-full h-full object-cover" />
                  ) : existingImageUrl ? (
                    <img src={existingImageUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>
                <span className="text-xs text-primary">{imageFile || existingImageUrl ? t("adminCategories.changeImage") : t("adminCategories.addImage")}</span>
                <input ref={imageInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={e => { if (e.target.files?.[0]) setImageFile(e.target.files[0]); }} />
              </label>
            </div>

            <Button type="submit" className="w-full h-10 rounded-xl" disabled={saving || !name}>
              {saving ? t("common.saving") : editingId ? t("adminCategories.update") : t("adminCategories.create")}
            </Button>
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="p-4 space-y-2">{[1,2,3].map(i => <div key={i} className="h-14 bg-surface rounded-xl animate-pulse" />)}</div>
      ) : categories && categories.length > 0 ? (
        <div className="p-4 space-y-2">
          {parentCategories.map(parent => (
            <div key={parent.id} className="space-y-1">
              {renderCategoryRow(parent, false)}
              {expandedParents.has(parent.id) && childrenMap.get(parent.id)?.map(child =>
                renderCategoryRow(child, true)
              )}
            </div>
          ))}

          {standaloneCategories.length > 0 && parentCategories.length > 0 && (
            <div className="border-t border-border/30 pt-3 mt-3">
              <p className="text-xs text-muted-foreground mb-2 px-1">{t("adminCategories.standalone")}</p>
            </div>
          )}
          {standaloneCategories.map(cat => renderCategoryRow(cat, false))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <p>{t("adminCategories.none")}</p>
          <button onClick={() => setShowForm(true)} className="text-primary text-sm mt-2 hover:underline">{t("adminCategories.addFirst")}</button>
        </div>
      )}
    </div>
  );
};

export default AdminCategories;
