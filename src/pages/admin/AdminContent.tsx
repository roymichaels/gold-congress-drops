import { useState } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { ArrowRight, ArrowLeft, Plus, X, Image as ImageIcon, Trash2 } from "lucide-react";
import { useStore, useStoreContent } from "@/hooks/useStoreData";
import { adminCreateContent, adminDeleteContent, uploadImage } from "@/lib/adminApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useUserRole } from "@/hooks/useUserRole";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";

const AdminContent = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: store, isLoading: storeLoading } = useStore(slug!);
  const { data: content, isLoading } = useStoreContent(store?.id ?? "");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, loading: authLoading } = useAuth();
  const { isStoreAdmin, isPlatformAdmin } = useUserRole(store?.id);
  const { t, isRTL } = useLanguage();

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const contentTypes = [
    { value: "post" as const, label: t("adminContent.post") },
    { value: "story" as const, label: t("adminContent.story") },
    { value: "highlight" as const, label: t("adminContent.highlight") },
    { value: "reel" as const, label: t("adminContent.reel") },
  ];

  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<"post" | "story" | "highlight" | "reel">("post");
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);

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

  const resetForm = () => { setTitle(""); setCaption(""); setMediaFiles([]); setType("post"); setShowForm(false); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    setSaving(true);
    try {
      const mediaUrls: string[] = [];
      for (const file of mediaFiles) {
        const path = `${store.id}/${Date.now()}-${file.name}`;
        const url = await uploadImage("content-media", file, path);
        mediaUrls.push(url);
      }
      await adminCreateContent({
        store_id: store.id, type, title: title || undefined, caption: caption || undefined, media_urls: mediaUrls,
        expires_at: type === "story" ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : undefined,
      });
      queryClient.invalidateQueries({ queryKey: ["store_content"] });
      toast({ title: t("adminContent.created") });
      resetForm();
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminDeleteContent(id);
      queryClient.invalidateQueries({ queryKey: ["store_content"] });
      toast({ title: t("adminContent.deleted") });
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-background pb-6">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}/admin`} className="text-muted-foreground"><BackArrow className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">{t("adminContent.title")}</h1>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="text-primary"><Plus className="w-5 h-5" /></button>
      </header>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-background overflow-y-auto">
          <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
            <button onClick={resetForm} className="text-muted-foreground"><X className="w-5 h-5" /></button>
            <h1 className="flex-1 text-center font-bold">{t("adminContent.newContent")}</h1>
            <button onClick={handleSubmit} disabled={saving} className="text-primary font-bold text-sm">
              {saving ? t("common.saving") : t("adminContent.publish")}
            </button>
          </header>
          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            <div className="flex gap-2">
              {contentTypes.map(ct => (
                <button key={ct.value} type="button" onClick={() => setType(ct.value)}
                  className={`flex-1 h-10 rounded-xl text-sm font-medium transition-colors ${type === ct.value ? "bg-primary text-primary-foreground" : "bg-surface text-muted-foreground"}`}>
                  {ct.label}
                </button>
              ))}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-2">
              {mediaFiles.map((file, i) => (
                <div key={i} className="relative w-24 h-24 shrink-0 rounded-xl overflow-hidden bg-surface">
                  <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => setMediaFiles(f => f.filter((_, idx) => idx !== i))} className="absolute top-1 left-1 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center">
                    <X className="w-3 h-3 text-white" />
                  </button>
                </div>
              ))}
              <label className="w-24 h-24 shrink-0 rounded-xl bg-surface border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-primary/50">
                <ImageIcon className="w-6 h-6 text-muted-foreground mb-1" />
                <span className="text-[10px] text-muted-foreground">{t("adminContent.addMedia")}</span>
                <input type="file" accept="image/*,video/*" multiple className="hidden" onChange={e => {
                  if (e.target.files) setMediaFiles(prev => [...prev, ...Array.from(e.target.files!)]);
                }} />
              </label>
            </div>

            <Input placeholder={t("adminContent.contentTitle")} value={title} onChange={e => setTitle(e.target.value)} className="h-12 bg-surface border-border/50 rounded-xl" />
            <Textarea placeholder={t("adminContent.caption")} value={caption} onChange={e => setCaption(e.target.value)} className="bg-surface border-border/50 rounded-xl min-h-[100px]" />
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-3 gap-0.5">{[1,2,3,4,5,6].map(i => <div key={i} className="aspect-square bg-surface animate-pulse" />)}</div>
      ) : content && content.length > 0 ? (
        <div className="grid grid-cols-3 gap-0.5">
          {content.map(item => (
            <div key={item.id} className="aspect-square bg-surface relative group overflow-hidden">
              {item.media_urls?.[0] ? (
                /\.(mp4|webm|mov|avi|mkv)(\?|$)/i.test(String(item.media_urls[0])) ? (
                  <video src={String(item.media_urls[0])} className="w-full h-full object-cover" muted playsInline preload="metadata" />
                ) : (
                  <img src={String(item.media_urls[0])} alt="" className="w-full h-full object-cover" />
                )
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground p-2 text-center">
                  {item.caption?.slice(0, 50) ?? item.title ?? t("admin.content")}
                </div>
              )}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <button onClick={() => handleDelete(item.id)} className="text-white hover:text-destructive">
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
              <span className="absolute top-1 right-1 text-[9px] bg-black/60 text-white px-1.5 py-0.5 rounded-full">
                {contentTypes.find(ct => ct.value === item.type)?.label}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <p>{t("adminContent.none")}</p>
          <button onClick={() => setShowForm(true)} className="text-primary text-sm mt-2 hover:underline">{t("adminContent.createFirst")}</button>
        </div>
      )}
    </div>
  );
};

export default AdminContent;
