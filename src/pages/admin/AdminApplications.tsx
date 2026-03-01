import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, ArrowLeft, Check, X, Clock, Loader2, Plus, Trash2, ExternalLink, Image, MessageSquare, Hash, User, Store, CreditCard, Eye, Settings, Package } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface Application {
  id: string;
  user_id: string;
  store_name: string;
  slug: string;
  bio: string | null;
  contact_phone: string | null;
  contact_telegram: string | null;
  logo_url: string | null;
  payment_option_id: string | null;
  payment_tx_hash: string | null;
  payment_proof_url: string | null;
  status: "pending" | "approved" | "rejected";
  admin_notes: string | null;
  created_at: string;
}

interface CryptoOption {
  id: string;
  coin_name: string;
  network: string;
  wallet_address: string;
  is_active: boolean;
}

const AdminApplications = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { t, lang, isRTL } = useLanguage();

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const statusConfig: Record<string, { text: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    pending: { text: t("platformAdmin.statusPending"), variant: "secondary" },
    approved: { text: t("platformAdmin.statusApproved"), variant: "default" },
    rejected: { text: t("platformAdmin.statusRejected"), variant: "destructive" },
  };

  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [processing, setProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState("applications");

  const [showCryptoForm, setShowCryptoForm] = useState(false);
  const [newCoin, setNewCoin] = useState("");
  const [newNetwork, setNewNetwork] = useState("");
  const [newAddress, setNewAddress] = useState("");

  const [contactTelegram, setContactTelegram] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);

  const { data: isPlatformAdmin = false, isLoading: roleLoading } = useQuery({
    queryKey: ["user_role", "platform_admin", user?.id],
    queryFn: async () => {
      if (!user?.id) return false;
      const { data } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      return data === true;
    },
    enabled: !!user?.id,
  });

  const { data: applications = [], isLoading } = useQuery({
    queryKey: ["store_applications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_applications")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Application[];
    },
    enabled: isPlatformAdmin,
  });

  const { data: cryptoOptions = [] } = useQuery({
    queryKey: ["crypto_options_admin"],
    queryFn: async () => {
      const { data, error } = await supabase.from("crypto_payment_options").select("*").order("created_at");
      if (error) throw error;
      return data as CryptoOption[];
    },
    enabled: isPlatformAdmin,
  });

  const { data: allStores = [] } = useQuery({
    queryKey: ["admin_all_stores"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("id, name, slug, logo_url, is_active, created_at, bio, contact_phone, contact_telegram")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: isPlatformAdmin,
  });

  const { data: platformSettings } = useQuery({
    queryKey: ["platform_settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("platform_settings" as any)
        .select("key, value");
      if (error) throw error;
      const settings: Record<string, string> = {};
      (data as any[])?.forEach((s: any) => { settings[s.key] = s.value; });
      return settings;
    },
    enabled: isPlatformAdmin,
  });

  useEffect(() => {
    if (platformSettings) {
      setContactTelegram(platformSettings.onboard_contact_telegram || "");
      setContactMessage(platformSettings.onboard_contact_message || "");
    }
  }, [platformSettings]);

  const saveSettings = async () => {
    setSavingSettings(true);
    try {
      await supabase.from("platform_settings" as any).upsert({ key: "onboard_contact_telegram", value: contactTelegram.trim(), updated_at: new Date().toISOString() } as any);
      await supabase.from("platform_settings" as any).upsert({ key: "onboard_contact_message", value: contactMessage.trim(), updated_at: new Date().toISOString() } as any);
      qc.invalidateQueries({ queryKey: ["platform_settings"] });
      toast({ title: t("platformAdmin.settingsSaved") });
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleApprove = async (app: Application) => {
    setProcessing(true);
    try {
      const { data: storeData, error: storeErr } = await supabase
        .from("stores")
        .insert({
          name: app.store_name,
          slug: app.slug,
          bio: app.bio,
          contact_phone: app.contact_phone,
          contact_telegram: app.contact_telegram || null,
          contact_whatsapp: app.contact_phone || null,
          logo_url: app.logo_url,
        })
        .select()
        .single();
      if (storeErr) throw storeErr;

      const { error: roleErr } = await supabase
        .from("user_roles")
        .insert({ user_id: app.user_id, role: "admin", store_id: storeData.id });
      if (roleErr) throw roleErr;

      const { error: updateErr } = await supabase
        .from("store_applications")
        .update({ status: "approved", admin_notes: adminNotes || null })
        .eq("id", app.id);
      if (updateErr) throw updateErr;

      toast({ title: t("platformAdmin.storeApproved"), description: `${app.store_name} ${t("platformAdmin.createdSuccess")}` });
      qc.invalidateQueries({ queryKey: ["store_applications"] });
      setSelectedApp(null);
      setAdminNotes("");
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (app: Application) => {
    setProcessing(true);
    try {
      const { error } = await supabase
        .from("store_applications")
        .update({ status: "rejected", admin_notes: adminNotes || null })
        .eq("id", app.id);
      if (error) throw error;
      toast({ title: t("platformAdmin.requestRejected") });
      qc.invalidateQueries({ queryKey: ["store_applications"] });
      setSelectedApp(null);
      setAdminNotes("");
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    } finally {
      setProcessing(false);
    }
  };

  const addCryptoOption = async () => {
    if (!newCoin.trim() || !newNetwork.trim() || !newAddress.trim()) return;
    try {
      const { error } = await supabase.from("crypto_payment_options").insert({
        coin_name: newCoin.trim(),
        network: newNetwork.trim(),
        wallet_address: newAddress.trim(),
      });
      if (error) throw error;
      toast({ title: t("platformAdmin.cryptoAdded") });
      qc.invalidateQueries({ queryKey: ["crypto_options_admin"] });
      qc.invalidateQueries({ queryKey: ["crypto_payment_options"] });
      setNewCoin(""); setNewNetwork(""); setNewAddress(""); setShowCryptoForm(false);
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    }
  };

  const deleteCryptoOption = async (id: string) => {
    if (!confirm(t("platformAdmin.deleteCrypto"))) return;
    const { error } = await supabase.from("crypto_payment_options").update({ is_active: false }).eq("id", id);
    if (error) { toast({ title: t("common.error"), description: error.message, variant: "destructive" }); return; }
    qc.invalidateQueries({ queryKey: ["crypto_options_admin"] });
    qc.invalidateQueries({ queryKey: ["crypto_payment_options"] });
  };

  if (roleLoading) return <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">{t("common.loading")}</div>;
  if (!isPlatformAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">
        <p>{t("platformAdmin.noPermission")}</p>
      </div>
    );
  }

  const pendingApps = applications.filter(a => a.status === "pending");
  const approvedApps = applications.filter(a => a.status === "approved");
  const rejectedApps = applications.filter(a => a.status === "rejected");
  const activeCrypto = cryptoOptions.filter(o => o.is_active);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border/50" style={{ background: "hsl(var(--background) / 0.85)", backdropFilter: "blur(16px)" }}>
        <div className="container flex items-center h-14 px-4">
          <button onClick={() => navigate("/")} className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
            <BackArrow className="w-5 h-5" />
            <span className="text-sm">{t("platformAdmin.back")}</span>
          </button>
          <h1 className="text-lg font-bold font-display mx-4">{t("platformAdmin.title")}</h1>
          {pendingApps.length > 0 && (
            <Badge variant="secondary" className="ml-auto bg-primary/20 text-primary border-primary/30">
              {pendingApps.length} {t("platformAdmin.pendingWaiting")}
            </Badge>
          )}
        </div>
      </header>

      <div className="container px-4 py-6 max-w-2xl mx-auto">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full grid grid-cols-4 mb-6">
            <TabsTrigger value="applications" className="text-xs">
              {t("platformAdmin.applications")} {pendingApps.length > 0 && `(${pendingApps.length})`}
            </TabsTrigger>
            <TabsTrigger value="stores" className="text-xs">{t("platformAdmin.stores")} ({allStores.length})</TabsTrigger>
            <TabsTrigger value="payments" className="text-xs">{t("platformAdmin.payments")}</TabsTrigger>
            <TabsTrigger value="settings" className="text-xs">{t("platformAdmin.settings")}</TabsTrigger>
          </TabsList>

          <TabsContent value="applications" className="space-y-6">
            {isLoading ? (
              <div className="text-center py-12 text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></div>
            ) : applications.length === 0 ? (
              <div className="text-center py-16">
                <Store className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-muted-foreground">{t("platformAdmin.noApplications")}</p>
              </div>
            ) : (
              <>
                {pendingApps.length > 0 && (
                  <div>
                    <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-yellow-400" />
                      {t("platformAdmin.pendingApproval")} ({pendingApps.length})
                    </h3>
                    <div className="space-y-2">
                      {pendingApps.map(app => (
                        <ApplicationCard key={app.id} app={app} statusConfig={statusConfig} lang={lang} onClick={() => { setSelectedApp(app); setAdminNotes(app.admin_notes || ""); }} />
                      ))}
                    </div>
                  </div>
                )}

                {approvedApps.length > 0 && (
                  <div>
                    <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-400" />
                      {t("platformAdmin.approved")} ({approvedApps.length})
                    </h3>
                    <div className="space-y-2">
                      {approvedApps.map(app => (
                        <ApplicationCard key={app.id} app={app} statusConfig={statusConfig} lang={lang} onClick={() => { setSelectedApp(app); setAdminNotes(app.admin_notes || ""); }} />
                      ))}
                    </div>
                  </div>
                )}

                {rejectedApps.length > 0 && (
                  <div>
                    <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                      <X className="w-4 h-4 text-red-400" />
                      {t("platformAdmin.rejected")} ({rejectedApps.length})
                    </h3>
                    <div className="space-y-2">
                      {rejectedApps.map(app => (
                        <ApplicationCard key={app.id} app={app} statusConfig={statusConfig} lang={lang} onClick={() => { setSelectedApp(app); setAdminNotes(app.admin_notes || ""); }} />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="stores" className="space-y-4">
            {allStores.length === 0 ? (
              <div className="text-center py-16">
                <Store className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-muted-foreground">{t("platformAdmin.noStores")}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {allStores.map(store => (
                  <div key={store.id} className="flex items-center gap-3 bg-card border border-border/50 rounded-xl p-4 hover:border-primary/40 transition-all">
                    {store.logo_url ? (
                      <img src={store.logo_url} className="w-10 h-10 rounded-lg object-cover shrink-0" alt="" />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center text-lg font-bold text-muted-foreground shrink-0">
                        {store.name?.[0] || "?"}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-foreground text-sm truncate">{store.name}</p>
                      <p className="text-xs text-muted-foreground font-mono truncate" dir="ltr">/store/{store.slug}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={store.is_active ? "default" : "secondary"} className="text-[10px]">
                        {store.is_active ? t("platformAdmin.active") : t("platformAdmin.inactive")}
                      </Badge>
                      <a href={`/store/${store.slug}`} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg hover:bg-secondary/50 transition-colors text-muted-foreground hover:text-foreground">
                        <Eye className="w-4 h-4" />
                      </a>
                      <a href={`/store/${store.slug}/admin`} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg hover:bg-secondary/50 transition-colors text-muted-foreground hover:text-primary">
                        <Settings className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="payments" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">{t("platformAdmin.cryptoOptions")}</h3>
              <Button size="sm" variant="outline" onClick={() => setShowCryptoForm(!showCryptoForm)} className="text-xs">
                <Plus className="w-3 h-3 ml-1" />{t("platformAdmin.addCrypto")}
              </Button>
            </div>

            {showCryptoForm && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="bg-card border border-border/50 rounded-xl p-4 space-y-3">
                <Input value={newCoin} onChange={e => setNewCoin(e.target.value)} placeholder={t("platformAdmin.coinPlaceholder")} className="h-10 bg-muted border-border/50 rounded-lg" />
                <Input value={newNetwork} onChange={e => setNewNetwork(e.target.value)} placeholder={t("platformAdmin.networkPlaceholder")} className="h-10 bg-muted border-border/50 rounded-lg" />
                <Input value={newAddress} onChange={e => setNewAddress(e.target.value)} placeholder={t("platformAdmin.walletPlaceholder")} className="h-10 bg-muted border-border/50 rounded-lg font-mono text-xs" dir="ltr" />
                <div className="flex gap-2">
                  <Button size="sm" onClick={addCryptoOption} disabled={!newCoin || !newNetwork || !newAddress}>{t("platformAdmin.save")}</Button>
                  <Button size="sm" variant="ghost" onClick={() => setShowCryptoForm(false)}>{t("platformAdmin.cancelBtn")}</Button>
                </div>
              </motion.div>
            )}

            {activeCrypto.length === 0 ? (
              <div className="text-center py-12 bg-card border border-border/50 rounded-xl">
                <CreditCard className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">{t("platformAdmin.noCrypto")}</p>
                <p className="text-xs text-muted-foreground mt-1">{t("platformAdmin.addOneAtLeast")}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {activeCrypto.map(opt => (
                  <div key={opt.id} className="flex items-center justify-between bg-card border border-border/50 rounded-xl p-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground text-sm">{opt.coin_name}</span>
                        <Badge variant="outline" className="text-[10px]">{opt.network}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground font-mono mt-1 truncate" dir="ltr">{opt.wallet_address}</p>
                    </div>
                    <button onClick={() => deleteCryptoOption(opt.id)} className="text-destructive hover:bg-destructive/10 p-2 rounded-lg transition-colors shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="settings" className="space-y-4">
            <div className="bg-card border border-border/50 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-foreground">{t("platformAdmin.settingsTitle")}</h3>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{t("platformAdmin.telegramUser")}</label>
                <Input value={contactTelegram} onChange={e => setContactTelegram(e.target.value)} placeholder="@username" className="h-10 bg-muted border-border/50 rounded-lg" dir="ltr" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{t("platformAdmin.messageLabel")}</label>
                <Textarea value={contactMessage} onChange={e => setContactMessage(e.target.value)} className="bg-muted border-border/50 rounded-lg min-h-[80px]" />
              </div>
              <Button size="sm" onClick={saveSettings} disabled={savingSettings} className="w-full">
                {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : t("platformAdmin.saveSettings")}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={!!selectedApp} onOpenChange={(open) => { if (!open) { setSelectedApp(null); setAdminNotes(""); } }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          {selectedApp && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  {selectedApp.logo_url ? (
                    <img src={selectedApp.logo_url} className="w-12 h-12 rounded-xl object-cover border border-border/50" alt="" />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center text-xl font-bold text-muted-foreground">
                      {selectedApp.store_name[0] || "?"}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <DialogTitle className="text-lg">{selectedApp.store_name}</DialogTitle>
                    <p className="text-xs text-muted-foreground font-mono" dir="ltr">/store/{selectedApp.slug}</p>
                  </div>
                  <Badge variant={statusConfig[selectedApp.status].variant}>
                    {statusConfig[selectedApp.status].text}
                  </Badge>
                </div>
              </DialogHeader>

              <Separator />

              <div className="space-y-3">
                <DetailRow icon={User} label={t("platformAdmin.userId")} value={selectedApp.user_id} mono />
                <DetailRow icon={Store} label={t("platformAdmin.storeName")} value={selectedApp.store_name} />
                <DetailRow icon={Hash} label="Slug" value={selectedApp.slug} mono />
                {selectedApp.bio && <DetailRow icon={MessageSquare} label={t("onboard.description")} value={selectedApp.bio} />}
                {selectedApp.contact_phone && <DetailRow icon={ExternalLink} label={t("platformAdmin.whatsapp")} value={selectedApp.contact_phone} mono />}
                {selectedApp.contact_telegram && <DetailRow icon={MessageSquare} label={t("platformAdmin.telegramLabel")} value={selectedApp.contact_telegram} mono />}
                <DetailRow icon={Clock} label={t("platformAdmin.submittedDate")} value={
                  new Date(selectedApp.created_at).toLocaleDateString(lang === "he" ? "he-IL" : "en-US") + " • " +
                  new Date(selectedApp.created_at).toLocaleTimeString(lang === "he" ? "he-IL" : "en-US", { hour: "2-digit", minute: "2-digit" })
                } />
              </div>

              {(selectedApp.payment_tx_hash || selectedApp.payment_proof_url) && (
                <>
                  <Separator />
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-primary" />
                      {t("platformAdmin.paymentDetails")}
                    </h4>
                    {selectedApp.payment_tx_hash && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">TX Hash</p>
                        <code className="text-xs text-primary font-mono break-all bg-muted p-2.5 rounded-lg block" dir="ltr">
                          {selectedApp.payment_tx_hash}
                        </code>
                      </div>
                    )}
                    {selectedApp.payment_proof_url && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1">
                          <Image className="w-3 h-3" />
                          {t("platformAdmin.paymentProof")}
                        </p>
                        <a href={selectedApp.payment_proof_url} target="_blank" rel="noopener noreferrer">
                          <img src={selectedApp.payment_proof_url} className="rounded-lg max-h-56 object-cover border border-border/50 hover:opacity-80 transition-opacity cursor-zoom-in" alt="proof" />
                        </a>
                      </div>
                    )}
                  </div>
                </>
              )}

              {selectedApp.status !== "pending" && selectedApp.admin_notes && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">{t("platformAdmin.adminNotesLabel")}</p>
                    <p className="text-sm text-foreground bg-muted p-3 rounded-lg">{selectedApp.admin_notes}</p>
                  </div>
                </>
              )}

              {selectedApp.status === "pending" && (
                <>
                  <Separator />
                  <div className="space-y-3">
                    <Textarea
                      value={adminNotes}
                      onChange={e => setAdminNotes(e.target.value)}
                      placeholder={t("platformAdmin.adminNotes")}
                      className="bg-muted border-border/50 rounded-lg min-h-[70px] text-sm"
                    />
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleApprove(selectedApp)}
                        disabled={processing}
                        className="flex-1 h-11 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold"
                      >
                        {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4 ml-1" />{t("platformAdmin.approve")}</>}
                      </Button>
                      <Button
                        onClick={() => handleReject(selectedApp)}
                        disabled={processing}
                        variant="destructive"
                        className="flex-1 h-11 rounded-xl font-bold"
                      >
                        {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><X className="w-4 h-4 ml-1" />{t("platformAdmin.reject")}</>}
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

const ApplicationCard = ({ app, onClick, statusConfig, lang }: { app: Application; onClick: () => void; statusConfig: Record<string, any>; lang: string }) => (
  <motion.button
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    onClick={onClick}
    className="w-full text-start bg-card border border-border/50 rounded-xl p-4 hover:border-primary/40 transition-all group"
  >
    <div className="flex items-center gap-3">
      {app.logo_url ? (
        <img src={app.logo_url} className="w-10 h-10 rounded-lg object-cover shrink-0" alt="" />
      ) : (
        <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center text-lg font-bold text-muted-foreground shrink-0">
          {app.store_name[0] || "?"}
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="font-bold text-foreground text-sm truncate">{app.store_name}</p>
        <p className="text-xs text-muted-foreground font-mono truncate" dir="ltr">/store/{app.slug}</p>
      </div>
      <div className="text-end shrink-0">
        <Badge variant={statusConfig[app.status].variant} className="text-[10px]">
          {statusConfig[app.status].text}
        </Badge>
        <p className="text-[10px] text-muted-foreground mt-1">
          {new Date(app.created_at).toLocaleDateString(lang === "he" ? "he-IL" : "en-US")}
        </p>
      </div>
    </div>
  </motion.button>
);

const DetailRow = ({ icon: Icon, label, value, mono }: { icon: any; label: string; value: string; mono?: boolean }) => (
  <div className="flex items-start gap-3">
    <Icon className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
    <div className="min-w-0 flex-1">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className={`text-sm text-foreground break-all ${mono ? "font-mono text-xs" : ""}`}>{value}</p>
    </div>
  </div>
);

export default AdminApplications;
