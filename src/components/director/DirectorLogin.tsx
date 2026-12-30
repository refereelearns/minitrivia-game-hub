import { useState } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
export function DirectorLogin() {
  const navigate = useNavigate();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <CardTitle>Administrator sign in</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-6 text-sm text-muted-foreground">
          Only explicitly provisioned administrators can access the Game Director. Public
          registration is disabled.
        </p>
        <form
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setPending(true);
            setMessage("");
            try {
              const result = await supabase.auth.signInWithPassword({ email, password });
              if (result.error) {
                setMessage("Sign in failed. Check your credentials or contact the project owner.");
                return;
              }
              await router.invalidate();
              await navigate({ to: "/admin/game-director", replace: true });
            } catch {
              setMessage("Sign in is unavailable. Try again.");
            } finally {
              setPending(false);
            }
          }}
        >
          <label className="block text-sm">
            Email
            <Input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="block text-sm">
            Password
            <Input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <Button type="submit" disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </Button>
          <p role="status" className="text-sm">
            {message}
          </p>
        </form>
        <p className="mt-6 text-sm text-muted-foreground">
          Need an account or password reset? The project owner manages internal accounts in Lovable
          Cloud.
        </p>
      </CardContent>
    </Card>
  );
}
