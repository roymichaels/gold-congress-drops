import { useParams, Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const AdminSettings = () => {
  const { slug } = useParams<{ slug: string }>();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}/admin`} className="text-muted-foreground"><ArrowRight className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">הגדרות חנות</h1>
        <div className="w-5" />
      </header>
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <p>הגדרות חנות - בקרוב</p>
        <p className="text-xs mt-1">עיצוב, משלוחים, צוות מנהלים</p>
      </div>
    </div>
  );
};

export default AdminSettings;
