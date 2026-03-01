import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ArrowLeft, Store, CreditCard, CheckCircle, Copy, Upload, Loader2, Send } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { uploadImage } from "@/lib/adminApi";

interface CryptoOption {
  id: string;
  coin_name: string;
  network: string;
  wallet_address: string;
}

const Onboard = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t, lang, isRTL } = useLanguage();

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;
  const ForwardArrow = isRTL ? ArrowRight : ArrowLeft;

  const STEPS = [t("onboard.step1"), t("onboard.step2"), t("onboard.step3")];

  const [step, setStep] = useState(0);
  const [storeName, setStoreName] = useState("");
  const [slug, setSlug] = useState("");
  const [bio, setBio] = useState("");
  const [contactTelegram, setContactTelegram] = useState("");
  const [contactWhatsapp, setContactWhatsapp] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [selectedOption, setSelectedOption] = useState<CryptoOption | null>(null);
  const [txHash, setTxHash] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate("/login");
  }, [authLoading, user, navigate]);

  useEffect(() => {
    const generated = storeName.trim().toLowerCase().replace(/[^a-zA-Z0-9\u0590-\u05FF\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");
    setSlug(generated);
  }, [storeName]);

  const { data: isPlatformAdmin = false, isLoading: adminLoading } = useQuery({
    queryKey: ["is_platform_admin", user?.id],
    queryFn: async () => {
      if (!user?.id) return false;
      const { data } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      return data === true;
    },
    enabled: !!user?.id,
  });

  const { data: cryptoOptions = [] } = useQuery({
    queryKey: ["crypto_payment_options"],
    queryFn: async () => {
      const { data, error } = await supabase.from("crypto_payment_options").select("*").eq("is_active", true);
      if (error) throw error;
      return data as CryptoOption[];
    },
  });

  const { data: existingApp } = useQuery({
    queryKey: ["my_application", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase.from("store_applications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
      return data;
    },
    enabled: !!user?.id,
  });

  const { data: platformSettings } = useQuery({
    queryKey: ["platform_settings_onboard"],
    queryFn: async () => {
      const { data, error } = await supabase.from("platform_settings" as any).select("key, value").in("key", ["onboard_contact_telegram", "onboard_contact_message"]);
      if (error) throw error;
      const settings: Record<string, string> = {};
      (data as any[])?.forEach((s: any) => { settings[s.key] = s.value; });
      return settings;
    },
  });

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { setLogoFile(file); setLogoPreview(URL.createObjectURL(file)); }
  };

  const handleProofChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { setProofFile(file); setProofPreview(URL.createObjectURL(file)); }
  };

  const copyAddress = () => {
    if (selectedOption) {
      navigator.clipboard.writeText(selectedOption.wallet_address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const canProceedStep0 = isPlatformAdmin || (storeName.trim().length >= 2 && slug.trim().length >= 2);
  const canProceedStep1 = isPlatformAdmin || (selectedOption && txHash.trim().length >= 5);

  const handleSubmit = async () => {
    if (!user || (!isPlatformAdmin && !selectedOption)) return;
    setSubmitting(true);
    try {
      let logoUrl: string | undefined;
      if (logoFile) logoUrl = await uploadImage("store-assets", logoFile, `onboard/${user.id}/logo-${Date.now()}`);
      let proofUrl: string | undefined;
      if (proofFile) proofUrl = await uploadImage("store-assets", proofFile, `onboard/${user.id}/proof-${Date.now()}`);

      const { error } = await supabase.from("store_applications").insert({
        user_id: user.id,
        store_name: storeName.trim() || "New Store",
        slug: slug.trim() || `store-${Date.now()}`,
        bio: bio.trim() || null,
        contact_phone: contactWhatsapp.trim() || null,
        contact_telegram: contactTelegram.trim() || null,
        logo_url: logoUrl || null,
        payment_option_id: selectedOption?.id || null,
        payment_tx_hash: txHash.trim() || null,
        payment_proof_url: proofUrl || null,
      } as any);
      if (error) throw error;

      toast({ title: t("onboard.successSent") });
      setSubmitted(true);
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || adminLoading) return <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">{t("common.loading")}</div>;
  if (!user) return null;

  if (submitted) {
    const adminTelegram = platformSettings?.onboard_contact_telegram || "";
    const adminMessage = platformSettings?.onboard_contact_message || t("onboard.sendAmount");
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-50 glass border-b border-border/50">
          <div className="container flex items-center h-14 px-4">
            <button onClick={() => navigate("/")} className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
              <BackArrow className="w-5 h-5" />
              <span className="text-sm">{t("onboard.back")}</span>
            </button>
            <h1 className="text-lg font-bold font-display mx-4">{t("onboard.title")}</h1>
          </div>
        </header>
        <div className="container px-4 py-16 max-w-md mx-auto text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto">
            <CheckCircle className="w-10 h-10 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">{t("onboard.successTitle")}</h2>
          <p className="text-muted-foreground">{adminMessage}</p>
          {adminTelegram && (
            <a href={`https://t.me/${adminTelegram.replace("@", "")}`} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#2AABEE] hover:bg-[#2AABEE]/80 text-white font-bold py-3 px-6 rounded-xl transition-colors text-lg">
              <Send className="w-5 h-5" />
              {t("onboard.sendTelegram")}
            </a>
          )}
          <p className="text-xs text-muted-foreground">{t("onboard.successNote")}</p>
          <Link to="/" className="inline-block mt-4 text-primary hover:underline text-sm">{t("onboard.backToHome")}</Link>
        </div>
      </div>
    );
  }

  if (existingApp && existingApp.status === "pending") {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-50 glass border-b border-border/50">
          <div className="container flex items-center h-14 px-4">
            <button onClick={() => navigate("/")} className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
              <BackArrow className="w-5 h-5" />
              <span className="text-sm">{t("onboard.back")}</span>
            </button>
            <h1 className="text-lg font-bold font-display mx-4">{t("onboard.title")}</h1>
          </div>
        </header>
        <div className="container px-4 py-16 max-w-md mx-auto text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">{t("onboard.pendingTitle")}</h2>
          <p className="text-muted-foreground">{t("onboard.pendingDesc1")} <span className="text-primary font-bold">"{existingApp.store_name}"</span>{t("onboard.pendingDesc2")}</p>
          <p className="text-xs text-muted-foreground">{t("onboard.submittedOn")}{new Date(existingApp.created_at).toLocaleDateString(lang === "he" ? "he-IL" : "en-US")}</p>
          <Link to="/" className="inline-block mt-4 text-primary hover:underline text-sm">{t("onboard.backToHome")}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 glass border-b border-border/50">
        <div className="container flex items-center h-14 px-4">
          <button onClick={() => step > 0 ? setStep(s => s - 1) : navigate("/")} className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
            <BackArrow className="w-5 h-5" />
            <span className="text-sm">{step > 0 ? t("onboard.back") : t("onboard.cancel")}</span>
          </button>
          <h1 className="text-lg font-bold font-display mx-4">{t("onboard.title")}</h1>
        </div>
      </header>

      <div className="container px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-8">
          {STEPS.map((label, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${i <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                {i < step ? <CheckCircle className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-xs hidden sm:inline ${i <= step ? "text-foreground" : "text-muted-foreground"}`}>{label}</span>
              {i < STEPS.length - 1 && <div className={`w-8 sm:w-16 h-0.5 ${i < step ? "bg-primary" : "bg-muted"}`} />}
            </div>
          ))}
        </div>
      </div>

      <div className="container px-4 max-w-lg mx-auto pb-12">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div key="step0" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="space-y-5">
              <div className="text-center mb-6">
                <Store className="w-12 h-12 text-primary mx-auto mb-3" />
                <h2 className="text-2xl font-bold text-foreground">{t("onboard.storeDetails")}</h2>
                <p className="text-sm text-muted-foreground mt-1">{t("onboard.tellUs")}</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">{t("onboard.storeName")}</label>
                  <Input value={storeName} onChange={e => setStoreName(e.target.value)} placeholder={t("onboard.storeNamePlaceholder")} className="h-12 bg-surface border-border/50 rounded-xl" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">{t("onboard.slugLabel")}</label>
                  <div className="relative">
                    <Input value={slug} onChange={e => setSlug(e.target.value.replace(/[^a-zA-Z0-9-]/g, ""))} placeholder="my-store" className="h-12 bg-surface border-border/50 rounded-xl pl-32" dir="ltr" />
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">/store/{slug || "..."}</span>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">{t("onboard.descriptionLabel")}</label>
                  <Textarea value={bio} onChange={e => setBio(e.target.value)} placeholder={t("onboard.descriptionPlaceholder")} className="bg-surface border-border/50 rounded-xl min-h-[80px]" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">{t("onboard.telegramLabel")}</label>
                  <Input value={contactTelegram} onChange={e => setContactTelegram(e.target.value)} placeholder="@username" className="h-12 bg-surface border-border/50 rounded-xl" dir="ltr" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">{t("onboard.whatsappLabel")}</label>
                  <Input value={contactWhatsapp} onChange={e => setContactWhatsapp(e.target.value)} placeholder="+972501234567" className="h-12 bg-surface border-border/50 rounded-xl" dir="ltr" type="tel" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">{t("onboard.logoLabel")}</label>
                  <label className="flex items-center gap-3 cursor-pointer bg-surface border border-dashed border-border rounded-xl p-4 hover:border-primary/50 transition-colors">
                    {logoPreview ? (
                      <img src={logoPreview} className="w-14 h-14 rounded-xl object-cover" alt="" />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-muted flex items-center justify-center"><Upload className="w-5 h-5 text-muted-foreground" /></div>
                    )}
                    <span className="text-sm text-muted-foreground">{logoFile ? logoFile.name : t("onboard.logoUpload")}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
                  </label>
                </div>
              </div>

              <Button onClick={() => setStep(1)} disabled={!canProceedStep0} className="w-full h-12 rounded-xl text-base font-bold mt-4">
                {t("onboard.continueToPayment")}
                <ForwardArrow className="w-4 h-4 mx-2" />
              </Button>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="space-y-5">
              <div className="text-center mb-6">
                <CreditCard className="w-12 h-12 text-primary mx-auto mb-3" />
                <h2 className="text-2xl font-bold text-foreground">{t("onboard.cryptoPayment")}</h2>
                <p className="text-sm text-muted-foreground mt-1">{t("onboard.selectCoin")}</p>
              </div>

              {cryptoOptions.length === 0 ? (
                <div className="bg-surface rounded-xl p-6 text-center">
                  <p className="text-muted-foreground">{t("onboard.noPayment")}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="text-sm font-medium text-foreground block">{t("onboard.selectCoinLabel")}</label>
                  {cryptoOptions.map(opt => (
                    <button key={opt.id} onClick={() => setSelectedOption(opt)}
                      className={`w-full text-start p-4 rounded-xl border transition-all ${selectedOption?.id === opt.id ? "border-primary bg-primary/10" : "border-border/50 bg-surface hover:border-primary/30"}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-bold text-foreground">{opt.coin_name}</span>
                          <span className="text-xs text-muted-foreground mx-2">({opt.network})</span>
                        </div>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedOption?.id === opt.id ? "border-primary bg-primary" : "border-muted-foreground"}`}>
                          {selectedOption?.id === opt.id && <div className="w-2 h-2 rounded-full bg-primary-foreground" />}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {selectedOption && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                  <div className="bg-surface rounded-xl p-4 space-y-3">
                    <label className="text-sm font-medium text-foreground block">{t("onboard.walletAddress")} ({selectedOption.coin_name} - {selectedOption.network}):</label>
                    <div className="flex items-center gap-2 bg-muted rounded-lg p-3">
                      <code className="text-xs text-foreground flex-1 break-all font-mono" dir="ltr">{selectedOption.wallet_address}</code>
                      <button onClick={copyAddress} className="shrink-0 text-primary hover:text-primary/80 transition-colors">
                        {copied ? <CheckCircle className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5" />}
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground">{t("onboard.sendAmount")}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-foreground mb-1 block">{t("onboard.txHash")}</label>
                    <Input value={txHash} onChange={e => setTxHash(e.target.value)} placeholder="0x..." className="h-12 bg-surface border-border/50 rounded-xl font-mono text-xs" dir="ltr" />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-foreground mb-1 block">{t("onboard.proofLabel")}</label>
                    <label className="flex items-center gap-3 cursor-pointer bg-surface border border-dashed border-border rounded-xl p-4 hover:border-primary/50 transition-colors">
                      {proofPreview ? (
                        <img src={proofPreview} className="w-14 h-14 rounded-xl object-cover" alt="" />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-muted flex items-center justify-center"><Upload className="w-5 h-5 text-muted-foreground" /></div>
                      )}
                      <span className="text-sm text-muted-foreground">{proofFile ? proofFile.name : t("onboard.proofUpload")}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleProofChange} />
                    </label>
                  </div>
                </motion.div>
              )}

              <Button onClick={() => setStep(2)} disabled={!canProceedStep1} className="w-full h-12 rounded-xl text-base font-bold mt-4">
                {t("onboard.summaryAndSubmit")}
                <ForwardArrow className="w-4 h-4 mx-2" />
              </Button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="space-y-5">
              <div className="text-center mb-6">
                <CheckCircle className="w-12 h-12 text-primary mx-auto mb-3" />
                <h2 className="text-2xl font-bold text-foreground">{t("onboard.summaryTitle")}</h2>
                <p className="text-sm text-muted-foreground mt-1">{t("onboard.checkDetails")}</p>
              </div>

              <div className="bg-surface rounded-xl p-4 space-y-3">
                <h3 className="font-bold text-foreground text-sm">{t("onboard.storeDetailsSection")}</h3>
                <div className="flex justify-between text-sm"><span className="text-muted-foreground">{t("onboard.name")}</span><span className="text-foreground">{storeName}</span></div>
                <div className="flex justify-between text-sm"><span className="text-muted-foreground">{t("onboard.address")}</span><span className="text-foreground font-mono" dir="ltr">/store/{slug}</span></div>
                {bio && <div className="flex justify-between text-sm"><span className="text-muted-foreground">{t("onboard.description")}</span><span className="text-foreground truncate max-w-[200px]">{bio}</span></div>}
                {contactTelegram && <div className="flex justify-between text-sm"><span className="text-muted-foreground">{t("onboard.telegram")}</span><span className="text-foreground" dir="ltr">{contactTelegram}</span></div>}
                {contactWhatsapp && <div className="flex justify-between text-sm"><span className="text-muted-foreground">{t("onboard.whatsapp")}</span><span className="text-foreground" dir="ltr">{contactWhatsapp}</span></div>}
              </div>

              <div className="bg-surface rounded-xl p-4 space-y-3">
                <h3 className="font-bold text-foreground text-sm">{t("onboard.paymentDetails")}</h3>
                <div className="flex justify-between text-sm"><span className="text-muted-foreground">{t("onboard.coin")}</span><span className="text-foreground">{selectedOption?.coin_name} ({selectedOption?.network})</span></div>
                <div className="flex justify-between text-sm"><span className="text-muted-foreground">TX Hash</span><span className="text-foreground font-mono text-xs truncate max-w-[200px]" dir="ltr">{txHash}</span></div>
                {proofPreview && <div className="text-sm"><span className="text-muted-foreground">{t("onboard.proofImage")}</span><img src={proofPreview} className="mt-2 w-full rounded-lg max-h-40 object-cover" alt="" /></div>}
              </div>

              <Button onClick={handleSubmit} disabled={submitting} className="w-full h-12 rounded-xl text-base font-bold mt-4">
                {submitting ? (
                  <><Loader2 className="w-4 h-4 animate-spin mx-2" />{t("onboard.submitting")}</>
                ) : t("onboard.submitApplication")}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Onboard;
