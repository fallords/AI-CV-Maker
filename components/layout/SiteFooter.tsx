"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { SITE } from "@/lib/site";

const linkClass =
  "inline-flex min-h-8 items-center rounded-sm text-fg underline decoration-accent-line underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-fg";

// NEXT_PUBLIC_CONTACT_EMAIL (inlined at build time) overrides the address in lib/site.ts.
const rawContactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
const contactEmail =
  (typeof rawContactEmail === "string" ? rawContactEmail.trim() : "") ||
  SITE.contactEmail;

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="no-print mt-auto">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-line-strong py-6 text-sm text-table-ink">
          <p>
            © {new Date().getFullYear()} {t.footer.rights}
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
            <nav aria-label="Footer">
              <ul className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <li>
                  <Link className={linkClass} href="/help/">
                    {t.nav.help}
                  </Link>
                </li>
                <li>
                  <Link className={linkClass} href="/privacy/">
                    {t.nav.privacy}
                  </Link>
                </li>
                <li>
                  <Link className={linkClass} href="/terms/">
                    {t.nav.terms}
                  </Link>
                </li>
              </ul>
            </nav>
            {contactEmail && (
              <p>
                {t.footer.contact}:{" "}
                <a className={linkClass} href={`mailto:${contactEmail}`}>
                  {contactEmail}
                </a>
              </p>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
