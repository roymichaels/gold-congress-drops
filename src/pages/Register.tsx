import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const Register = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (username.length < 3) {
      toast({ title: "שגיאה", description: "שם משתמש חייב להכיל לפחות 3 תווים", variant: "destructive" });
      return;
    }
    if (/[^a-zA-Z0-9_.]/.test(username)) {
      toast({ title: "שגיאה", description: "שם משתמש יכול להכיל רק אותיות באנגלית, מספרים, נקודה וקו תחתון", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const email = `${username.toLowerCase().trim()}@underground.app`;
      await signUp(email, password, displayName || username);
      toast({ title: "נרשמת בהצלחה!", description: "ברוך הבא לאנדרגראונד" });
      navigate("/");
    } catch (error: any) {
      toast({ title: "שגיאה", description: error.message?.includes("already") ? "שם משתמש כבר קיים" : error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="flex items-center h-14 px-4 border-b border-border/50">
        <Link to="/" className="text-muted-foreground hover:text-foreground">
          <ArrowRight className="w-6 h-6" />
        </Link>
        <h1 className="flex-1 text-center font-bold font-display text-gradient-blue">אנדרגראונד</h1>
        <div className="w-6" />
      </header>

      <div className="flex-1 flex items-center justify-center px-4">
        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
          <h2 className="text-2xl font-bold text-center mb-8">הרשמה</h2>
          <Input
            placeholder="שם משתמש (באנגלית)"
            value={username}
            onChange={e => setUsername(e.target.value)}
            className="h-12 bg-surface border-border/50 rounded-xl"
            required
            dir="ltr"
            autoComplete="username"
          />
          <Input
            placeholder="שם תצוגה (עברית/אנגלית)"
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            className="h-12 bg-surface border-border/50 rounded-xl"
          />
          <Input
            placeholder="טלפון (אופציונלי)"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            className="h-12 bg-surface border-border/50 rounded-xl"
            dir="ltr"
            type="tel"
          />
          <Input
            type="password"
            placeholder="סיסמה (לפחות 6 תווים)"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="h-12 bg-surface border-border/50 rounded-xl"
            required
            minLength={6}
            dir="ltr"
            autoComplete="new-password"
          />
          <Button type="submit" className="w-full h-12 rounded-xl text-base font-bold" disabled={loading}>
            {loading ? "נרשם..." : "צור חשבון"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            כבר יש לך חשבון?{" "}
            <Link to="/login" className="text-primary hover:underline">התחברות</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Register;
