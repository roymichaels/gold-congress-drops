import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowRight, Save, Palette } from "lucide-react";
import { useStore } from "@/hooks/useStoreData";
import { adminUpdateStore, uploadImage } from "@/lib/adminApi";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const presetThemes = [
  { name: "שחור וזהב", primary: "43 96% 56%", accent: "43 80% 70%", bg: "0 0% 5%" },
  { name: "כחול כהה", primary: "204 88% 53%", accent: "204 88% 70%", bg: "216 28% 7%" },
  { name: "ירוק קנאביס", primary: "142 70% 45%", accent: "142 50% 60%", bg: "150 20% 6%" },
  { name: "סגול רויאלי", primary: "270 70% 55%", accent: "270 50% 70%", bg: "270 20% 6%" },
  { name: "אדום עמוק", primary: "0 80% 50%", accent: "0 60% 65%", bg: "0 15% 6%" },
  { name: "לבן נקי", primary: "204 88% 53%", accent: "204 70% 65%", bg: "0 0% 98%" },
];

const AdminSettings = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: store } = useStore(slug!);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("0");
  const [minOrder, setMinOrder] = useState("0");
  const [primaryColor, setPrimaryColor] = useState("");
  const [accentColor, setAccentColor] = useState("");
  const [bgColor, setBgColor] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (store) {
      setName(store.name);
      setBio(store.bio ?? "");
      setContactPhone(store.contact_phone ?? "");
      setDeliveryFee(String(store.delivery_fee ?? 0));
      setMinOrder(String(store.min_order ?? 0));
      setPrimaryColor(store.theme_config.primary_color);
      setAccentColor(store.theme_config.accent_color);
      setBgColor(store.theme_config.background_color);
    }
  }, [store]);

  const handleSave = async () => {
    if (!store) return;
    setSaving(true);
    try {
      let logoUrl = store.logo_url;
      if (logoFile) {
        logoUrl = await uploadImage("store-assets", logoFile, `${store.id}/logo-${Date.now()}.${logoFile.name.split('.').pop()}`);
      }
      await adminUpdateStore(store.id, {
        name, bio, contact_phone: contactPhone,
        delivery_fee: Number(deliveryFee), min_order: Number(minOrder),
        logo_url: logoUrl,
        theme_config: { primary_color: primaryColor, accent_color: accentColor, background_color: bgColor, font: "Heebo" },
      });
      queryClient.invalidateQueries({ queryKey: ["store"] });
      toast({ title: "ההגדרות נשמרו" });
    } catch (err: any) {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const applyPreset = (preset: typeof presetThemes[0]) => {
    setPrimaryColor(preset.primary);
    setAccentColor(preset.accent);
    setBgColor(preset.bg);
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}/admin`} className="text-muted-foreground"><ArrowRight className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">הגדרות חנות</h1>
        <button onClick={handleSave} disabled={saving} className="text-primary font-bold text-sm">
          {saving ? "שומר..." : "שמור"}
        </button>
      </header>

      <div className="p-4 space-y-6">
        {/* Store info */}
        <section className="space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2">פרטי חנות</h3>
          <Input placeholder="שם החנות" value={name} onChange={e => setName(e.target.value)} className="h-12 bg-surface border-border/50 rounded-xl" />
          <Textarea placeholder="ביו / תיאור" value={bio} onChange={e => setBio(e.target.value)} className="bg-surface border-border/50 rounded-xl min-h-[80px]" />
          <Input placeholder="טלפון" value={contactPhone} onChange={e => setContactPhone(e.target.value)} className="h-12 bg-surface border-border/50 rounded-xl" dir="ltr" />

          {/* Logo upload */}
          <div className="space-y-2">
            <label className="text-sm font-medium">לוגו</label>
            <label className="flex items-center gap-3 bg-surface rounded-xl p-3 cursor-pointer hover:bg-surface-hover transition-colors">
              <div className="w-12 h-12 rounded-full overflow-hidden bg-background shrink-0">
                {logoFile ? (
                  <img src={URL.createObjectURL(logoFile)} alt="" className="w-full h-full object-cover" />
                ) : store?.logo_url ? (
                  <img src={store.logo_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-lg font-bold text-muted-foreground">{name?.[0]}</div>
                )}
              </div>
              <span className="text-sm text-primary">החלף לוגו</span>
              <input type="file" accept="image/*" className="hidden" onChange={e => { if (e.target.files?.[0]) setLogoFile(e.target.files[0]); }} />
            </label>
          </div>
        </section>

        {/* Delivery */}
        <section className="space-y-3">
          <h3 className="font-bold text-sm">משלוח</h3>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs text-muted-foreground">דמי משלוח (₪)</label>
              <Input value={deliveryFee} onChange={e => setDeliveryFee(e.target.value)} className="h-10 bg-surface border-border/50 rounded-xl mt-1" dir="ltr" type="number" />
            </div>
            <div className="flex-1">
              <label className="text-xs text-muted-foreground">הזמנה מינימלית (₪)</label>
              <Input value={minOrder} onChange={e => setMinOrder(e.target.value)} className="h-10 bg-surface border-border/50 rounded-xl mt-1" dir="ltr" type="number" />
            </div>
          </div>
        </section>

        {/* Theme */}
        <section className="space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2"><Palette className="w-4 h-4" /> ערכת נושא</h3>
          <div className="grid grid-cols-3 gap-2">
            {presetThemes.map(preset => (
              <button key={preset.name} onClick={() => applyPreset(preset)}
                className="p-3 bg-surface rounded-xl text-center hover:bg-surface-hover transition-colors space-y-2">
                <div className="flex justify-center gap-1">
                  <div className="w-5 h-5 rounded-full" style={{ backgroundColor: `hsl(${preset.primary})` }} />
                  <div className="w-5 h-5 rounded-full" style={{ backgroundColor: `hsl(${preset.bg})` }} />
                </div>
                <p className="text-[10px] text-muted-foreground">{preset.name}</p>
              </button>
            ))}
          </div>

          <div className="space-y-2 mt-3">
            <div>
              <label className="text-xs text-muted-foreground">צבע ראשי (HSL)</label>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-8 h-8 rounded-lg shrink-0" style={{ backgroundColor: `hsl(${primaryColor})` }} />
                <Input value={primaryColor} onChange={e => setPrimaryColor(e.target.value)} className="h-8 bg-surface border-border/50 rounded-lg text-xs" dir="ltr" />
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">צבע אקסנט (HSL)</label>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-8 h-8 rounded-lg shrink-0" style={{ backgroundColor: `hsl(${accentColor})` }} />
                <Input value={accentColor} onChange={e => setAccentColor(e.target.value)} className="h-8 bg-surface border-border/50 rounded-lg text-xs" dir="ltr" />
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">צבע רקע (HSL)</label>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-8 h-8 rounded-lg shrink-0" style={{ backgroundColor: `hsl(${bgColor})` }} />
                <Input value={bgColor} onChange={e => setBgColor(e.target.value)} className="h-8 bg-surface border-border/50 rounded-lg text-xs" dir="ltr" />
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="fixed bottom-0 inset-x-0 z-50 glass border-t border-border/50 p-4">
        <Button onClick={handleSave} className="w-full h-12 rounded-xl text-base font-bold" disabled={saving}>
          <Save className="w-5 h-5 ml-2" />{saving ? "שומר..." : "שמור הגדרות"}
        </Button>
      </div>
    </div>
  );
};

export default AdminSettings;
