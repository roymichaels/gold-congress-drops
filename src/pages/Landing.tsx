import { useState, useMemo, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, ChevronDown, User, LogOut, Shield, Plus, FileText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useStores } from "@/hooks/useStoreData";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const Landing = () => {
  const { data: stores, isLoading } = useStores();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const displayName = user?.user_metadata?.display_name || user?.email?.split("@")[0] || "";

  // Check if user is platform admin
  const { data: isPlatformAdmin = false } = useQuery({
    queryKey: ["user_role", "platform_admin", user?.id],
    queryFn: async () => {
      if (!user?.id) return false;
      const { data } = await supabase.rpc("has_role", {
        _user_id: user.id,
        _role: "admin",
      });
      return data === true;
    },
    enabled: !!user?.id,
  });

  // Get stores user is admin of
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
      const { data: storeData } = await supabase
        .from("stores")
        .select("id, name, slug")
        .in("id", storeIds);
      return storeData ?? [];
    },
    enabled: !!user?.id,
  });

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filteredStores = useMemo(() => {
    if (!stores) return [];
    if (!searchQuery.trim()) return stores;
    const q = searchQuery.trim().toLowerCase();
    return stores.filter(s =>
      s.name.toLowerCase().includes(q) ||
      s.slug.toLowerCase().includes(q) ||
      (s.bio ?? "").toLowerCase().includes(q)
    );
  }, [stores, searchQuery]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-border/50">
        <div className="container flex items-center justify-between h-14 px-4">
          {/* App name dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(o => !o)}
              className="flex items-center gap-1 text-lg font-bold font-display text-gradient-blue hover:opacity-80 transition-opacity"
            >
              אנדרגראונד
              <ChevronDown className={`w-4 h-4 text-primary transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
            </button>

            {dropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="absolute top-full right-0 mt-2 w-56 bg-card border border-border/50 rounded-xl shadow-xl overflow-hidden z-50"
              >
                {user ? (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors border-b border-border/30"
                    >
                      <User className="w-4 h-4 text-primary" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{displayName}</p>
                        <p className="text-xs text-muted-foreground">הפרופיל שלי</p>
                      </div>
                    </Link>

                    {/* Admin store links */}
                    {adminStores.map(store => (
                      <Link
                        key={store.id}
                        to={`/store/${store.slug}/admin`}
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors border-b border-border/30"
                      >
                        <Shield className="w-4 h-4 text-accent" />
                        <span className="text-sm text-foreground">ניהול {store.name}</span>
                      </Link>
                    ))}

                    {/* Onboard link */}
                    <Link
                      to="/onboard"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors border-b border-border/30"
                    >
                      <Plus className="w-4 h-4 text-primary" />
                      <span className="text-sm text-foreground">פתח חנות חדשה</span>
                    </Link>

                    {isPlatformAdmin && (
                      <Link
                        to="/admin/applications"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors border-b border-border/30"
                      >
                        <FileText className="w-4 h-4 text-accent" />
                        <span className="text-sm text-foreground">ניהול בקשות חנויות</span>
                      </Link>
                    )}

                    <button
                      onClick={async () => {
                        setDropdownOpen(false);
                        await signOut();
                      }}
                      className="flex items-center gap-3 px-4 py-3 w-full hover:bg-destructive/10 transition-colors text-destructive"
                    >
                      <LogOut className="w-4 h-4" />
                      <span className="text-sm">יציאה</span>
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors border-b border-border/30"
                    >
                      <User className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm text-foreground">התחברות</span>
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors"
                    >
                      <User className="w-4 h-4 text-primary" />
                      <span className="text-sm text-primary font-medium">הרשמה</span>
                    </Link>
                  </>
                )}
              </motion.div>
            )}
          </div>

          {/* Right side - login/register for guests */}
          {!user && (
            <div className="flex gap-2 items-center">
              <Link to="/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors">התחברות</Link>
              <Link to="/register" className="text-sm bg-primary text-primary-foreground px-4 py-1.5 rounded-lg hover:bg-primary/90 transition-colors">הרשמה</Link>
            </div>
          )}
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden py-20 px-4">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent" />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="container text-center relative z-10">
          <h2 className="text-5xl md:text-7xl font-black font-display mb-4 text-gradient-blue">אנדרגראונד</h2>
          <p className="text-lg text-muted-foreground mb-8 max-w-md mx-auto">הפלטפורמה המובילה. גלה חנויות, מוצרים ומבצעים במקום אחד.</p>
          <div className="relative max-w-md mx-auto">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="חפש חנויות..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pr-10 h-12 bg-surface border-border/50 text-foreground placeholder:text-muted-foreground rounded-xl"
            />
          </div>
        </motion.div>
      </section>

      {/* Stores */}
      <section className="container px-4 pb-20">
        <h3 className="text-xl font-bold mb-6 text-foreground">
          {searchQuery ? `תוצאות חיפוש` : "חנויות מובילות"}
        </h3>
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">{[1,2,3].map(i => <div key={i} className="aspect-square bg-surface rounded-xl animate-pulse" />)}</div>
        ) : filteredStores.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {filteredStores.map((store, index) => (
              <motion.div key={store.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}>
                <Link to={`/store/${store.slug}`} className="block group">
                  <div className="aspect-square bg-surface rounded-xl overflow-hidden border border-border/50 hover:border-primary/50 transition-all hover:glow-blue">
                    {store.logo_url ? (
                      <img src={store.logo_url} alt={store.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-muted-foreground">{store.name[0]}</div>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-medium text-center text-foreground">{store.name}</p>
                </Link>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center text-muted-foreground">
            <p>{searchQuery ? `לא נמצאו חנויות עבור "${searchQuery}"` : "אין חנויות עדיין"}</p>
          </div>
        )}
      </section>
    </div>
  );
};

export default Landing;
