"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { Check, Chevron } from "../ui/Icons";
import { prefersReducedMotion } from "../ui/motion";

/** Crossed-out eye: marks sections that are hidden from the CV (decorative, paired with text). */
export function EyeOff() {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.7 8.5 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" />
    </svg>
  );
}

/** The progress line above an accordion form: "3 of 5 sections filled" and a thin ink bar. */
export function FormProgress({ text, done, total }: { text: string; done: number; total: number }) {
  return (
    <div className="pb-4" data-testid="form-progress">
      <p className="text-sm font-medium text-fg">{text}</p>
      <div className="mt-2 h-1 overflow-hidden rounded-[2px] bg-line" aria-hidden="true">
        <div
          className="h-full bg-fg motion-safe:transition-[width] motion-safe:duration-300"
          style={{ width: `${total > 0 ? (done / total) * 100 : 0}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Brings a panel's header into view after it opened, but only when it ended up off screen
 * or low down (a panel above it closed).
 */
export function revealPanel(domId: string) {
  const el = document.getElementById(domId);
  if (!el) return;
  const top = el.getBoundingClientRect().top;
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  if (top >= margin && top <= window.innerHeight * 0.4) return;
  el.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

/**
 * One part of a form as a collapsible panel on the editor's sheet of paper (the CV
 * sections, the cover letter's groups). The header is a button that opens and closes the
 * body; it carries the title, a tick once the part has content and an eye when it is
 * hidden from the CV. Controls that act on the part itself (`actions`) sit beside the
 * button, not in it. A closed panel keeps its fields in the page (`hidden`), so what is
 * typed is never lost.
 */
export function FormPanel({
  id,
  title,
  untitled = false,
  filled,
  hiddenFromCV = false,
  open,
  enter,
  onToggle,
  actions,
  intro,
  children,
}: {
  id: string;
  title: string;
  /** The title is a placeholder ("Untitled section"), shown muted. */
  untitled?: boolean;
  filled: boolean;
  hiddenFromCV?: boolean;
  open: boolean;
  /** Fade the body in: it was opened by the person just now (never on page load). */
  enter: boolean;
  onToggle: () => void;
  actions?: ReactNode;
  /** A short line at the top of the body. */
  intro?: string;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const panelId = `${id}-panel`;
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-32 border-b border-line last:border-b-0"
      data-open={open ? "" : undefined}
    >
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1">
          <button
            type="button"
            id={`${id}-toggle`}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={onToggle}
            className="group -ml-2 flex min-h-14 w-[calc(100%+0.5rem)] items-center gap-3 rounded-[4px] py-3 pr-1 pl-2 text-left hover:bg-overlay motion-safe:transition-colors motion-safe:duration-150"
          >
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
              <span
                id={`${id}-title`}
                className={`min-w-0 font-display text-[19px] leading-tight font-semibold break-words ${
                  untitled ? "text-fg-muted" : "text-fg"
                }`}
              >
                {title}
              </span>
              {filled && (
                <span className="inline-flex items-center text-fg" data-testid="section-filled" title={t.sections.filled}>
                  <Check width={16} height={16} strokeWidth={2.5} />
                  <span className="sr-only">, {t.sections.filled}</span>
                </span>
              )}
              {hiddenFromCV && (
                <span className="inline-flex items-center text-fg-muted" title={t.sections.hiddenNav}>
                  <EyeOff />
                  <span className="sr-only">, {t.sections.hiddenNav}</span>
                </span>
              )}
            </span>
            <Chevron
              className={`shrink-0 text-fg-muted motion-safe:transition-transform motion-safe:duration-150 group-hover:text-fg ${
                open ? "rotate-180" : ""
              }`}
            />
          </button>
        </h2>
        {actions}
      </div>
      <div id={panelId} hidden={!open} className={`pt-2 pb-8 ${open && enter ? "motion-enter" : ""}`}>
        {intro && <p className="mb-5 max-w-[65ch] text-sm text-fg-muted">{intro}</p>}
        {hiddenFromCV && (
          <p className="mb-5 flex max-w-[65ch] gap-2 text-sm text-fg-muted" data-testid="section-hidden-note">
            <span className="mt-[3px] shrink-0">
              <EyeOff />
            </span>
            <span>
              <span className="font-medium text-fg">{t.sections.hiddenNote}</span> {t.sections.hiddenHelp}
            </span>
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
