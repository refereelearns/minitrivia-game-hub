import { Outlet, createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getDirectorAccess } from "@/lib/director.functions";
import { DirectorAccessDenied } from "@/components/director/DirectorAccessDenied";
export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    if (location.pathname === "/admin/login") return;
    const user = await supabase.auth.getUser();
    if (!user.data.user || user.error) throw redirect({ to: "/admin/login", replace: true });
    await getDirectorAccess();
  },
  head: () => ({
    meta: [
      { title: "Internal administration — minitrivia" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLayout,
  errorComponent: DirectorAccessDenied,
});
function AdminLayout() {
  const router = useRouter();
  const queryClient = useQueryClient();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (event === "SIGNED_OUT") queryClient.clear();
      void router.invalidate();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);
  return (
    <div className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto max-w-6xl">
        <Outlet />
      </div>
    </div>
  );
}
