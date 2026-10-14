import { Link, useRouter } from "@tanstack/react-router";
import { Moon, Sun, Languages, LogIn, LogOut, BarChart3, NotebookPen } from "lucide-react";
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
      <div className="mx-auto grid min-h-16 max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2 sm:flex sm:h-16 sm:justify-between sm:gap-4 sm:px-4 sm:py-0">
        <Link to="/" className="flex min-w-0 items-center gap-2 font-display text-base font-semibold tracking-tight">
          <span className="shrink-0"><CloudGlyph /></span>
          <span className="truncate sm:whitespace-nowrap sm:overflow-visible">{t("brand")}</span>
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

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLang(lang === "bg" ? "en" : "bg")}
            aria-label={
              lang === "bg"
                ? "Език: български. Превключи на английски"
                : "Language: English. Switch to Bulgarian"
            }
            title={lang === "bg" ? "Български / English" : "English / Български"}
            className="h-9 w-9 gap-1.5 px-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto sm:px-3"
          >
            <Languages className="h-4 w-4" aria-hidden="true" />
            <span aria-hidden="true" className="hidden text-xs font-semibold tabular-nums sm:inline">
              <span className={lang === "bg" ? "text-foreground" : "text-muted-foreground/70"}>BG</span>
              <span className="mx-1 text-muted-foreground/50">/</span>
              <span className={lang === "en" ? "text-foreground" : "text-muted-foreground/70"}>EN</span>
            </span>
            <span aria-hidden="true" className="text-xs font-semibold sm:hidden">{lang === "bg" ? "EN" : "BG"}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggle}
            aria-label={theme === "dark" ? t("light_mode") : t("dark_mode")}
            className="focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
          </Button>
          {userEmail ? (
            <>
              <Link
                to="/my-diary"
                aria-label={t("nav_diary")}
                className="sm:hidden inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:bg-accent/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&.active]:bg-accent/60 [&.active]:text-foreground"
              >
                <span className="inline-flex items-center gap-1">
                  <NotebookPen className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">{t("nav_diary")}</span>
                </span>
              </Link>
              <Button variant="ghost" size="sm" onClick={signOut} aria-label={t("nav_signout")} className="h-9 w-9 gap-1.5 px-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto sm:px-3">
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{t("nav_signout")}</span>
              </Button>
            </>
          ) : (
            <Link to="/auth" className="focus-visible:outline-none">
              <Button variant="ghost" size="sm" aria-label={t("nav_signin")} className="h-9 w-9 px-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto sm:px-3">
                <LogIn className="h-4 w-4 sm:hidden" aria-hidden="true" />
                <span className="hidden sm:inline">{t("nav_signin")}</span>
              </Button>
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
