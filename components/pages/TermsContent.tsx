"use client";

import { card } from "@/components/ui/styles";
import { useI18n } from "@/lib/i18n";
import { LegalText } from "./LegalText";

/** Same layout as the privacy notice: the title on the kraft folder, the terms on one sheet. */
const pageTitle =
  "max-w-[22ch] text-4xl leading-[1.08] font-extrabold tracking-[-0.01em] text-balance text-fg max-sm:[font-stretch:112%] sm:[font-stretch:125%]";
const h2Class = "font-display text-[21px] leading-snug font-semibold text-fg";
const prose = "text-base leading-[1.55] text-pretty text-fg-body";

export function TermsContent() {
  const { t } = useI18n();
  const p = t.terms;
  return (
    <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 pb-20 sm:pt-14 sm:pb-28">
      <h1 className={pageTitle}>{p.title}</h1>
      <p className="mt-3 text-base text-kraft-ink">{p.updated}</p>
      <div className={`${card} mt-10 max-w-[46rem] px-5 py-8 sm:px-12 sm:py-12`}>
        <div className="space-y-12">
          {p.sections.map((s) => (
            <section key={s.title}>
              <h2 className={h2Class}>{s.title}</h2>
              <div className="mt-3 space-y-3">
                {s.body.map((para) => (
                  <p key={para} className={prose}>
                    <LegalText text={para} links={t.legalLinks} />
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
