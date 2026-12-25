"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { CVDocument } from "@/components/templates";
import { btn, card } from "@/components/ui/styles";
import { isAIEnabled } from "@/lib/ai/provider";
import { TEMPLATE_IDS } from "@/lib/cv-schema";
import { listDocs } from "@/lib/documents";
import { useI18n } from "@/lib/i18n";
import { heroCV } from "@/lib/sample-cv";
import { hasDraft } from "@/lib/storage";
import { HeroFolder } from "./HeroFolder";

const A4_PX = 793.7;
const THUMB_SCALE = 0.4;
const THUMB_W = A4_PX * THUMB_SCALE;
/** A whole A4 page (297mm). The example CV fits on one page in every template, so nothing is cut off. */
const THUMB_H = Math.round(1122.5 * THUMB_SCALE);

const container = "mx-auto w-full max-w-6xl px-4";
/** Ink link with a grey underline that turns ink on hover; reads on the table and on paper. */
const textLink =
  "font-medium text-fg underline decoration-accent-line decoration-1 underline-offset-[5px] hover:decoration-fg";
/** Section headings: the serif at display size. */
const sectionTitle =
  "font-display text-[2.25rem] leading-[1.04] font-medium tracking-[-0.02em] text-balance text-fg sm:text-[3rem]";
const panelText = "text-base leading-[1.55] text-pretty text-fg-body";

/**
 * Below the `sm` breakpoint the template strip scrolls sideways, so keyboard users need to be
 * able to focus it. From `sm` up it is a static grid and must not be a Tab stop.
 */
