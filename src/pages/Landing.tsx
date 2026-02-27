import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useStores } from "@/hooks/useStoreData";
import { useAuth } from "@/contexts/AuthContext";
import congressLogo from "@/assets/congress-logo-1.jpg";

const Landing = () => {
  const { data: stores, isLoading } = useStores();
  const { user, signOut } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  const username = user?.email?.replace("@underground.app", "") ?? "";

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
          <h1 className="text-lg font-bold font-display text-gradient-blue">אנדרגראונד</h1>
          <div className="flex gap-2 items-center">
            {user ? (
              <>
                <span className="text-sm text-muted-foreground">{username}</span>
                <button onClick={() => signOut()} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  יציאה
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors">התחברות</Link>
                <Link to="/register" className="text-sm bg-primary text-primary-foreground px-4 py-1.5 rounded-lg hover:bg-primary/90 transition-colors">הרשמה</Link>
              </>
            )}
          </div>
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

      {/* Featured Stores */}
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
        ) : searchQuery ? (
          <div className="py-12 text-center text-muted-foreground">
            <p>לא נמצאו חנויות עבור "{searchQuery}"</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <Link to="/store/congress" className="block group">
                <div className="aspect-square bg-surface rounded-xl overflow-hidden border border-border/50 hover:border-gold/50 transition-all hover:glow-gold">
                  <img src={congressLogo} alt="הקונגרס" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                </div>
                <p className="mt-2 text-sm font-medium text-center text-gradient-gold">הקונגרס</p>
              </Link>
            </motion.div>
          </div>
        )}
      </section>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 inset-x-0 z-50 glass border-t border-border/50">
        <div className="flex items-center justify-around h-14 max-w-md mx-auto">
          <Link to="/" className="flex flex-col items-center gap-0.5 text-primary">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
            <span className="text-[10px]">בית</span>
          </Link>
          <button onClick={() => document.querySelector<HTMLInputElement>('input[placeholder]')?.focus()} className="flex flex-col items-center gap-0.5 text-muted-foreground hover:text-foreground">
            <Search className="w-6 h-6" />
            <span className="text-[10px]">חיפוש</span>
          </button>
          <Link to={user ? "/" : "/login"} className="flex flex-col items-center gap-0.5 text-muted-foreground hover:text-foreground">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <span className="text-[10px]">{user ? username : "חשבון"}</span>
          </Link>
        </div>
      </nav>
    </div>
  );
};

export default Landing;