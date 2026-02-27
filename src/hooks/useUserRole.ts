import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export const useUserRole = (storeId?: string) => {
  const { user } = useAuth();

  const { data: isStoreAdmin = false } = useQuery({
    queryKey: ["user_role", "store_admin", user?.id, storeId],
    queryFn: async () => {
      if (!user?.id || !storeId) return false;
      const { data } = await supabase.rpc("has_store_role", {
        _user_id: user.id,
        _role: "admin",
        _store_id: storeId,
      });
      return data === true;
    },
    enabled: !!user?.id && !!storeId,
  });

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

  return { isStoreAdmin, isPlatformAdmin, isAdmin: isStoreAdmin || isPlatformAdmin };
};
