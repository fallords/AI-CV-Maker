"use client";

import { useEffect, useId, useMemo, useState } from "react";
import type { CVData } from "@/lib/cv-schema";
import { fmt, useI18n } from "@/lib/i18n";
import { matchJobAd, type JobKeyword } from "@/lib/job-match";
import { TextAreaField } from "../ui/Field";

/** How long typing has to pause before the comparison runs again. */
export const JOB_MATCH_DEBOUNCE_MS = 250;
/** Longest ad accepted; job ads are rarely more than a few thousand characters. */
const MAX_AD_LENGTH = 20000;

const TAG = "inline-block max-w-full rounded-[3px] border px-2 py-0.5 text-sm break-words";

function KeywordList({
  id,
  title,
  words,
  tone,
}: {
  id: string;
  title: string;
  words: JobKeyword[];
  tone: "matched" | "missing";
}) {
  return (
    <div className="mt-5">
      <h4 id={id} className="text-sm font-semibold text-fg">
        {title} <span className="font-normal text-fg-muted tabular-nums">({words.length})</span>
      </h4>
      {words.length > 0 && (
        <ul aria-labelledby={id} className="mt-2 flex flex-wrap gap-1.5" data-testid={`job-match-${tone}`}>
          {words.map((word) => (
            <li
              key={word.key}
              className={`${TAG} ${tone === "matched" ? "border-fg text-fg" : "border-proof text-fg-body"}`}
            >
              {word.term}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export interface JobMatchProps {
  cv: CVData;
  /**
   * The pasted ad, when the parent keeps it (the builder does, so it survives leaving the
   * Check tab). Without it the ad lives in this component's state.
   */
  ad?: string;
  onAdChange?: (ad: string) => void;
}

/**
 * "Compare with a job ad": the person pastes an ad and sees which of its keywords their
 * CV already uses. The ad is only held in memory: it isn't saved and nothing is sent
 * anywhere (lib/job-match.ts is plain string matching).
 */
export function JobMatch({ cv, ad: givenAd, onAdChange }: JobMatchProps) {
  const { t } = useI18n();
  const j = t.checks.jobMatch;
  const id = useId();
  const [ownAd, setOwnAd] = useState("");
  const ad = givenAd ?? ownAd;
  const setAd = onAdChange ?? setOwnAd;
  // Shown at once when the panel opens again with an ad the parent kept.
  const [settled, setSettled] = useState(ad);

  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(ad), JOB_MATCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [ad]);

  // Clearing the box hides the results at once; new text shows once typing pauses.
  const active = ad.trim() !== "" && settled.trim() !== "";
  const result = useMemo(() => (active ? matchJobAd(cv, settled) : null), [active, cv, settled]);
  const total = result?.keywords.length ?? 0;

  let summary = "";
  if (result) {
    summary =
      total === 0
        ? j.noKeywords
        : fmt(total === 1 ? j.summary.one : j.summary.other, { matched: result.matched.length, total });
  }

  return (
    <section aria-labelledby={`${id}-title`} className="mt-10 border-t border-line pt-8" data-testid="job-match">
      <h3 id={`${id}-title`} className="font-display text-[17px] leading-tight font-semibold text-fg">
        {j.heading}
      </h3>
      <TextAreaField
        className="mt-3 max-w-2xl"
        label={j.label}
        hint={j.hint}
        value={ad}
        onChange={setAd}
        rows={6}
        maxLength={MAX_AD_LENGTH}
      />

      {/* Always in the page, so screen readers announce the summary when it changes. */}
      <p
        role="status"
        className={summary ? "mt-5 max-w-[65ch] text-sm font-medium text-fg" : ""}
        data-testid="job-match-summary"
      >
        {summary}
      </p>

      {result && total > 0 && (
        <>
          <p className="mt-1 max-w-[65ch] text-sm text-fg-muted">{j.basis}</p>
          <KeywordList id={`${id}-matched`} title={j.matched} words={result.matched} tone="matched" />
          {result.matched.length === 0 && <p className="mt-1 text-sm text-fg-muted">{j.noneMatched}</p>}
          <KeywordList id={`${id}-missing`} title={j.missing} words={result.missing} tone="missing" />
          <p className="mt-4 max-w-[65ch] text-sm text-fg-body">
            {result.missing.length === 0 ? j.allMatched : j.honest}
          </p>
        </>
      )}
    </section>
  );
}
