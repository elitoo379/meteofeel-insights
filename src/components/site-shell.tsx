import { Link, useRouter } from "@tanstack/react-router";
import { Moon, Sun, Languages, LogOut, BarChart3, NotebookPen } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function SiteHeader() {
  const { t, lang, setLang } = useI18n();
  const { theme, toggle } = useTheme();
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const u = data.session?.user;
      setUserEmail(u?.email ?? null);
      if (u) {
        const { data: roles } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", u.id);
        setIsAdmin(!!roles?.some((r) => r.role === "admin"));
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setUserEmail(session?.user?.email ?? null);
      if (event === "SIGNED_OUT") setIsAdmin(false);
      if (session?.user) {
        supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", session.user.id)
          .then(({ data }) => setIsAdmin(!!data?.some((r) => r.role === "admin")));
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    router.navigate({ to: "/" });
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
          <CloudGlyph />
          <span>{t("brand")}</span>
        </Link>

        <nav className="hidden gap-1 sm:flex">
          <Link
            to="/"
            className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground [&.active]:bg-accent/60 [&.active]:text-foreground"
            activeOptions={{ exact: true }}
          >
            {t("nav_home")}
          </Link>
          <Link
            to="/survey"
            className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground [&.active]:bg-accent/60 [&.active]:text-foreground"
          >
            {t("nav_survey")}
          </Link>
          <Link
            to="/learn-more"
            className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground [&.active]:bg-accent/60 [&.active]:text-foreground"
          >
            {t("nav_learn")}
          </Link>
          {userEmail && (
            <Link
              to="/my-diary"
              className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground [&.active]:bg-accent/60 [&.active]:text-foreground"
            >
              <span className="inline-flex items-center gap-1.5">
                <NotebookPen className="h-3.5 w-3.5" />
                {t("nav_diary")}
              </span>
            </Link>
          )}
          {isAdmin && (
            <Link
              to="/my-data"
              className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground [&.active]:bg-accent/60 [&.active]:text-foreground"
            >
              <span className="inline-flex items-center gap-1.5">
                <BarChart3 className="h-3.5 w-3.5" />
                {t("nav_dashboard")}
              </span>
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLang(lang === "bg" ? "en" : "bg")}
            aria-label="Switch language"
            className="gap-1.5"
          >
            <Languages className="h-4 w-4" />
            <span className="text-xs font-semibold">{t("switch_lang")}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggle}
            aria-label={theme === "dark" ? t("light_mode") : t("dark_mode")}
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          {userEmail ? (
            <>
              <Link
                to="/my-diary"
                className="sm:hidden rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:bg-accent/40 hover:text-foreground [&.active]:bg-accent/60 [&.active]:text-foreground"
              >
                <span className="inline-flex items-center gap-1">
                  <NotebookPen className="h-3.5 w-3.5" />
                  {t("nav_diary")}
                </span>
              </Link>
              <Button variant="ghost" size="sm" onClick={signOut} className="gap-1.5">
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">{t("nav_signout")}</span>
              </Button>
            </>
          ) : (
            <Link to="/auth">
              <Button variant="ghost" size="sm">{t("nav_signin")}</Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function CloudGlyph() {
  return (
    <svg viewBox="0 0 32 32" className="h-6 w-6 text-primary" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="22" cy="10" r="4" className="text-sun" stroke="currentColor" />
      <path
        d="M8 22a5 5 0 0 1 1.5-9.8A7 7 0 0 1 23 14.5 4.5 4.5 0 0 1 22 23H9a3 3 0 0 1-1-1z"
        fill="currentColor"
        fillOpacity="0.15"
      />
    </svg>
  );
}

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="mt-16 border-t border-border/60 bg-muted/30">
      <div className="mx-auto max-w-6xl px-4 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {t("brand")} · {t("footer_note")}
      </div>
    </footer>
  );
}
