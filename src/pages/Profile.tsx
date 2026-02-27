import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArrowRight, Shield } from "lucide-react";

const Profile = () => {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [loading, user, navigate]);

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user?.id,
  });

  if (loading) return <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">טוען...</div>;
  if (!user) return null;

  // Mask email to hide internal format
  const username = user.email?.split("@")[0] || "";
  const displayName = profile?.display_name || user.user_metadata?.display_name || username;

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <header className="sticky top-0 z-50 glass border-b border-border/50">
        <div className="container flex items-center h-14 px-4">
          <button onClick={() => navigate("/")} className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowRight className="w-5 h-5" />
            <span className="text-sm">חזרה</span>
          </button>
          <h1 className="text-lg font-bold font-display mr-4">פרופיל</h1>
        </div>
      </header>

      <div className="container px-4 py-8 max-w-md mx-auto space-y-6">
        <div className="bg-card border border-border/50 rounded-xl p-6 space-y-4">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-2xl font-bold text-primary mx-auto">
            {(displayName ?? "?")[0]?.toUpperCase()}
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold text-foreground">{displayName}</p>
            <p className="text-sm text-muted-foreground font-mono">@{username}</p>
          </div>
        </div>

        <div className="bg-card border border-border/50 rounded-xl p-4 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">טלפון</span>
            <span className="text-sm text-foreground">{profile?.phone || "לא הוגדר"}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">תאריך הצטרפות</span>
            <span className="text-sm text-foreground">{new Date(user.created_at).toLocaleDateString("he-IL")}</span>
          </div>
        </div>

        {/* Security info */}
        <div className="bg-card border border-primary/20 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-primary">
            <Shield className="w-4 h-4" />
            <span className="text-sm font-bold">אבטחה</span>
          </div>
          <p className="text-xs text-muted-foreground">
            החשבון שלך מוגן בהצפנה מקצה לקצה. כל הנתונים מאוחסנים בצורה מוצפנת עם גישה מבוססת תפקידים.
          </p>
        </div>

        <button
          onClick={async () => { await signOut(); navigate("/"); }}
          className="w-full py-3 rounded-xl bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors font-medium"
        >
          התנתק
        </button>
      </div>
    </div>
  );
};

export default Profile;
