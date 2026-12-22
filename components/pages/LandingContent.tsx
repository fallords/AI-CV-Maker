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
/** Ink link with an ink underline; reads on kraft and on paper. */
const textLink =
  "font-medium text-fg underline decoration-1 underline-offset-4 hover:decoration-2";
/** A sheet lying on the darker folder board: a deeper shadow so it lifts off the band. */
const paperOnBoard =
  "overflow-hidden bg-paper shadow-[0_2px_0_rgb(58_42_28/0.5),0_18px_36px_-16px_rgb(30_20_10/0.8)]";
/** From sm up the sheets lie on the board slightly askew, like papers spread out; never in the phone strip. */
const LAY: Record<(typeof TEMPLATE_IDS)[number], string> = {
  "ats-minimal": "sm:-rotate-[1.6deg]",
  "modern-professional": "sm:rotate-[1deg] lg:mt-6",
  graduate: "sm:-rotate-[0.6deg]",
};
/** The captions share one line across the row: the gap above each one makes up for its sheet's drop. */
const CAPTION: Record<(typeof TEMPLATE_IDS)[number], string> = {
  "ats-minimal": "mt-5 lg:mt-11",
  "modern-professional": "mt-5",
  graduate: "mt-5 lg:mt-11",
};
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
      {/* Hero: what it is and the CTA on the left, the folder on the right. On phones the
          folder follows the CTA and the facts come last. */}
      <section aria-labelledby="hero-title">
        <div
          className={`${container} grid gap-y-12 pt-8 pb-16 sm:pt-14 sm:pb-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:gap-y-14`}
        >
          <div className="lg:col-start-1 lg:row-start-1">
            <h1
              id="hero-title"
              className="max-w-[13ch] text-[2.5rem] leading-[0.98] font-extrabold tracking-[-0.015em] text-balance text-fg [font-stretch:125%] sm:text-[3.5rem] xl:text-[4rem]"
            >
              {l.title}
            </h1>
            <p className="mt-6 max-w-[44ch] text-lg leading-[1.55] text-pretty text-fg">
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

          {/* The small print: a slip of paper on the desk, ticked in stamp red. */}
          <div className="lg:col-start-1 lg:row-start-2 lg:self-end">
            <div className="max-w-[26rem] bg-paper px-6 pt-5 pb-6 shadow-[0_1px_0_var(--color-kraft-deep),0_10px_24px_-14px_rgb(58_42_28/0.7)] lg:-rotate-[1.2deg]">
              <h2 className="font-display text-lg font-bold text-fg">
                {l.factsTitle}
              </h2>
              <ul className="mt-4 space-y-3">
                {l.facts.map((fact) => (
                  <li
                    key={fact.title}
                    className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      className="mt-0.5 size-5 text-stamp"
                    >
                      <path
                        d="M3.5 10.5l4.2 4.2L16.5 5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <p className="text-[15px] leading-snug text-fg-body">
                      <span className="font-semibold text-fg">
                        {fact.title}.
                      </span>{" "}
                      {fact.body}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Templates: three sheets, each under its folder tab. */}
      <section
        id="templates"
        className="scroll-mt-4 bg-kraft-deep text-white"
        aria-labelledby="templates-title"
      >
        <div className={`${container} pt-14 pb-16 sm:pt-20 sm:pb-24`}>
          <div className="grid gap-x-16 gap-y-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-end">
            <h2
              id="templates-title"
              className="max-w-[14ch] text-[2rem] leading-[1.02] font-extrabold tracking-[-0.01em] text-balance [font-stretch:125%] sm:text-[2.75rem]"
            >
              {l.templatesTitle}
            </h2>
            <p className="max-w-[52ch] text-lg leading-[1.55] text-pretty">
              {l.templatesBody}
            </p>
          </div>
          {/* The ring is drawn inside the strip (it is full-bleed on phones); `!` beats the global :focus-visible rule. */}
          <ul
            tabIndex={stripScrolls ? 0 : undefined}
            aria-label={stripScrolls ? l.templatesTitle : undefined}
            className="-mx-4 mt-10 flex snap-x snap-mandatory scroll-px-4 gap-6 overflow-x-auto px-4 pt-1 pb-3 focus-visible:outline-white sm:mx-0 sm:mt-14 sm:grid sm:grid-cols-2 sm:gap-x-8 sm:gap-y-12 sm:overflow-visible sm:px-0 sm:pt-0 sm:pb-0 lg:grid-cols-3 lg:gap-x-12 focus-visible:outline-offset-[-2px]!"
          >
            {TEMPLATE_IDS.map((id) => (
              <li
                key={id}
                className="shrink-0 snap-start"
                style={{ width: THUMB_W }}
              >
                <div className={LAY[id]}>
                  <h3 className="inline-flex min-h-9 items-center rounded-t-[6px] bg-kraft px-3 text-sm font-semibold text-fg">
                    {t.templates[id].name}
                  </h3>
                  <div
                    className={paperOnBoard}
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
                <p className={`${CAPTION[id]} text-base leading-[1.5] text-pretty`}>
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
          <h2
            id="faq-title"
            className="text-[2rem] leading-[1.02] font-extrabold tracking-[-0.01em] text-fg [font-stretch:125%] sm:text-[2.75rem]"
          >
            {l.faqTitle}
          </h2>
          <section
            aria-labelledby="privacy-title"
            className="mt-8 max-w-[24rem] bg-paper p-5 shadow-[0_1px_0_var(--color-kraft-deep),0_10px_24px_-14px_rgb(58_42_28/0.7)]"
          >
            <h3
              id="privacy-title"
              className="inline-block rounded-[3px] border-2 border-stamp px-2 py-0.5 text-[15px] font-bold text-stamp [font-stretch:112%]"
            >
              {l.privacyTitle}
            </h3>
            <p className="mt-3 text-[15px] leading-[1.55] text-pretty text-fg-body">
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
          <dl className="space-y-8">
            {l.faq.map((item) => (
              <div key={item.q}>
                <dt className="font-display text-lg leading-snug font-semibold text-fg">
                  {item.q}
                </dt>
                <dd className={`mt-2 ${panelText}`}>{item.a}</dd>
              </div>
            ))}
            <div>
              <dt className="font-display text-lg leading-snug font-semibold text-fg">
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
