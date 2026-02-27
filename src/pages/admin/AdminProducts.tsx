import { useParams, Link } from "react-router-dom";
import { ArrowRight, Plus } from "lucide-react";

const AdminProducts = () => {
  const { slug } = useParams<{ slug: string }>();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 glass border-b border-border/50 flex items-center h-12 px-4">
        <Link to={`/store/${slug}/admin`} className="text-muted-foreground"><ArrowRight className="w-5 h-5" /></Link>
        <h1 className="flex-1 text-center font-bold">ניהול מוצרים</h1>
        <button className="text-primary"><Plus className="w-5 h-5" /></button>
      </header>
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <p>ניהול מוצרים - בקרוב</p>
        <p className="text-xs mt-1">CRUD מלא עם העלאת תמונות כמו אינסטגרם</p>
      </div>
    </div>
  );
};

export default AdminProducts;
