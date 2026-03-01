import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, User, LogOut, Shield, Plus, Lock, Radio, Fingerprint, Eye, Store, Globe } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const Landing = () => {
  const { user, signOut } = useAuth();
  const { t, lang, setLang } = useLanguage();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [glitchText, setGlitchText] = useState("אנדרגראונד");
  const [scanLine, setScanLine] = useState(0);

  const displayName = user?.user_metadata?.display_name || user?.email?.split("@")[0] || "";

  const { data: isPlatformAdmin = false } = useQuery({
    queryKey: ["user_role", "platform_admin", user?.id],
    queryFn: async () => {
      if (!user?.id) return false;
      const { data } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      return data === true;
    },
    enabled: !!user?.id,
  });

  const { data: adminStores = [] } = useQuery({
    queryKey: ["admin_stores", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data: roles } = await supabase
        .from("user_roles")
        .select("store_id")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .not("store_id", "is", null);
      if (!roles?.length) return [];
      const storeIds = roles.map(r => r.store_id).filter(Boolean) as string[];
      const { data: storeData } = await supabase.from("stores").select("id, name, slug").in("id", storeIds);
      return storeData ?? [];
    },
    enabled: !!user?.id,
  });

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Glitch effect
  useEffect(() => {
    const chars = "אבגדהוזחטיכלמנסעפצקרשתABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%";
    const original = lang === "he" ? "אנדרגראונד" : "UNDERGROUND";
    let interval: ReturnType<typeof setInterval>;
    const trigger = () => {
      let iterations = 0;
      interval = setInterval(() => {
        setGlitchText(
          original.split("").map((char, i) => (i < iterations ? char : chars[Math.floor(Math.random() * chars.length)])).join("")
        );
        iterations += 1 / 2;
        if (iterations > original.length) {
          clearInterval(interval);
          setGlitchText(original);
        }
      }, 40);
    };
    trigger();
    const loop = setInterval(trigger, 8000);
    return () => { clearInterval(interval); clearInterval(loop); };
  }, [lang]);

  // Scan line
  useEffect(() => {
    const anim = setInterval(() => setScanLine(p => (p >= 100 ? 0 : p + 0.5)), 30);
    return () => clearInterval(anim);
  }, []);

  return (
    <div className="min-h-screen bg-background overflow-hidden relative">
      {/* CRT scan line */}
      <div className="pointer-events-none fixed inset-0 z-[100]" style={{ background: `linear-gradient(transparent ${scanLine}%, hsl(var(--primary) / 0.03) ${scanLine + 0.5}%, transparent ${scanLine + 1}%)` }} />
      {/* CRT noise overlay */}
      <div className="pointer-events-none fixed inset-0 z-[99] opacity-[0.015]" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")" }} />
      {/* Vignette */}
      <div className="pointer-events-none fixed inset-0 z-[98]" style={{ background: "radial-gradient(ellipse at center, transparent 50%, hsl(var(--background)) 100%)" }} />

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/30" style={{ background: "hsl(var(--background) / 0.85)", backdropFilter: "blur(16px)" }}>
        <div className="container flex items-center justify-between h-14 px-4">
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(o => !o)}
              className="flex items-center gap-2 font-bold font-display text-foreground hover:text-primary transition-colors"
            >
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm tracking-widest uppercase font-mono">UNDERGROUND</span>
              <ChevronDown className={`w-3 h-3 text-muted-foreground transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute top-full right-0 mt-2 w-60 bg-card border border-border/50 rounded-xl shadow-2xl overflow-hidden z-50"
                >
                  {/* Language switch */}
                  <button
                    onClick={() => { setLang(lang === "he" ? "en" : "he"); }}
                    className="flex items-center gap-3 px-4 py-3 w-full hover:bg-secondary/50 transition-colors border-b border-border/30"
                  >
                    <Globe className="w-4 h-4 text-primary" />
                    <span className="text-sm text-foreground">{t("nav.language")}</span>
                  </button>

                  {user ? (
                    <>
                      <Link to="/profile" onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors border-b border-border/30">
                        <User className="w-4 h-4 text-primary" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{displayName}</p>
                          <p className="text-xs text-muted-foreground">{t("nav.myProfile")}</p>
                        </div>
                      </Link>
                      {adminStores.map(store => (
                        <Link key={store.id} to={`/store/${store.slug}`} onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors border-b border-border/30">
                          <Store className="w-4 h-4 text-primary" />
                          <span className="text-sm text-foreground">{store.name}</span>
                        </Link>
                      ))}
                      <Link to="/onboard" onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors border-b border-border/30">
                        <Plus className="w-4 h-4 text-primary" />
                        <span className="text-sm text-foreground">{t("nav.openNewStore")}</span>
                      </Link>
                      {isPlatformAdmin && (
                        <Link to="/admin/applications" onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors border-b border-border/30">
                          <Shield className="w-4 h-4 text-accent" />
                          <span className="text-sm text-foreground">{t("nav.adminPanel")}</span>
                        </Link>
                      )}
                      <button onClick={async () => { setDropdownOpen(false); await signOut(); }}
                        className="flex items-center gap-3 px-4 py-3 w-full hover:bg-destructive/10 transition-colors text-destructive">
                        <LogOut className="w-4 h-4" />
                        <span className="text-sm">{t("nav.logout")}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <Link to="/login" onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors border-b border-border/30">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm text-foreground">{t("nav.login")}</span>
                      </Link>
                      <Link to="/register" onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors">
                        <User className="w-4 h-4 text-primary" />
                        <span className="text-sm text-primary font-medium">{t("nav.register")}</span>
                      </Link>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {!user && (
            <div className="flex gap-3 items-center">
              <Link to="/login" className="text-xs text-muted-foreground hover:text-foreground transition-colors font-mono tracking-wide">LOGIN</Link>
              <Link to="/register" className="text-xs bg-primary/10 text-primary border border-primary/30 px-4 py-1.5 rounded-lg hover:bg-primary/20 transition-colors font-mono tracking-wide">REGISTER</Link>
            </div>
          )}
        </div>
      </header>

      {/* Hero */}
      <section className="relative flex flex-col items-center justify-center min-h-[85vh] px-4">
        {/* Grid background */}
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: "linear-gradient(hsl(var(--primary)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary)) 1px, transparent 1px)",
          backgroundSize: "60px 60px"
        }} />

        {/* Radial glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, hsl(var(--primary)) 0%, transparent 70%)" }} />

        {/* Animated circles */}
        <motion.div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full border border-primary/10"
          animate={{ scale: [1, 1.5, 1], opacity: [0.1, 0.05, 0.1] }} transition={{ duration: 6, repeat: Infinity }} />
        <motion.div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full border border-primary/5"
          animate={{ scale: [1.2, 1, 1.2], opacity: [0.05, 0.1, 0.05] }} transition={{ duration: 8, repeat: Infinity }} />

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
          className="relative z-10 text-center max-w-2xl mx-auto"
        >
          {/* Status indicator */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex items-center justify-center gap-2 mb-8"
          >
            <div className="flex items-center gap-2 bg-card/60 border border-border/30 rounded-full px-4 py-1.5 backdrop-blur-sm">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] font-mono text-muted-foreground tracking-[0.3em] uppercase">NETWORK ACTIVE • ENCRYPTED</span>
            </div>
          </motion.div>

          {/* Main title */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8 }}>
            <h1 className="text-6xl md:text-8xl font-black font-display mb-2 text-gradient-blue leading-tight" style={{ letterSpacing: "-0.02em" }}>
              {glitchText}
            </h1>
            <div className="h-[1px] w-32 mx-auto bg-gradient-to-r from-transparent via-primary/50 to-transparent my-6" />
          </motion.div>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="text-base md:text-lg text-muted-foreground mb-10 font-mono leading-relaxed"
          >
            <span className="text-primary">{">"}</span> {t("landing.subtitle1")}
            <br />
            <span className="text-primary">{">"}</span> {t("landing.subtitle2")}
          </motion.p>

          {/* Feature cards */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.1 }}
            className="grid grid-cols-3 gap-3 max-w-md mx-auto mb-10"
          >
            {[
              { icon: Lock, label: t("landing.encrypted"), sub: "END-TO-END" },
              { icon: Eye, label: t("landing.anonymous"), sub: "NO TRACE" },
              { icon: Fingerprint, label: t("landing.secure"), sub: "VERIFIED" },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2 + i * 0.15 }}
                className="bg-card/40 border border-border/30 rounded-xl p-4 backdrop-blur-sm hover:border-primary/30 transition-all group"
              >
                <item.icon className="w-6 h-6 text-primary mx-auto mb-2 group-hover:scale-110 transition-transform" />
                <p className="text-sm font-bold text-foreground">{item.label}</p>
                <p className="text-[9px] font-mono text-muted-foreground tracking-widest mt-1">{item.sub}</p>
              </motion.div>
            ))}
          </motion.div>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.5 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-3"
          >
            <Link
              to="/onboard"
              className="group relative inline-flex items-center gap-2 bg-primary text-primary-foreground px-8 py-3 rounded-xl font-bold text-sm hover:bg-primary/90 transition-all overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              <Radio className="w-4 h-4" />
              <span>{t("landing.openStore")}</span>
            </Link>
            {!user && (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 border border-border/50 text-muted-foreground px-8 py-3 rounded-xl font-mono text-xs hover:border-primary/30 hover:text-foreground transition-all tracking-wide"
              >
                ACCESS PORTAL →
              </Link>
            )}
          </motion.div>
        </motion.div>
      </section>

      {/* How it works section */}
      <section className="relative py-24 px-4">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/[0.02] to-transparent" />
        <div className="container max-w-3xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <p className="text-[10px] font-mono text-primary tracking-[0.4em] uppercase mb-3">PROTOCOL</p>
            <h2 className="text-3xl md:text-4xl font-black font-display text-foreground">{t("landing.howItWorks")}</h2>
          </motion.div>

          <div className="space-y-0">
            {[
              { step: "01", title: t("landing.step1Title"), desc: t("landing.step1Desc"), icon: Plus },
              { step: "02", title: t("landing.step2Title"), desc: t("landing.step2Desc"), icon: Lock },
              { step: "03", title: t("landing.step3Title"), desc: t("landing.step3Desc"), icon: Radio },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="flex gap-6 items-start py-8 border-b border-border/20 last:border-0"
              >
                <div className="shrink-0 w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <span className="text-xs font-mono text-primary font-bold">{item.step}</span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground mb-1">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/20 py-8 px-4">
        <div className="container text-center">
          <p className="text-[10px] font-mono text-muted-foreground/40 tracking-widest">
            UNDERGROUND NETWORK © {new Date().getFullYear()} • ALL CHANNELS ENCRYPTED
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
