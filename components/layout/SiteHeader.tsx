"use client";

import Link from "next/link";
import { btn } from "@/components/ui/styles";
import { usePathname } from "next/navigation";
import { LANGUAGES } from "@/lib/cv-schema";
import { useI18n } from "@/lib/i18n";

/** Wordmark only: the name set in the heading serif, like a title on a proof. No badge. */
export function Logo() {
  return (
    <span className="font-display text-[21px] leading-none font-semibold text-fg">
      Free AI CV Maker
    </span>
  );
}

/** Plain text "EN / ID" toggle. The active language is underlined in ink. */
export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t.nav.language}
      className="flex items-center text-sm font-medium"
    >
      {LANGUAGES.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && (
            <span aria-hidden="true" className="px-0.5 text-table-ink">
              /
            </span>
          )}
          <button
            type="button"
            lang={l}
            onClick={() => setLang(l)}
            aria-pressed={lang === l}
            aria-label={l === "en" ? "English" : "Bahasa Indonesia"}
            className={`inline-flex min-h-10 min-w-8 items-center justify-center rounded-sm px-1 uppercase transition-colors ${
              lang === l
                ? "text-fg underline decoration-fg decoration-2 underline-offset-4"
                : "text-table-ink hover:text-fg"
            }`}
          >
            {l}
          </button>
        </span>
      ))}
    </div>
  );
}

export function SiteHeader() {
  const { t } = useI18n();
  const pathname = usePathname();
  // The builder runs full width; the other pages share the 72rem reading column.
  const wide = pathname?.startsWith("/builder") ?? false;
  const links = [
    { href: "/builder/", label: t.nav.builder },
    { href: "/help/", label: t.nav.help },
    { href: "/privacy/", label: t.nav.privacy },
  ];
  return (
    <header className="no-print">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:border focus:border-fg focus:bg-raised focus:px-3 focus:py-2 focus:text-fg"
      >
        {t.nav.skip}
      </a>
      <div className={`mx-auto px-4 ${wide ? "max-w-[1600px]" : "max-w-6xl"}`}>
        <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-6 border-b border-line-strong">
          <Link
            href="/"
            aria-label={`${t.appName} – ${t.nav.home}`}
            className="inline-flex min-h-10 items-center rounded-sm"
          >
            <Logo />
          </Link>
          <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-6">
            <nav aria-label={t.nav.menu}>
              <ul className="flex items-center gap-x-4 text-sm sm:gap-x-6">
                {links.map((l) => {
                  const active = pathname?.replace(/\/?$/, "/") === l.href;
                  return (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        aria-current={active ? "page" : undefined}
                        className={`inline-flex min-h-10 items-center rounded-sm font-medium transition-[color,text-decoration-color] duration-150 ${
                          active
                            ? "text-fg underline decoration-fg decoration-2 underline-offset-[6px]"
                            : "text-table-ink underline decoration-transparent decoration-2 underline-offset-[6px] hover:text-fg hover:decoration-fg/40"
                        }`}
                      >
                        {l.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <LanguageSwitcher />
            {/* The main action, everywhere but the builder itself. */}
            {!wide && (
              <Link href="/builder/" className={`${btn.primary} max-sm:hidden`}>
                {t.landing.ctaPrimary}
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
