import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { LogIn, UserPlus } from "lucide-react";
import { z } from "zod";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Изследовател · Метеочувствителност" },
    { name: "description", content: "Защитен вход за дневника и изследователското табло." },
    { property: "og:title", content: "Изследовател · Метеочувствителност" },
    { property: "og:description", content: "Защитен вход за дневника и изследователското табло." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AuthPage,
});

const schema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
});

function AuthPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handle(mode: "signin" | "signup") {
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }
    setLoading(true);
    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: { emailRedirectTo: `${window.location.origin}/my-diary` },
      });
      setLoading(false);
      if (error) return toast.error(error.message);
      toast.success(t("auth_check_email"));
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      setLoading(false);
      if (error) return toast.error(error.message);
      navigate({ to: "/my-diary" });
    }
  }

  async function handleReset() {
    const parsed = schema.shape.email.safeParse(email);
    if (!parsed.success) {
      toast.error(t("validation_email"));
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success(t("reset_sent"));
  }

  return (
    <section className="mx-auto max-w-md px-3 py-10 sm:px-4 sm:py-16">
      <h1 className="break-words font-display text-2xl font-bold sm:text-3xl">{t("auth_title")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("auth_sub")}</p>

      <Tabs defaultValue="signin" className="mt-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="signin">{t("sign_in")}</TabsTrigger>
          <TabsTrigger value="signup">{t("sign_up")}</TabsTrigger>
        </TabsList>

        {(["signin", "signup"] as const).map((mode) => (
          <TabsContent key={mode} value={mode} className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div>
              <Label htmlFor={`${mode}-email`}>{t("field_email")}</Label>
              <Input id={`${mode}-email`} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <Label htmlFor={`${mode}-pw`}>{t("password")}</Label>
              <Input id={`${mode}-pw`} type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <Button className="w-full gap-2" disabled={loading} onClick={() => handle(mode)}>
              {mode === "signin" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              {mode === "signin" ? t("sign_in") : t("sign_up")}
            </Button>
            {mode === "signin" && (
              <button
                type="button"
                disabled={loading}
                onClick={handleReset}
                className="w-full rounded-md py-1 text-center text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-60"
              >
                {t("forgot_password")}
              </button>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}
