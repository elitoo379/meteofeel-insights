import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { KeyRound } from "lucide-react";
import { z } from "zod";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Нова парола · Метеочувствителност" },
    { name: "description", content: "Задаване на нова парола за защитен достъп." },
    { property: "og:title", content: "Нова парола · Метеочувствителност" },
    { property: "og:description", content: "Задаване на нова парола за защитен достъп." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ResetPasswordPage,
});

const pwSchema = z.string().min(8).max(128);

function ResetPasswordPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [ready, setReady] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Recovery links arrive with type=recovery in the URL hash; the Supabase
    // client picks it up and emits PASSWORD_RECOVERY once a session is set.
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady((r) => r ?? true);
      else setTimeout(() => setReady((r) => r ?? false), 1500);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function save() {
    if (!pwSchema.safeParse(password).success) {
      toast.error(t("reset_sub"));
      return;
    }
    if (password !== confirm) {
      toast.error(t("reset_mismatch"));
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success(t("reset_saved"));
    navigate({ to: "/my-diary" });
  }

  return (
    <section className="mx-auto max-w-md px-3 py-10 sm:px-4 sm:py-16">
      <h1 className="break-words font-display text-2xl font-bold sm:text-3xl">{t("reset_title")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("reset_sub")}</p>

      {ready === false ? (
        <p className="mt-6 rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
          {t("reset_invalid_link")}
        </p>
      ) : (
        <div className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
          <div>
            <Label htmlFor="new-pw">{t("reset_new_password")}</Label>
            <Input
              id="new-pw"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="confirm-pw">{t("reset_confirm_password")}</Label>
            <Input
              id="confirm-pw"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          <Button className="w-full gap-2" disabled={loading || ready !== true} onClick={save}>
            <KeyRound className="h-4 w-4" />
            {t("reset_save")}
          </Button>
        </div>
      )}
    </section>
  );
}