const NARROW = "(max-width: 639.98px)";
function subscribeNarrow(onChange: () => void) {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const getNarrow = () => window.matchMedia(NARROW).matches;
const getNarrowOnServer = () => false;

export function LandingContent() {
  const { t, lang } = useI18n();
  const l = t.landing;
  const [hasSavedDocs, setHasSavedDocs] = useState(false);
  // A draft from the single-draft version still counts: the builder moves it into the documents store on open.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
  useEffect(() => setHasSavedDocs(listDocs().length > 0 || hasDraft()), []);
  const stripScrolls = useSyncExternalStore(
    subscribeNarrow,
    getNarrow,
    getNarrowOnServer,
  );

  return (
    <main id="main" className="flex-1">
      {/* Hero: what it is and the CTA on the left, the proof sheet on the right. On phones the
          sheet follows the CTA and the facts come last. */}
      <section aria-labelledby="hero-title">
        <div
          className={`${container} grid gap-y-12 pt-10 pb-16 sm:pt-16 sm:pb-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:gap-y-14`}
        >
          <div className="lg:col-start-1 lg:row-start-1">
            <h1
              id="hero-title"
              className="font-display max-w-[12ch] text-[2.875rem] leading-[1] font-medium tracking-[-0.028em] text-balance text-fg sm:text-[4rem] xl:text-[4.75rem]"
            >
              {l.title}
            </h1>
            <p className="mt-7 max-w-[44ch] text-lg leading-[1.55] text-pretty text-fg-body sm:text-[19px]">
              {l.subtitle}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3">
              <Link
                href="/builder/"
                className={`${btn.primary} min-h-12 px-6 text-base`}
              >
                {l.ctaPrimary}
              </Link>
              <a
                href="#templates"
                className={`inline-flex min-h-11 items-center text-base ${textLink}`}
              >
                {l.ctaSecondary}
              </a>
            </div>
            {hasSavedDocs && (
              <p className="mt-4 text-base">
                <Link
                  href="/builder/"
                  className={`inline-flex min-h-10 items-center ${textLink}`}
                >
                  {l.ctaContinue}
                </Link>
              </p>
            )}
          </div>

          <div className="mx-auto w-full max-w-[460px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-none">
            <HeroFolder />
          </div>

          {/* The small print: four facts in two columns under an ink rule. */}
          <div className="lg:col-start-1 lg:row-start-2 lg:self-end">
            <h2 className="text-sm font-semibold text-fg">{l.factsTitle}</h2>
            <ul className="mt-3 grid gap-x-8 gap-y-5 border-t border-fg pt-5 sm:grid-cols-2">
              {l.facts.map((fact) => (
                <li key={fact.title}>
                  <p className="text-[15px] leading-snug font-semibold text-fg">{fact.title}</p>
                  <p className="mt-1 text-[15px] leading-snug text-pretty text-fg-muted">{fact.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Templates: three whole pages laid side by side on white paper. */}
      <section
        id="templates"
        className="scroll-mt-4 border-y border-line-strong bg-surface"
        aria-labelledby="templates-title"
      >
        <div className={`${container} pt-14 pb-16 sm:pt-20 sm:pb-24`}>
          <div className="grid gap-x-16 gap-y-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-end">
            <h2 id="templates-title" className={`${sectionTitle} max-w-[18ch]`}>
              {l.templatesTitle}
            </h2>
            <p className="max-w-[52ch] text-lg leading-[1.55] text-pretty text-fg-body">
              {l.templatesBody}
            </p>
          </div>
          {/* The ring is drawn inside the strip (it is full-bleed on phones); `!` beats the global :focus-visible rule. */}
          <ul
            tabIndex={stripScrolls ? 0 : undefined}
            aria-label={stripScrolls ? l.templatesTitle : undefined}
            className="-mx-4 mt-10 flex snap-x snap-mandatory scroll-px-4 gap-6 overflow-x-auto px-4 pt-1 pb-3 sm:mx-0 sm:mt-14 sm:grid sm:grid-cols-2 sm:gap-x-8 sm:gap-y-12 sm:overflow-visible sm:px-0 sm:pt-0 sm:pb-0 lg:grid-cols-3 lg:gap-x-12 focus-visible:outline-offset-[-2px]!"
          >
            {TEMPLATE_IDS.map((id) => (
              <li
                key={id}
                className="shrink-0 snap-start"
                style={{ width: THUMB_W }}
              >
                <div>
                  <div
                    className="overflow-hidden bg-paper shadow-sheet"
                    style={{ width: THUMB_W, height: THUMB_H }}
                    aria-hidden="true"
                    inert
                  >
                    <div
                      className="origin-top-left"
                      style={{
                        transform: `scale(${THUMB_SCALE})`,
                        width: A4_PX,
                      }}
                    >
                      <div className="cv-sheet">
                        <CVDocument cv={heroCV(id, lang)} />
                      </div>
                    </div>
                  </div>
                </div>
                <h3 className="font-display mt-6 text-[21px] leading-tight font-semibold text-fg">
                  {t.templates[id].name}
                </h3>
                <p className="mt-2 text-base leading-[1.5] text-pretty text-fg-muted">
                  {t.templates[id].description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Questions: the heading and the privacy note on the left, the answers on a sheet of paper. */}
      <div
        className={`${container} grid gap-x-16 gap-y-10 pt-16 pb-20 sm:pt-24 sm:pb-28 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]`}
      >
        <div>
          <h2 id="faq-title" className={sectionTitle}>
            {l.faqTitle}
          </h2>
          {/* The privacy note, set off by an ink rule like the small print in the hero. */}
          <section aria-labelledby="privacy-title" className="mt-10 max-w-[24rem] border-t border-fg pt-5">
            <h3 id="privacy-title" className="text-[15px] font-semibold text-fg">
              {l.privacyTitle}
            </h3>
            <p className="mt-2 text-[15px] leading-[1.55] text-pretty text-fg-muted">
              {l.privacyBody}
            </p>
            <p className="mt-2 text-[15px]">
              <Link
                href="/privacy/"
                className={`inline-flex min-h-10 items-center ${textLink}`}
              >
                {l.privacyLink}
              </Link>
            </p>
          </section>
        </div>

        <section
          aria-labelledby="faq-title"
          className={`${card} px-5 py-8 sm:px-12 sm:py-12`}
        >
          <dl className="space-y-9">
            {l.faq.map((item) => (
              <div key={item.q}>
                <dt className="font-display text-[21px] leading-snug font-semibold text-fg">
                  {item.q}
                </dt>
                <dd className={`mt-2 ${panelText}`}>{item.a}</dd>
              </div>
            ))}
            <div>
              <dt className="font-display text-[21px] leading-snug font-semibold text-fg">
                {l.aiFaq.q}
              </dt>
              <dd className={`mt-2 ${panelText}`}>
                {isAIEnabled() ? l.aiFaq.on : l.aiFaq.off}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </main>
  );
}
