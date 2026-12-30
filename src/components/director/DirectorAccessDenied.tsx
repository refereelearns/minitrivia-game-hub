import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
export function DirectorAccessDenied() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return (
    <section className="mx-auto max-w-lg space-y-4 p-6">
      <h1 className="text-xl font-semibold">Administrator access required</h1>
      <p>
        No Director data is available. Sign in with an account explicitly provisioned by the project
        owner.
      </p>
      <Button
        onClick={async () => {
          await queryClient.cancelQueries();
          queryClient.clear();
          await supabase.auth.signOut();
          await navigate({ to: "/admin/login", replace: true });
        }}
      >
        Return to administrator sign in
      </Button>
    </section>
  );
}
