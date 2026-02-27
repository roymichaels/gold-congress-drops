import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Username is converted to email format internally
      const email = `${username.toLowerCase().trim()}@underground.app`;
      await signIn(email, password);
      navigate("/");
    } catch (error: any) {
      toast({ title: "שגיאה", description: "שם משתמש או סיסמה שגויים", variant: "destructive" });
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
          <h2 className="text-2xl font-bold text-center mb-8">התחברות</h2>
          <Input
            placeholder="שם משתמש"
            value={username}
            onChange={e => setUsername(e.target.value)}
            className="h-12 bg-surface border-border/50 rounded-xl"
            required
            autoComplete="username"
          />
          <Input
            type="password"
            placeholder="סיסמה"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="h-12 bg-surface border-border/50 rounded-xl"
            required
            dir="ltr"
            autoComplete="current-password"
          />
          <Button type="submit" className="w-full h-12 rounded-xl text-base font-bold" disabled={loading}>
            {loading ? "מתחבר..." : "התחבר"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            אין לך חשבון?{" "}
            <Link to="/register" className="text-primary hover:underline">הרשמה</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Login;
