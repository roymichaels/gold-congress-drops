import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import StoreProfile from "@/pages/StoreProfile";
import ProductDetail from "@/pages/ProductDetail";
import Cart from "@/pages/Cart";
import Checkout from "@/pages/Checkout";
import Orders from "@/pages/Orders";
import OrderTracking from "@/pages/OrderTracking";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminProducts from "@/pages/admin/AdminProducts";
import AdminCategories from "@/pages/admin/AdminCategories";
import AdminOrders from "@/pages/admin/AdminOrders";
import AdminContent from "@/pages/admin/AdminContent";
import AdminSettings from "@/pages/admin/AdminSettings";
import AdminApplications from "@/pages/admin/AdminApplications";
import Onboard from "@/pages/Onboard";
import Profile from "@/pages/Profile";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <LanguageProvider>
      <AuthProvider>
        <CartProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/store/:slug" element={<StoreProfile />} />
              <Route path="/s/:slug" element={<StoreProfile sandboxed />} />
              <Route path="/store/:slug/product/:productId" element={<ProductDetail />} />
              <Route path="/store/:slug/cart" element={<Cart />} />
              <Route path="/store/:slug/checkout" element={<Checkout />} />
              <Route path="/store/:slug/orders" element={<Orders />} />
              <Route path="/store/:slug/track/:orderId" element={<OrderTracking />} />
              <Route path="/store/:slug/admin" element={<AdminDashboard />} />
              <Route path="/store/:slug/admin/products" element={<AdminProducts />} />
              <Route path="/store/:slug/admin/categories" element={<AdminCategories />} />
              <Route path="/store/:slug/admin/orders" element={<AdminOrders />} />
              <Route path="/store/:slug/admin/content" element={<AdminContent />} />
              <Route path="/store/:slug/admin/settings" element={<AdminSettings />} />
              <Route path="/onboard" element={<Onboard />} />
              <Route path="/admin/applications" element={<AdminApplications />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
      </LanguageProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
