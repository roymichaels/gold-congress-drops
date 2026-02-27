import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, Image as ImageIcon, LayoutGrid, Square, Trash2, Plus, Camera, Video } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { adminCreateProduct, adminUpdateProduct, adminDeleteProduct, adminSetPriceTiers, uploadImage } from "@/lib/adminApi";
import type { Product, Category, PriceTier } from "@/lib/api";

type Step = "gallery" | "details" | "pricing";

const strainOptions = [
  { value: "indica", label: "אינדיקה", color: "bg-purple-500/20 text-purple-300 border-purple-500/40" },
  { value: "sativa", label: "סאטיבה", color: "bg-green-500/20 text-green-300 border-green-500/40" },
  { value: "hybrid", label: "היברידי", color: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40" },
];

interface PriceTierForm {
  min_quantity: string;
  max_quantity: string;
  price_per_unit: string;
  label: string;
}

const defaultTiers: PriceTierForm[] = [
  { min_quantity: "1", max_quantity: "4", price_per_unit: "", label: "1-4 גרם" },
  { min_quantity: "5", max_quantity: "9", price_per_unit: "", label: "5-9 גרם" },
  { min_quantity: "10", max_quantity: "24", price_per_unit: "", label: "10-24 גרם" },
  { min_quantity: "25", max_quantity: "", price_per_unit: "", label: "25+ גרם" },
];

interface Props {
  storeId: string;
  categories: Category[];
  onClose: () => void;
  editProduct?: Product | null;
  editTiers?: PriceTier[];
}

const ProductWizard = ({ storeId, categories, onClose, editProduct, editTiers }: Props) => {
  const [step, setStep] = useState<Step>(editProduct ? "details" : "gallery");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Image state
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>(editProduct?.images ?? []);
  const [activePreview, setActivePreview] = useState(0);

  // Details state
  const [name, setName] = useState(editProduct?.name ?? "");
  const [nameEn, setNameEn] = useState(editProduct?.name_en ?? "");
  const [description, setDescription] = useState(editProduct?.description ?? "");
  const [strainType, setStrainType] = useState<"indica" | "sativa" | "hybrid" | "">(
    (editProduct?.strain_type as any) ?? ""
  );
  const [categoryId, setCategoryId] = useState(editProduct?.category_id ?? "");

  // Pricing state
  const [tiers, setTiers] = useState<PriceTierForm[]>(
    editTiers && editTiers.length > 0
      ? editTiers.map(t => ({
          min_quantity: String(t.min_quantity),
          max_quantity: t.max_quantity ? String(t.max_quantity) : "",
          price_per_unit: String(t.price_per_unit),
          label: t.label ?? "",
        }))
      : [...defaultTiers]
  );

  const [saving, setSaving] = useState(false);

  const isVideo = (url: string) => /\.(mp4|webm|mov|avi|mkv)(\?|$)/i.test(url);
  const isFileVideo = (file: File) => file.type.startsWith("video/");

  const allMedia = [
    ...existingImages.map(url => ({ type: "existing" as const, url, video: isVideo(url) })),
    ...imageFiles.map(file => ({ type: "file" as const, file, url: URL.createObjectURL(file), video: isFileVideo(file) })),
  ];

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setImageFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeImage = (index: number) => {
    if (index < existingImages.length) {
      setExistingImages(imgs => imgs.filter((_, i) => i !== index));
    } else {
      const fileIdx = index - existingImages.length;
      setImageFiles(files => files.filter((_, i) => i !== fileIdx));
    }
    if (activePreview >= allMedia.length - 1) setActivePreview(Math.max(0, allMedia.length - 2));
  };

  const canProceedFromGallery = allMedia.length > 0 || editProduct;
  const canProceedFromDetails = name.trim().length > 0;

  const handleSave = async () => {
    setSaving(true);
    try {
      let finalImages = [...existingImages];
      for (const file of imageFiles) {
        const path = `${storeId}/${Date.now()}-${file.name}`;
        const url = await uploadImage("product-images", file, path);
        finalImages.push(url);
      }

      if (editProduct) {
        await adminUpdateProduct(editProduct.id, {
          name,
          name_en: nameEn || undefined,
          description: description || undefined,
          strain_type: strainType || undefined,
          category_id: categoryId || undefined,
          images: finalImages,
        });
        const validTiers = tiers.filter(t => t.price_per_unit);
        await adminSetPriceTiers(
          editProduct.id,
          validTiers.map(t => ({
            min_quantity: Number(t.min_quantity),
            max_quantity: t.max_quantity ? Number(t.max_quantity) : null,
            price_per_unit: Number(t.price_per_unit),
            label: t.label,
          }))
        );
        toast({ title: "המוצר עודכן בהצלחה ✓" });
      } else {
        const product = await adminCreateProduct({
          store_id: storeId,
          name,
          name_en: nameEn || undefined,
          description: description || undefined,
          strain_type: strainType || undefined,
          category_id: categoryId || undefined,
          images: finalImages,
        });
        const validTiers = tiers.filter(t => t.price_per_unit);
        if (validTiers.length > 0) {
          await adminSetPriceTiers(
            product.id,
            validTiers.map(t => ({
              min_quantity: Number(t.min_quantity),
              max_quantity: t.max_quantity ? Number(t.max_quantity) : null,
              price_per_unit: Number(t.price_per_unit),
              label: t.label,
            }))
          );
        }
        toast({ title: "המוצר נוצר בהצלחה ✓" });
      }
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onClose();
    } catch (err: any) {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const stepTitle = step === "gallery" ? "בחר תמונות" : step === "details" ? "פרטי מוצר" : "מחירון";
  const nextLabel =
    step === "gallery" ? "הבא" : step === "details" ? "מחירון" : saving ? "שומר..." : editProduct ? "עדכן" : "פרסם";

  const goNext = () => {
    if (step === "gallery") setStep("details");
    else if (step === "details") setStep("pricing");
    else handleSave();
  };
  const goBack = () => {
    if (step === "details") setStep("gallery");
    else if (step === "pricing") setStep("details");
  };

  return (
    <motion.div
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", damping: 25, stiffness: 300 }}
      className="fixed inset-0 z-[60] bg-background flex flex-col"
    >
      {/* Header */}
      <header className="flex items-center h-12 px-4 border-b border-border/50 shrink-0">
        {step === "gallery" ? (
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button onClick={goBack} className="text-muted-foreground hover:text-foreground">
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
        <h1 className="flex-1 text-center font-bold text-sm">{stepTitle}</h1>
        <button
          onClick={goNext}
          disabled={
            (step === "gallery" && !canProceedFromGallery) ||
            (step === "details" && !canProceedFromDetails) ||
            saving
          }
          className="text-primary font-bold text-sm disabled:opacity-40"
        >
          {nextLabel}
        </button>
      </header>

      {/* Step indicator */}
      <div className="flex gap-1 px-4 py-2">
        {(["gallery", "details", "pricing"] as Step[]).map(s => (
          <div
            key={s}
            className={`h-0.5 flex-1 rounded-full transition-colors ${
              s === step ? "bg-primary" : "bg-border"
            }`}
          />
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {step === "gallery" && (
            <motion.div
              key="gallery"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="h-full flex flex-col"
            >
              {/* Preview area */}
              <div className="aspect-square bg-surface relative overflow-hidden">
                {allMedia.length > 0 ? (
                  <>
                    {allMedia[activePreview]?.video ? (
                      <video
                        src={allMedia[activePreview]?.url}
                        className="w-full h-full object-cover"
                        controls
                        autoPlay
                        muted
                        loop
                      />
                    ) : (
                      <img
                        src={allMedia[activePreview]?.url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    )}
                    {/* Carousel indicator */}
                    {allMedia.length > 1 && (
                      <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5">
                        {allMedia.map((_, i) => (
                          <button
                            key={i}
                            onClick={() => setActivePreview(i)}
                            className={`w-2 h-2 rounded-full transition-colors ${
                              i === activePreview ? "bg-primary" : "bg-foreground/30"
                            }`}
                          />
                        ))}
                      </div>
                    )}
                    {/* Remove button */}
                    <button
                      onClick={() => removeImage(activePreview)}
                      className="absolute top-3 left-3 w-8 h-8 bg-black/60 rounded-full flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4 text-white" />
                    </button>
                    {/* Count badge */}
                    {allMedia.length > 1 && (
                      <div className="absolute top-3 right-3 bg-black/60 rounded-full px-2.5 py-1 text-xs text-white font-medium">
                        {activePreview + 1}/{allMedia.length}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground gap-3">
                    <Camera className="w-16 h-16 opacity-30" />
                    <p className="text-sm">בחר תמונות או סרטונים</p>
                  </div>
                )}
              </div>

              {/* Thumbnail strip + add button */}
              <div className="flex gap-2 p-3 overflow-x-auto">
                {allMedia.map((media, i) => (
                  <button
                    key={i}
                    onClick={() => setActivePreview(i)}
                    className={`w-16 h-16 rounded-lg overflow-hidden shrink-0 border-2 transition-colors relative ${
                      i === activePreview ? "border-primary" : "border-transparent"
                    }`}
                  >
                    {media.video ? (
                      <>
                        <video src={media.url} className="w-full h-full object-cover" muted />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <Video className="w-4 h-4 text-white" />
                        </div>
                      </>
                    ) : (
                      <img src={media.url} alt="" className="w-full h-full object-cover" />
                    )}
                  </button>
                ))}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-16 h-16 rounded-lg bg-surface border-2 border-dashed border-border shrink-0 flex flex-col items-center justify-center hover:border-primary/50 transition-colors"
                >
                  <Plus className="w-5 h-5 text-muted-foreground" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  className="hidden"
                  onChange={handleFilePick}
                />
              </div>

              <div className="px-4 py-2 flex gap-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Square className="w-4 h-4" />
                  <span>תמונות</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Video className="w-4 h-4" />
                  <span>סרטונים</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <LayoutGrid className="w-4 h-4" />
                  <span>קרוסלה ({allMedia.length})</span>
                </div>
              </div>
            </motion.div>
          )}

          {step === "details" && (
            <motion.div
              key="details"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="p-4 space-y-5"
            >
              {/* Mini preview */}
              {allMedia.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {allMedia.map((media, i) => (
                    <div key={i} className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-surface relative">
                      {media.video ? (
                        <>
                          <video src={media.url} className="w-full h-full object-cover" muted />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                            <Video className="w-4 h-4 text-white" />
                          </div>
                        </>
                      ) : (
                        <img src={media.url} alt="" className="w-full h-full object-cover" />
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3">
                <Input
                  placeholder="שם המוצר *"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="h-12 bg-surface border-border/50 rounded-xl text-base"
                  required
                />
                <Input
                  placeholder="Product name (English)"
                  value={nameEn}
                  onChange={e => setNameEn(e.target.value)}
                  className="h-12 bg-surface border-border/50 rounded-xl"
                  dir="ltr"
                />
                <Textarea
                  placeholder="תיאור המוצר..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="bg-surface border-border/50 rounded-xl min-h-[100px] text-sm"
                />
              </div>

              {/* Strain type chips */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">סוג זן</label>
                <div className="flex gap-2">
                  {strainOptions.map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStrainType(strainType === opt.value ? "" : (opt.value as any))}
                      className={`flex-1 h-11 rounded-xl text-sm font-medium border transition-all ${
                        strainType === opt.value
                          ? opt.color
                          : "bg-surface text-muted-foreground border-border/50 hover:border-border"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category — only leaf categories, grouped by parent */}
              {categories.length > 0 && (() => {
                const parentIds = new Set(categories.filter(c => c.parent_id).map(c => c.parent_id as string));
                const leafCategories = categories.filter(c => !parentIds.has(c.id));
                const parents = categories.filter(c => parentIds.has(c.id));
                return (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-muted-foreground">קטגוריה</label>
                    <select
                      value={categoryId}
                      onChange={e => setCategoryId(e.target.value)}
                      className="w-full h-12 bg-surface border border-border/50 rounded-xl px-3 text-foreground text-sm"
                    >
                      <option value="">ללא קטגוריה</option>
                      {parents.map(parent => {
                        const children = leafCategories.filter(c => c.parent_id === parent.id);
                        if (children.length === 0) return null;
                        return (
                          <optgroup key={parent.id} label={parent.name}>
                            {children.map(cat => (
                              <option key={cat.id} value={cat.id}>{cat.name}</option>
                            ))}
                          </optgroup>
                        );
                      })}
                      {leafCategories.filter(c => !c.parent_id).map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>
                );
              })()}
            </motion.div>
          )}

          {step === "pricing" && (
            <motion.div
              key="pricing"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="p-4 space-y-4"
            >
              <p className="text-sm text-muted-foreground">
                הגדר מחירים לפי כמות. מחירים שלא ימולאו לא ישמרו.
              </p>

              <div className="space-y-3">
                {tiers.map((tier, i) => (
                  <div key={i} className="bg-surface rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <Input
                        placeholder="תווית (לדוגמה: 1-4 גרם)"
                        value={tier.label}
                        onChange={e => {
                          const n = [...tiers];
                          n[i].label = e.target.value;
                          setTiers(n);
                        }}
                        className="h-10 bg-background border-border/50 rounded-lg text-sm flex-1"
                      />
                      {tiers.length > 1 && (
                        <button
                          onClick={() => setTiers(t => t.filter((_, idx) => idx !== i))}
                          className="mr-2 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <label className="text-[10px] text-muted-foreground mb-0.5 block">מ-</label>
                        <Input
                          value={tier.min_quantity}
                          onChange={e => {
                            const n = [...tiers];
                            n[i].min_quantity = e.target.value;
                            setTiers(n);
                          }}
                          className="h-9 bg-background border-border/50 rounded-lg text-sm"
                          type="number"
                          dir="ltr"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="text-[10px] text-muted-foreground mb-0.5 block">עד</label>
                        <Input
                          value={tier.max_quantity}
                          onChange={e => {
                            const n = [...tiers];
                            n[i].max_quantity = e.target.value;
                            setTiers(n);
                          }}
                          placeholder="∞"
                          className="h-9 bg-background border-border/50 rounded-lg text-sm"
                          type="number"
                          dir="ltr"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="text-[10px] text-muted-foreground mb-0.5 block">מחיר ₪</label>
                        <Input
                          value={tier.price_per_unit}
                          onChange={e => {
                            const n = [...tiers];
                            n[i].price_per_unit = e.target.value;
                            setTiers(n);
                          }}
                          className="h-9 bg-background border-border/50 rounded-lg text-sm font-bold"
                          type="number"
                          dir="ltr"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() =>
                  setTiers(t => [
                    ...t,
                    { min_quantity: "", max_quantity: "", price_per_unit: "", label: "" },
                  ])
                }
                className="flex items-center gap-1 text-primary text-sm hover:underline"
              >
                <Plus className="w-4 h-4" />
                הוסף דרגת מחיר
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Delete product card — always visible when editing */}
        {editProduct && (
          <div className="shrink-0 p-4 border-t border-border/50">
            <button
              type="button"
              onClick={async () => {
                if (!confirm("למחוק את המוצר?")) return;
                try {
                  await adminDeleteProduct(editProduct.id);
                  queryClient.invalidateQueries({ queryKey: ["products"] });
                  toast({ title: "המוצר נמחק" });
                  onClose();
                } catch (err: any) {
                  toast({ title: "שגיאה", description: err.message, variant: "destructive" });
                }
              }}
              className="w-full h-12 rounded-xl bg-destructive/10 text-destructive font-bold text-sm hover:bg-destructive/20 transition-colors flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              מחק מוצר
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ProductWizard;
