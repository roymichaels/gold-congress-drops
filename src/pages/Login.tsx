import { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowLeft, Lock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 60_000;

const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const attemptsRef = useRef(0);
  const lockoutUntilRef = useRef(0);
  const { signIn } = useAuth();
  const { t, isRTL } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (Date.now() < lockoutUntilRef.current) {
      const secsLeft = Math.ceil((lockoutUntilRef.current - Date.now()) / 1000);
      toast({ title: t("login.blocked"), description: `${t("login.tryAgain")} ${secsLeft} ${t("login.seconds")}`, variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const email = `${username.toLowerCase().trim()}@underground.app`;
      await signIn(email, password);
      attemptsRef.current = 0;
      navigate("/");
    } catch {
      attemptsRef.current++;
      if (attemptsRef.current >= MAX_ATTEMPTS) {
        lockoutUntilRef.current = Date.now() + LOCKOUT_MS;
        attemptsRef.current = 0;
        toast({ title: t("login.tooMany"), description: t("login.tooManyDesc"), variant: "destructive" });
      } else {
        toast({ title: t("login.error"), description: t("login.errorDesc"), variant: "destructive" });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="flex items-center h-14 px-4 border-b border-border/50">
        <Link to="/" className="text-muted-foreground hover:text-foreground">
          <BackArrow className="w-6 h-6" />
        </Link>
        <h1 className="flex-1 text-center font-bold font-display text-gradient-blue">{t("landing.title")}</h1>
        <div className="w-6" />
      </header>

      <div className="flex-1 flex items-center justify-center px-4">
        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
          <div className="text-center mb-6">
            <Lock className="w-10 h-10 text-primary mx-auto mb-2" />
            <h2 className="text-2xl font-bold">{t("login.title")}</h2>
          </div>
          <Input
            placeholder={t("login.username")}
            value={username}
            onChange={e => setUsername(e.target.value)}
            className="h-12 bg-surface border-border/50 rounded-xl"
            required
            autoComplete="username"
            maxLength={30}
          />
          <Input
            type="password"
            placeholder={t("login.password")}
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="h-12 bg-surface border-border/50 rounded-xl"
            required
            dir="ltr"
            autoComplete="current-password"
            maxLength={128}
          />
          <Button type="submit" className="w-full h-12 rounded-xl text-base font-bold" disabled={loading}>
            {loading ? t("login.loading") : t("login.submit")}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {t("login.noAccount")}{" "}
            <Link to="/register" className="text-primary hover:underline">{t("nav.register")}</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Login;
