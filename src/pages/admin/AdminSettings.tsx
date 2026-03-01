import { useState, useEffect } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { ArrowRight, ArrowLeft, Save, Palette, MessageCircle, X, Plus, Wallet, Trash2 } from "lucide-react";
import { useStore } from "@/hooks/useStoreData";
import { adminUpdateStore, uploadImage, adminGetStorePaymentOptions, adminCreateStorePaymentOption, adminUpdateStorePaymentOption, adminDeleteStorePaymentOption } from "@/lib/adminApi";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { useUserRole } from "@/hooks/useUserRole";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";

const AdminSettings = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: store, isLoading: storeLoading } = useStore(slug!);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, loading: authLoading } = useAuth();
  const { isStoreAdmin, isPlatformAdmin } = useUserRole(store?.id);
  const { t, isRTL } = useLanguage();

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const presetThemes = [
    { name: t("theme.blackGold"), primary: "43 96% 56%", accent: "43 80% 70%", bg: "0 0% 5%" },
    { name: t("theme.darkBlue"), primary: "204 88% 53%", accent: "204 88% 70%", bg: "216 28% 7%" },
    { name: t("theme.cannabisGreen"), primary: "142 70% 45%", accent: "142 50% 60%", bg: "150 20% 6%" },
    { name: t("theme.royalPurple"), primary: "270 70% 55%", accent: "270 50% 70%", bg: "270 20% 6%" },
    { name: t("theme.deepRed"), primary: "0 80% 50%", accent: "0 60% 65%", bg: "0 15% 6%" },
    { name: t("theme.cleanWhite"), primary: "204 88% 53%", accent: "204 70% 65%", bg: "0 0% 98%" },
  ];

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactWhatsapp, setContactWhatsapp] = useState("");
  const [contactTelegram, setContactTelegram] = useState("");
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);
  const [telegramEnabled, setTelegramEnabled] = useState(false);
  const [deliveryFee, setDeliveryFee] = useState("0");
  const [minOrder, setMinOrder] = useState("0");
  const [primaryColor, setPrimaryColor] = useState("");
  const [accentColor, setAccentColor] = useState("");
  const [bgColor, setBgColor] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [deliveryZones, setDeliveryZones] = useState<string[]>([]);
  const [newZone, setNewZone] = useState("");
  const [saving, setSaving] = useState(false);
  const [newCoin, setNewCoin] = useState("");
  const [newNetwork, setNewNetwork] = useState("");
  const [newWallet, setNewWallet] = useState("");

  const { data: paymentOptions = [], refetch: refetchPayments } = useQuery({
    queryKey: ["store_payment_options", store?.id],
    queryFn: () => adminGetStorePaymentOptions(store!.id),
    enabled: !!store?.id,
  });

  const handleAddPaymentOption = async () => {
    if (!store || !newCoin.trim() || !newNetwork.trim() || !newWallet.trim()) return;
    try {
      await adminCreateStorePaymentOption({ store_id: store.id, coin_name: newCoin.trim(), network: newNetwork.trim(), wallet_address: newWallet.trim() });
      setNewCoin(""); setNewNetwork(""); setNewWallet("");
      refetchPayments();
      toast({ title: t("adminSettings.paymentAdded") });
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    }
  };

  const handleTogglePaymentOption = async (id: string, isActive: boolean) => {
    try {
      await adminUpdateStorePaymentOption(id, { is_active: !isActive });
      refetchPayments();
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    }
  };

  const handleDeletePaymentOption = async (id: string) => {
    try {
      await adminDeleteStorePaymentOption(id);
      refetchPayments();
      toast({ title: t("adminSettings.paymentDeleted") });
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    }
  };

  useEffect(() => {
    if (store) {
      setName(store.name);
      setBio(store.bio ?? "");
      setContactPhone(store.contact_phone ?? "");
      setContactWhatsapp(store.contact_whatsapp ?? "");
      setContactTelegram(store.contact_telegram ?? "");
      setWhatsappEnabled(!!store.contact_whatsapp);
      setTelegramEnabled(!!store.contact_telegram);
      setDeliveryFee(String(store.delivery_fee ?? 0));
      setMinOrder(String(store.min_order ?? 0));
      setDeliveryZones(store.delivery_zones ?? []);
      setPrimaryColor(store.theme_config.primary_color);
      setAccentColor(store.theme_config.accent_color);
      setBgColor(store.theme_config.background_color);
    }
  }, [store]);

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

  const handleSave = async () => {
    if (!store) return;
    setSaving(true);
    try {
      let logoUrl = store.logo_url;
      if (logoFile) {
        logoUrl = await uploadImage("store-assets", logoFile, `${store.id}/logo-${Date.now()}.${logoFile.name.split('.').pop()}`);
      }
      let coverUrl = store.cover_url;
      if (coverFile) {
        coverUrl = await uploadImage("store-assets", coverFile, `${store.id}/cover-${Date.now()}.${coverFile.name.split('.').pop()}`);
      }
      await adminUpdateStore(store.id, {
        name, bio, contact_phone: contactPhone,
        contact_whatsapp: whatsappEnabled ? contactWhatsapp : null,
        contact_telegram: telegramEnabled ? contactTelegram : null,
        delivery_fee: Number(deliveryFee), min_order: Number(minOrder),
        delivery_zones: deliveryZones,
        logo_url: logoUrl,
        cover_url: coverUrl,
        theme_config: { primary_color: primaryColor, accent_color: accentColor, background_color: bgColor, font: "Heebo" },
      });
      queryClient.invalidateQueries({ queryKey: ["store"] });
      toast({ title: t("adminSettings.saved") });
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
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
        <Link to={`/store/${slug}/admin`} className="text-muted-foreground"><BackArrow className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">{t("adminSettings.title")}</h1>
        <button onClick={handleSave} disabled={saving} className="text-primary font-bold text-sm">
          {saving ? t("common.saving") : t("common.save")}
        </button>
      </header>

      <div className="p-4 space-y-6">
        <section className="space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2">{t("adminSettings.storeDetails")}</h3>
          <Input placeholder={t("adminSettings.storeName")} value={name} onChange={e => setName(e.target.value)} className="h-12 bg-surface border-border/50 rounded-xl" />
          <Textarea placeholder={t("adminSettings.bio")} value={bio} onChange={e => setBio(e.target.value)} className="bg-surface border-border/50 rounded-xl min-h-[80px]" />
          <Input placeholder={t("adminSettings.contactPhone")} value={contactPhone} onChange={e => setContactPhone(e.target.value)} className="h-12 bg-surface border-border/50 rounded-xl" dir="ltr" />

          <div className="space-y-2">
            <label className="text-sm font-medium">{t("adminSettings.logo")}</label>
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
              <span className="text-sm text-primary">{t("adminSettings.changeLogo")}</span>
              <input type="file" accept="image/*" className="hidden" onChange={e => { if (e.target.files?.[0]) setLogoFile(e.target.files[0]); }} />
            </label>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t("adminSettings.coverImage")}</label>
            <label className="flex items-center gap-3 bg-surface rounded-xl p-3 cursor-pointer hover:bg-surface-hover transition-colors">
              <div className="w-20 h-12 rounded-lg overflow-hidden bg-background shrink-0">
                {coverFile ? (
                  <img src={URL.createObjectURL(coverFile)} alt="" className="w-full h-full object-cover" />
                ) : store?.cover_url ? (
                  <img src={store.cover_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">{t("adminSettings.empty")}</div>
                )}
              </div>
              <span className="text-sm text-primary">{coverFile || store?.cover_url ? t("adminSettings.changeCover") : t("adminSettings.addCover")}</span>
              <input type="file" accept="image/*" className="hidden" onChange={e => { if (e.target.files?.[0]) setCoverFile(e.target.files[0]); }} />
            </label>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <MessageCircle className="w-4 h-4" /> {t("adminSettings.channels")}
          </h3>

          <div className="bg-surface rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#25D366] flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                </div>
                <span className="text-sm font-medium">WhatsApp</span>
              </div>
              <Switch checked={whatsappEnabled} onCheckedChange={setWhatsappEnabled} />
            </div>
            {whatsappEnabled && (
              <Input
                placeholder={t("adminSettings.whatsappNumber")}
                value={contactWhatsapp}
                onChange={e => setContactWhatsapp(e.target.value)}
                className="h-10 bg-background border-border/50 rounded-lg"
                dir="ltr"
              />
            )}
          </div>

          <div className="bg-surface rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#2AABEE] flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
                </div>
                <span className="text-sm font-medium">Telegram</span>
              </div>
              <Switch checked={telegramEnabled} onCheckedChange={setTelegramEnabled} />
            </div>
            {telegramEnabled && (
              <Input
                placeholder={t("adminSettings.telegramUser")}
                value={contactTelegram}
                onChange={e => setContactTelegram(e.target.value)}
                className="h-10 bg-background border-border/50 rounded-lg"
                dir="ltr"
              />
            )}
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="font-bold text-sm">{t("adminSettings.deliveryTitle")}</h3>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs text-muted-foreground">{t("adminSettings.deliveryFee")}</label>
              <Input value={deliveryFee} onChange={e => setDeliveryFee(e.target.value)} className="h-10 bg-surface border-border/50 rounded-xl mt-1" dir="ltr" type="number" />
            </div>
            <div className="flex-1">
              <label className="text-xs text-muted-foreground">{t("adminSettings.minOrder")}</label>
              <Input value={minOrder} onChange={e => setMinOrder(e.target.value)} className="h-10 bg-surface border-border/50 rounded-xl mt-1" dir="ltr" type="number" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">{t("adminSettings.deliveryZones")}</label>
            <div className="flex flex-wrap gap-2">
              {deliveryZones.map((zone, i) => (
                <span key={i} className="flex items-center gap-1 bg-surface rounded-lg px-2.5 py-1 text-xs">
                  {zone}
                  <button type="button" onClick={() => setDeliveryZones(z => z.filter((_, idx) => idx !== i))} className="text-muted-foreground hover:text-destructive">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder={t("adminSettings.addZone")}
                value={newZone}
                onChange={e => setNewZone(e.target.value)}
                className="h-9 bg-surface border-border/50 rounded-lg text-sm flex-1"
                onKeyDown={e => {
                  if (e.key === "Enter" && newZone.trim()) {
                    e.preventDefault();
                    setDeliveryZones(z => [...z, newZone.trim()]);
                    setNewZone("");
                  }
                }}
              />
              <button
                type="button"
                onClick={() => {
                  if (newZone.trim()) {
                    setDeliveryZones(z => [...z, newZone.trim()]);
                    setNewZone("");
                  }
                }}
                className="h-9 px-3 bg-primary/10 text-primary rounded-lg text-sm hover:bg-primary/20"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2"><Wallet className="w-4 h-4" /> {t("adminSettings.cryptoPayments")}</h3>
          
          {paymentOptions.map((opt: any) => (
            <div key={opt.id} className="bg-surface rounded-xl p-3 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm">{opt.coin_name} <span className="text-muted-foreground font-normal">({opt.network})</span></p>
                <p className="text-xs text-muted-foreground truncate" dir="ltr">{opt.wallet_address}</p>
              </div>
              <Switch checked={opt.is_active} onCheckedChange={() => handleTogglePaymentOption(opt.id, opt.is_active)} />
              <button onClick={() => handleDeletePaymentOption(opt.id)} className="text-muted-foreground hover:text-destructive">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}

          <div className="bg-surface rounded-xl p-4 space-y-2">
            <p className="text-xs font-medium text-muted-foreground">{t("adminSettings.addNewOption")}</p>
            <div className="flex gap-2">
              <Input placeholder={t("adminSettings.coinPlaceholder")} value={newCoin} onChange={e => setNewCoin(e.target.value)} className="h-9 bg-background border-border/50 rounded-lg text-sm" dir="ltr" />
              <Input placeholder={t("adminSettings.networkPlaceholder")} value={newNetwork} onChange={e => setNewNetwork(e.target.value)} className="h-9 bg-background border-border/50 rounded-lg text-sm" dir="ltr" />
            </div>
            <Input placeholder={t("adminSettings.walletPlaceholder")} value={newWallet} onChange={e => setNewWallet(e.target.value)} className="h-9 bg-background border-border/50 rounded-lg text-sm" dir="ltr" />
            <Button onClick={handleAddPaymentOption} variant="outline" size="sm" className="w-full" disabled={!newCoin.trim() || !newNetwork.trim() || !newWallet.trim()}>
              <Plus className="w-4 h-4 ml-1" /> {t("adminSettings.add")}
            </Button>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2"><Palette className="w-4 h-4" /> {t("adminSettings.theme")}</h3>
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
              <label className="text-xs text-muted-foreground">{t("adminSettings.primaryColor")}</label>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-8 h-8 rounded-lg shrink-0" style={{ backgroundColor: `hsl(${primaryColor})` }} />
                <Input value={primaryColor} onChange={e => setPrimaryColor(e.target.value)} className="h-8 bg-surface border-border/50 rounded-lg text-xs" dir="ltr" />
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">{t("adminSettings.accentColor")}</label>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-8 h-8 rounded-lg shrink-0" style={{ backgroundColor: `hsl(${accentColor})` }} />
                <Input value={accentColor} onChange={e => setAccentColor(e.target.value)} className="h-8 bg-surface border-border/50 rounded-lg text-xs" dir="ltr" />
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">{t("adminSettings.bgColor")}</label>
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
          <Save className="w-5 h-5 ml-2" />{saving ? t("adminSettings.saving") : t("adminSettings.save")}
        </Button>
      </div>
    </div>
  );
};

export default AdminSettings;
