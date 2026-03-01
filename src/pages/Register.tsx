import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowLeft, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { usernameSchema, passwordSchema, displayNameSchema, phoneSchema, getPasswordStrength } from "@/lib/validation";

const Register = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { signUp } = useAuth();
  const { t, lang, isRTL } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;
  const strength = getPasswordStrength(password);

  const strengthLabels = [
    t("validation.passwordWeak"),
    t("validation.passwordFair"),
    t("validation.passwordMedium"),
    t("validation.passwordStrong"),
    t("validation.passwordVeryStrong"),
  ];

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    const uRes = usernameSchema.safeParse(username);
    if (!uRes.success) errs.username = uRes.error.errors[0].message;
    const pRes = passwordSchema.safeParse(password);
    if (!pRes.success) errs.password = pRes.error.errors[0].message;
    const dRes = displayNameSchema.safeParse(displayName);
    if (!dRes.success) errs.displayName = dRes.error.errors[0].message;
    const phRes = phoneSchema.safeParse(phone);
    if (!phRes.success) errs.phone = phRes.error.errors[0].message;
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const email = `${username.toLowerCase().trim()}@underground.app`;
      await signUp(email, password, displayName || username);
      toast({ title: t("register.success"), description: t("register.welcome") });
      navigate("/");
    } catch (error: any) {
      toast({ title: t("common.error"), description: error.message?.includes("already") ? t("register.usernameExists") : t("register.errorGeneric"), variant: "destructive" });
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
            <Shield className="w-10 h-10 text-primary mx-auto mb-2" />
            <h2 className="text-2xl font-bold">{t("register.title")}</h2>
          </div>

          <div>
            <Input placeholder={t("register.username")} value={username}
              onChange={e => { setUsername(e.target.value); setErrors(prev => ({ ...prev, username: "" })); }}
              className={`h-12 bg-surface border-border/50 rounded-xl ${errors.username ? "border-destructive" : ""}`}
              required dir="ltr" autoComplete="username" maxLength={30} />
            {errors.username && <p className="text-xs text-destructive mt-1">{errors.username}</p>}
          </div>

          <div>
            <Input placeholder={t("register.displayName")} value={displayName}
              onChange={e => { setDisplayName(e.target.value); setErrors(prev => ({ ...prev, displayName: "" })); }}
              className="h-12 bg-surface border-border/50 rounded-xl" maxLength={50} />
            {errors.displayName && <p className="text-xs text-destructive mt-1">{errors.displayName}</p>}
          </div>

          <div>
            <Input placeholder={t("register.phone")} value={phone}
              onChange={e => { setPhone(e.target.value); setErrors(prev => ({ ...prev, phone: "" })); }}
              className="h-12 bg-surface border-border/50 rounded-xl" dir="ltr" type="tel" maxLength={20} />
            {errors.phone && <p className="text-xs text-destructive mt-1">{errors.phone}</p>}
          </div>

          <div>
            <Input type="password" placeholder={t("register.password")} value={password}
              onChange={e => { setPassword(e.target.value); setErrors(prev => ({ ...prev, password: "" })); }}
              className={`h-12 bg-surface border-border/50 rounded-xl ${errors.password ? "border-destructive" : ""}`}
              required dir="ltr" autoComplete="new-password" maxLength={128} />
            {password && (
              <div className="mt-2 space-y-1">
                <div className="flex gap-1">
                  {[0, 1, 2, 3].map(i => (
                    <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < strength.score ? strength.color : "bg-muted"}`} />
                  ))}
                </div>
                <p className={`text-xs ${strength.score >= 3 ? "text-green-400" : strength.score >= 2 ? "text-yellow-400" : "text-destructive"}`}>
                  {t("register.passwordStrength")} {strengthLabels[strength.score]}
                </p>
              </div>
            )}
            {errors.password && <p className="text-xs text-destructive mt-1">{errors.password}</p>}
          </div>

          <Button type="submit" className="w-full h-12 rounded-xl text-base font-bold" disabled={loading}>
            {loading ? t("register.loading") : t("register.submit")}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            {t("register.hasAccount")}{" "}
            <Link to="/login" className="text-primary hover:underline">{t("nav.login")}</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Register;
