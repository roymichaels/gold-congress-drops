import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowLeft, Plus, Edit2, Trash2, Image as ImageIcon, X, ChevronDown } from "lucide-react";
import { useStore, useCategories, useProducts, usePriceTiers } from "@/hooks/useStoreData";
import { adminCreateProduct, adminUpdateProduct, adminDeleteProduct, adminSetPriceTiers, uploadImage } from "@/lib/adminApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useUserRole } from "@/hooks/useUserRole";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Navigate } from "react-router-dom";
import type { Product } from "@/lib/api";

interface PriceTierForm {
  min_quantity: string;
  max_quantity: string;
  price_per_unit: string;
  label: string;
}

const AdminProducts = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: store, isLoading: storeLoading } = useStore(slug!);
  const { data: products, isLoading } = useProducts(store?.id ?? "");
  const { data: categories } = useCategories(store?.id ?? "");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, loading: authLoading } = useAuth();
  const { isStoreAdmin, isPlatformAdmin } = useUserRole(store?.id);
  const { t, isRTL } = useLanguage();

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const strainOptions = [
    { value: "indica", label: t("strain.indica") },
    { value: "sativa", label: t("strain.sativa") },
    { value: "hybrid", label: t("strain.hybrid") },
  ];

  const defaultTiers: PriceTierForm[] = [
    { min_quantity: "1", max_quantity: "4", price_per_unit: "", label: "1-4g" },
    { min_quantity: "5", max_quantity: "9", price_per_unit: "", label: "5-9g" },
    { min_quantity: "10", max_quantity: "24", price_per_unit: "", label: "10-24g" },
    { min_quantity: "25", max_quantity: "", price_per_unit: "", label: "25+g" },
  ];

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [description, setDescription] = useState("");
  const [strainType, setStrainType] = useState<"indica" | "sativa" | "hybrid" | "">("");
  const [categoryId, setCategoryId] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [tiers, setTiers] = useState<PriceTierForm[]>([...defaultTiers]);
  const [saving, setSaving] = useState(false);

  const { data: editTiers } = usePriceTiers(editingProductId ?? "");

  useEffect(() => {
    if (editTiers && editTiers.length > 0 && editingProductId) {
      setTiers(editTiers.map(t => ({
        min_quantity: String(t.min_quantity),
        max_quantity: t.max_quantity ? String(t.max_quantity) : "",
        price_per_unit: String(t.price_per_unit),
        label: t.label ?? "",
      })));
    }
  }, [editTiers, editingProductId]);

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

  const resetForm = () => {
    setName(""); setNameEn(""); setDescription(""); setStrainType(""); setCategoryId("");
    setImageFiles([]); setExistingImages([]);
    setTiers([...defaultTiers]);
    setEditingProduct(null);
    setEditingProductId(null);
    setShowForm(false);
  };

  const openEdit = (product: Product) => {
    setEditingProduct(product);
    setEditingProductId(product.id);
    setName(product.name);
    setNameEn(product.name_en ?? "");
    setDescription(product.description ?? "");
    setStrainType((product.strain_type as any) ?? "");
    setCategoryId(product.category_id ?? "");
    setExistingImages(product.images ?? []);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    setSaving(true);
    try {
      let allImages = [...existingImages];
      for (const file of imageFiles) {
        const path = `${store.id}/${Date.now()}-${file.name}`;
        const url = await uploadImage("product-images", file, path);
        allImages.push(url);
      }

      if (editingProduct) {
        await adminUpdateProduct(editingProduct.id, {
          name, name_en: nameEn || undefined, description: description || undefined,
          strain_type: strainType || undefined, category_id: categoryId || undefined,
          images: allImages,
        });
        const validTiers = tiers.filter(t => t.price_per_unit);
        await adminSetPriceTiers(editingProduct.id, validTiers.map(t => ({
          min_quantity: Number(t.min_quantity),
          max_quantity: t.max_quantity ? Number(t.max_quantity) : null,
          price_per_unit: Number(t.price_per_unit),
          label: t.label,
        })));
        toast({ title: t("adminProducts.updated") });
      } else {
        const product = await adminCreateProduct({
          store_id: store.id, name, name_en: nameEn || undefined,
          description: description || undefined,
          strain_type: strainType || undefined,
          category_id: categoryId || undefined,
          images: allImages,
        });
        const validTiers = tiers.filter(t => t.price_per_unit);
        if (validTiers.length > 0) {
          await adminSetPriceTiers(product.id, validTiers.map(t => ({
            min_quantity: Number(t.min_quantity),
            max_quantity: t.max_quantity ? Number(t.max_quantity) : null,
            price_per_unit: Number(t.price_per_unit),
            label: t.label,
          })));
        }
        toast({ title: t("adminProducts.created") });
      }
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["price_tiers"] });
      resetForm();
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminDeleteProduct(id);
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast({ title: t("adminProducts.deleted") });
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-background pb-6">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}/admin`} className="text-muted-foreground"><BackArrow className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">{t("adminProducts.title")}</h1>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="text-primary"><Plus className="w-5 h-5" /></button>
      </header>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-background overflow-y-auto">
          <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
            <button onClick={resetForm} className="text-muted-foreground"><X className="w-5 h-5" /></button>
            <h1 className="flex-1 text-center font-bold">{editingProduct ? t("adminProducts.editProduct") : t("adminProducts.newProduct")}</h1>
            <button onClick={handleSubmit} disabled={saving || !name} className="text-primary font-bold text-sm">
              {saving ? t("adminProducts.saving") : t("adminProducts.save")}
            </button>
          </header>

          <form onSubmit={handleSubmit} className="p-4 space-y-4 pb-20">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("adminProducts.images")}</label>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {existingImages.map((url, i) => (
                  <div key={i} className="relative w-24 h-24 shrink-0 rounded-xl overflow-hidden bg-surface">
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button type="button" onClick={() => setExistingImages(imgs => imgs.filter((_, idx) => idx !== i))} className="absolute top-1 left-1 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center">
                      <X className="w-3 h-3 text-white" />
                    </button>
                  </div>
                ))}
                {imageFiles.map((file, i) => (
                  <div key={`new-${i}`} className="relative w-24 h-24 shrink-0 rounded-xl overflow-hidden bg-surface">
                    <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover" />
                    <button type="button" onClick={() => setImageFiles(files => files.filter((_, idx) => idx !== i))} className="absolute top-1 left-1 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center">
                      <X className="w-3 h-3 text-white" />
                    </button>
                  </div>
                ))}
                <label className="w-24 h-24 shrink-0 rounded-xl bg-surface border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 transition-colors">
                  <ImageIcon className="w-6 h-6 text-muted-foreground mb-1" />
                  <span className="text-[10px] text-muted-foreground">{t("adminProducts.addImage")}</span>
                  <input type="file" accept="image/*" multiple className="hidden" onChange={e => {
                    if (e.target.files) setImageFiles(prev => [...prev, ...Array.from(e.target.files!)]);
                  }} />
                </label>
              </div>
            </div>

            <Input placeholder={t("adminProducts.nameHe")} value={name} onChange={e => setName(e.target.value)} className="h-12 bg-surface border-border/50 rounded-xl" required />
            <Input placeholder={t("adminProducts.nameEn")} value={nameEn} onChange={e => setNameEn(e.target.value)} className="h-12 bg-surface border-border/50 rounded-xl" dir="ltr" />
            <Textarea placeholder={t("adminProducts.description")} value={description} onChange={e => setDescription(e.target.value)} className="bg-surface border-border/50 rounded-xl min-h-[80px]" />

            <div className="space-y-2">
              <label className="text-sm font-medium">{t("adminProducts.strainType")}</label>
              <div className="flex gap-2">
                {strainOptions.map(opt => (
                  <button key={opt.value} type="button" onClick={() => setStrainType(opt.value as any)}
                    className={`flex-1 h-10 rounded-xl text-sm font-medium transition-colors ${strainType === opt.value ? "bg-primary text-primary-foreground" : "bg-surface text-muted-foreground hover:bg-surface-hover"}`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {categories && categories.length > 0 && (() => {
              const parentIds = new Set(categories.filter(c => (c as any).parent_id).map(c => (c as any).parent_id as string));
              const leafCategories = categories.filter(c => !parentIds.has(c.id));
              const parents = categories.filter(c => parentIds.has(c.id));
              return (
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t("adminProducts.category")}</label>
                  <select value={categoryId} onChange={e => setCategoryId(e.target.value)}
                    className="w-full h-12 bg-surface border border-border/50 rounded-xl px-3 text-foreground">
                    <option value="">{t("adminProducts.noCategory")}</option>
                    {parents.map(parent => {
                      const children = leafCategories.filter(c => (c as any).parent_id === parent.id);
                      if (children.length === 0) return null;
                      return (
                        <optgroup key={parent.id} label={parent.name}>
                          {children.map(cat => (
                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                          ))}
                        </optgroup>
                      );
                    })}
                    {leafCategories.filter(c => !(c as any).parent_id).map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
              );
            })()}

            <div className="space-y-2">
              <label className="text-sm font-medium">{t("adminProducts.priceTiers")}</label>
              {tiers.map((tier, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <Input placeholder={t("wizard.tierLabel")} value={tier.label} onChange={e => {
                    const newTiers = [...tiers]; newTiers[i].label = e.target.value; setTiers(newTiers);
                  }} className="flex-1 h-10 bg-surface border-border/50 rounded-xl text-sm" />
                  <Input placeholder="₪" value={tier.price_per_unit} onChange={e => {
                    const newTiers = [...tiers]; newTiers[i].price_per_unit = e.target.value; setTiers(newTiers);
                  }} className="w-20 h-10 bg-surface border-border/50 rounded-xl text-sm" dir="ltr" type="number" />
                  {tiers.length > 1 && (
                    <button type="button" onClick={() => setTiers(t => t.filter((_, idx) => idx !== i))} className="text-muted-foreground hover:text-destructive">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              <button type="button" onClick={() => setTiers(t => [...t, { min_quantity: "", max_quantity: "", price_per_unit: "", label: "" }])}
                className="text-primary text-sm hover:underline">{t("adminProducts.addTier")}</button>
            </div>

            {editingProduct && (
              <button
                type="button"
                onClick={async () => {
                  if (!confirm(t("adminProducts.deleteConfirm"))) return;
                  await handleDelete(editingProduct.id);
                  resetForm();
                }}
                className="w-full h-12 rounded-xl bg-destructive/10 text-destructive font-bold text-sm hover:bg-destructive/20 transition-colors"
              >
                {t("adminProducts.deleteProduct")}
              </button>
            )}
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="p-4 space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-surface rounded-xl animate-pulse" />)}</div>
      ) : products && products.length > 0 ? (
        <div className="p-4 space-y-2">
          {products.map(product => (
            <div key={product.id} className="bg-surface rounded-xl p-3 flex gap-3 items-center">
              <div className="w-14 h-14 rounded-lg bg-background overflow-hidden shrink-0">
                {product.images?.[0] ? (
                  /\.(mp4|webm|mov|avi|mkv)(\?|$)/i.test(product.images[0]) ? (
                    <video src={product.images[0]} className="w-full h-full object-cover" muted playsInline preload="metadata" />
                  ) : (
                    <img src={product.images[0]} alt="" className="w-full h-full object-cover" />
                  )
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground font-bold">{product.name[0]}</div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm truncate">{product.name}</p>
                <p className="text-xs text-muted-foreground" dir="ltr">{product.name_en}</p>
                {product.strain_type && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    product.strain_type === "indica" ? "bg-purple-500/20 text-purple-300" :
                    product.strain_type === "sativa" ? "bg-green-500/20 text-green-300" :
                    "bg-yellow-500/20 text-yellow-300"
                  }`}>{product.strain_type === "indica" ? t("strain.indica") : product.strain_type === "sativa" ? t("strain.sativa") : t("strain.hybrid")}</span>
                )}
              </div>
              <div className="flex gap-1">
                <button onClick={() => openEdit(product)} className="w-8 h-8 rounded-lg bg-background flex items-center justify-center text-muted-foreground hover:text-primary">
                  <Edit2 className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(product.id)} className="w-8 h-8 rounded-lg bg-background flex items-center justify-center text-muted-foreground hover:text-destructive">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <p>{t("adminProducts.noProducts")}</p>
          <button onClick={() => setShowForm(true)} className="text-primary text-sm mt-2 hover:underline">{t("adminProducts.addFirst")}</button>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
