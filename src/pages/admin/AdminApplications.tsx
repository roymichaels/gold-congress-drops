import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, Check, X, Eye, Clock, Loader2, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

interface Application {
  id: string;
  user_id: string;
  store_name: string;
  slug: string;
  bio: string | null;
  contact_phone: string | null;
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
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [processing, setProcessing] = useState(false);

  // Crypto options management
  const [showCryptoForm, setShowCryptoForm] = useState(false);
  const [newCoin, setNewCoin] = useState("");
  const [newNetwork, setNewNetwork] = useState("");
  const [newAddress, setNewAddress] = useState("");

  // Platform settings
  const [contactTelegram, setContactTelegram] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);

  // Check platform admin
  const { data: isPlatformAdmin = false, isLoading: roleLoading } = useQuery({
    queryKey: ["user_role", "platform_admin", user?.id],
    queryFn: async () => {
      if (!user?.id) return false;
      const { data } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      return data === true;
    },
    enabled: !!user?.id,
  });

  // Fetch applications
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

  // Fetch crypto options
  const { data: cryptoOptions = [] } = useQuery({
    queryKey: ["crypto_options_admin"],
    queryFn: async () => {
      const { data, error } = await supabase.from("crypto_payment_options").select("*").order("created_at");
      if (error) throw error;
      return data as CryptoOption[];
    },
    enabled: isPlatformAdmin,
  });

  // Fetch platform settings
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

  // Sync platform settings to state
  useState(() => {});
  if (platformSettings && !contactTelegram && !contactMessage) {
    if (platformSettings.onboard_contact_telegram) setContactTelegram(platformSettings.onboard_contact_telegram);
    if (platformSettings.onboard_contact_message) setContactMessage(platformSettings.onboard_contact_message);
  }

  const saveSettings = async () => {
    setSavingSettings(true);
    try {
      await supabase.from("platform_settings" as any).upsert({ key: "onboard_contact_telegram", value: contactTelegram.trim(), updated_at: new Date().toISOString() } as any);
      await supabase.from("platform_settings" as any).upsert({ key: "onboard_contact_message", value: contactMessage.trim(), updated_at: new Date().toISOString() } as any);
      qc.invalidateQueries({ queryKey: ["platform_settings"] });
      toast({ title: "הגדרות נשמרו" });
    } catch (err: any) {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleApprove = async (app: Application) => {
    if (!confirm(`לאשר את החנות "${app.store_name}"? פעולה זו תיצור את החנות ותקצה הרשאות למשתמש.`)) return;
    setProcessing(true);
    try {
      // 1. Create the store
      const { data: storeData, error: storeErr } = await supabase
        .from("stores")
        .insert({
          name: app.store_name,
          slug: app.slug,
          bio: app.bio,
          contact_phone: app.contact_phone,
          logo_url: app.logo_url,
        })
        .select()
        .single();
      if (storeErr) throw storeErr;

      // 2. Assign admin role to the applicant
      const { error: roleErr } = await supabase
        .from("user_roles")
        .insert({ user_id: app.user_id, role: "admin", store_id: storeData.id });
      if (roleErr) throw roleErr;

      // 3. Update application status
      const { error: updateErr } = await supabase
        .from("store_applications")
        .update({ status: "approved", admin_notes: adminNotes || null })
        .eq("id", app.id);
      if (updateErr) throw updateErr;

      toast({ title: "חנות אושרה!", description: `${app.store_name} נוצרה בהצלחה` });
      qc.invalidateQueries({ queryKey: ["store_applications"] });
      setSelectedApp(null);
      setAdminNotes("");
    } catch (err: any) {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (app: Application) => {
    if (!confirm(`לדחות את הבקשה של "${app.store_name}"?`)) return;
    setProcessing(true);
    try {
      const { error } = await supabase
        .from("store_applications")
        .update({ status: "rejected", admin_notes: adminNotes || null })
        .eq("id", app.id);
      if (error) throw error;
      toast({ title: "הבקשה נדחתה" });
      qc.invalidateQueries({ queryKey: ["store_applications"] });
      setSelectedApp(null);
      setAdminNotes("");
    } catch (err: any) {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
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
      toast({ title: "אפשרות תשלום נוספה" });
      qc.invalidateQueries({ queryKey: ["crypto_options_admin"] });
      qc.invalidateQueries({ queryKey: ["crypto_payment_options"] });
      setNewCoin(""); setNewNetwork(""); setNewAddress(""); setShowCryptoForm(false);
    } catch (err: any) {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
    }
  };

  const deleteCryptoOption = async (id: string) => {
    if (!confirm("למחוק אפשרות תשלום זו?")) return;
    const { error } = await supabase.from("crypto_payment_options").update({ is_active: false }).eq("id", id);
    if (error) { toast({ title: "שגיאה", description: error.message, variant: "destructive" }); return; }
    qc.invalidateQueries({ queryKey: ["crypto_options_admin"] });
    qc.invalidateQueries({ queryKey: ["crypto_payment_options"] });
  };

  if (roleLoading) return <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">טוען...</div>;
  if (!isPlatformAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground" dir="rtl">
        <p>אין לך הרשאה לצפות בדף זה</p>
      </div>
    );
  }

  const pendingCount = applications.filter(a => a.status === "pending").length;

  const statusLabels: Record<string, { text: string; color: string }> = {
    pending: { text: "ממתין", color: "bg-yellow-500/20 text-yellow-400" },
    approved: { text: "אושר", color: "bg-green-500/20 text-green-400" },
    rejected: { text: "נדחה", color: "bg-red-500/20 text-red-400" },
  };

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <header className="sticky top-0 z-50 glass border-b border-border/50">
        <div className="container flex items-center h-14 px-4">
          <button onClick={() => navigate("/")} className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowRight className="w-5 h-5" />
            <span className="text-sm">חזרה</span>
          </button>
          <h1 className="text-lg font-bold font-display mr-4">ניהול בקשות חנויות</h1>
          {pendingCount > 0 && <span className="mr-auto bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full">{pendingCount} ממתינות</span>}
        </div>
      </header>

      <div className="container px-4 py-6 max-w-2xl mx-auto space-y-8">
        {/* Admin Contact Settings */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4">📩 הגדרות יצירת קשר לאישור</h2>
          <div className="bg-surface border border-border/50 rounded-xl p-4 space-y-3">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">יוזר טלגרם לאישור</label>
              <Input value={contactTelegram} onChange={e => setContactTelegram(e.target.value)} placeholder="@username" className="h-10 bg-muted border-border/50 rounded-lg" dir="ltr" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">הודעה שתוצג למשתמש</label>
              <Textarea value={contactMessage} onChange={e => setContactMessage(e.target.value)} placeholder="לאחר התשלום, שלח הודעה ליוזר הבא..." className="bg-muted border-border/50 rounded-lg min-h-[60px]" />
            </div>
            <Button size="sm" onClick={saveSettings} disabled={savingSettings}>
              {savingSettings ? "שומר..." : "שמור הגדרות"}
            </Button>
          </div>
        </section>

        {/* Crypto Payment Options Section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-foreground">💰 אפשרויות תשלום קריפטו</h2>
            <Button size="sm" variant="outline" onClick={() => setShowCryptoForm(!showCryptoForm)}>
              <Plus className="w-4 h-4 ml-1" />הוסף
            </Button>
          </div>

          {showCryptoForm && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="bg-surface border border-border/50 rounded-xl p-4 space-y-3 mb-4">
              <Input value={newCoin} onChange={e => setNewCoin(e.target.value)} placeholder="שם מטבע (e.g. USDT, BTC)" className="h-10 bg-muted border-border/50 rounded-lg" />
              <Input value={newNetwork} onChange={e => setNewNetwork(e.target.value)} placeholder="רשת (e.g. TRC20, ERC20, BTC)" className="h-10 bg-muted border-border/50 rounded-lg" />
              <Input value={newAddress} onChange={e => setNewAddress(e.target.value)} placeholder="כתובת ארנק" className="h-10 bg-muted border-border/50 rounded-lg font-mono text-xs" dir="ltr" />
              <div className="flex gap-2">
                <Button size="sm" onClick={addCryptoOption} disabled={!newCoin || !newNetwork || !newAddress}>שמור</Button>
                <Button size="sm" variant="ghost" onClick={() => setShowCryptoForm(false)}>ביטול</Button>
              </div>
            </motion.div>
          )}

          {cryptoOptions.filter(o => o.is_active).length === 0 ? (
            <p className="text-sm text-muted-foreground">אין אפשרויות תשלום. הוסף לפחות אחת כדי לאפשר הרשמת חנויות.</p>
          ) : (
            <div className="space-y-2">
              {cryptoOptions.filter(o => o.is_active).map(opt => (
                <div key={opt.id} className="flex items-center justify-between bg-surface border border-border/50 rounded-xl p-3">
                  <div>
                    <span className="font-bold text-foreground text-sm">{opt.coin_name}</span>
                    <span className="text-xs text-muted-foreground mr-2">({opt.network})</span>
                    <p className="text-xs text-muted-foreground font-mono mt-1" dir="ltr">{opt.wallet_address.slice(0, 20)}...{opt.wallet_address.slice(-8)}</p>
                  </div>
                  <button onClick={() => deleteCryptoOption(opt.id)} className="text-destructive hover:bg-destructive/10 p-2 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Applications Section */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4">📋 בקשות חנויות</h2>
          {isLoading ? (
            <div className="text-center py-12 text-muted-foreground">טוען...</div>
          ) : applications.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">אין בקשות עדיין</p>
          ) : (
            <div className="space-y-3">
              {applications.map(app => (
                <motion.div key={app.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className={`bg-surface border rounded-xl p-4 cursor-pointer hover:border-primary/30 transition-all ${
                    selectedApp?.id === app.id ? "border-primary" : "border-border/50"
                  }`}
                  onClick={() => { setSelectedApp(app); setAdminNotes(app.admin_notes || ""); }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      {app.logo_url ? (
                        <img src={app.logo_url} className="w-10 h-10 rounded-lg object-cover" alt="" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center text-lg font-bold text-muted-foreground">{app.store_name[0]}</div>
                      )}
                      <div>
                        <p className="font-bold text-foreground text-sm">{app.store_name}</p>
                        <p className="text-xs text-muted-foreground font-mono" dir="ltr">/store/{app.slug}</p>
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusLabels[app.status].color}`}>
                      {statusLabels[app.status].text}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{new Date(app.created_at).toLocaleDateString("he-IL")} • {new Date(app.created_at).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}</p>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        {/* Selected application detail */}
        {selectedApp && (
          <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-primary/30 rounded-xl p-5 space-y-4">
            <h3 className="font-bold text-foreground">פרטי בקשה: {selectedApp.store_name}</h3>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">שם</span><span className="text-foreground">{selectedApp.store_name}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Slug</span><span className="text-foreground font-mono" dir="ltr">{selectedApp.slug}</span></div>
              {selectedApp.bio && <div className="flex justify-between"><span className="text-muted-foreground">תיאור</span><span className="text-foreground">{selectedApp.bio}</span></div>}
              {selectedApp.contact_phone && <div className="flex justify-between"><span className="text-muted-foreground">טלפון</span><span className="text-foreground" dir="ltr">{selectedApp.contact_phone}</span></div>}
              {selectedApp.payment_tx_hash && (
                <div>
                  <span className="text-muted-foreground block mb-1">TX Hash:</span>
                  <code className="text-xs text-primary font-mono break-all bg-muted p-2 rounded-lg block" dir="ltr">{selectedApp.payment_tx_hash}</code>
                </div>
              )}
              {selectedApp.payment_proof_url && (
                <div>
                  <span className="text-muted-foreground block mb-1">צילום אישור:</span>
                  <img src={selectedApp.payment_proof_url} className="rounded-lg max-h-48 object-cover" alt="proof" />
                </div>
              )}
            </div>

            {selectedApp.status === "pending" && (
              <div className="space-y-3 pt-2 border-t border-border/30">
                <Textarea value={adminNotes} onChange={e => setAdminNotes(e.target.value)} placeholder="הערות מנהל (אופציונלי)" className="bg-muted border-border/50 rounded-lg min-h-[60px]" />
                <div className="flex gap-2">
                  <Button onClick={() => handleApprove(selectedApp)} disabled={processing} className="flex-1 h-10 rounded-lg bg-green-600 hover:bg-green-700">
                    {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4 ml-1" />אשר וצור חנות</>}
                  </Button>
                  <Button onClick={() => handleReject(selectedApp)} disabled={processing} variant="destructive" className="flex-1 h-10 rounded-lg">
                    {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><X className="w-4 h-4 ml-1" />דחה</>}
                  </Button>
                </div>
              </div>
            )}
          </motion.section>
        )}
      </div>
    </div>
  );
};

export default AdminApplications;
