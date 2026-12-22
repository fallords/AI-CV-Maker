"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { Language } from "@/lib/cv-schema";
import { useI18n } from "@/lib/i18n";
import { findBlanks, firstBlankRange, insertPhrase, phrasesFor, type PhraseGroup } from "@/lib/phrases";
import { MenuButton, menuItem } from "../builder/MenuButton";
import { TextAreaField } from "../ui/Field";
import { Plus } from "../ui/Icons";

const BLANK_SPLIT = /(\[[^[\]\n]*\])/u;

/** A starter with its [blanks] marked, so they read as places to write rather than content. */
function StarterText({ text }: { text: string }) {
  const blanks = new Set(findBlanks(text));
  return (
    <span className="block">
      {text.split(BLANK_SPLIT).map((part, i) =>
        blanks.has(part) ? (
          <span key={i} className="text-fg-muted underline decoration-fg-subtle decoration-dotted underline-offset-[3px]">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </span>
  );
}

/**
 * A description (or the summary) with "Add an example line" on its label's line. The
 * control lists fill-in starters from lib/phrases.ts in the CV's language; picking one
 * adds it (a new "- " bullet line, or the next sentence of the summary), then focuses
 * the field with the starter's first [blank] selected, so typing replaces it.
 */
export function PhraseTextArea({
  group,
  language,
  field,
  label,
  hint,
  rows,
  placeholder,
  value,
  onChange,
  maxLength = 5000,
}: {
  group: PhraseGroup;
  /** The CV's language, which picks the starters. */
  language: Language;
  field: string;
  label: string;
  hint?: ReactNode;
  rows?: number;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
}) {
  const { t } = useI18n();
  const p = t.sections.phrases;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Where the starter just added begins; its first blank is selected once the new text is shown.
  const pendingSelect = useRef<number | null>(null);

  useEffect(() => {
    const from = pendingSelect.current;
    const el = textareaRef.current;
    if (from === null || !el) return;
    pendingSelect.current = null;
    el.focus();
    const range = firstBlankRange(el.value, from);
    if (range) el.setSelectionRange(range.start, range.end);
    else el.setSelectionRange(el.value.length, el.value.length);
  }, [value]);

  const phrases = phrasesFor(group, language);

  const menu = (
    <MenuButton
      triggerContent={
        <>
          <Plus width={16} height={16} /> {p.trigger[group]}
        </>
      }
      triggerClassName="-mr-2 -ml-2 inline-flex sm:ml-0 min-h-10 items-center gap-1.5 rounded-[4px] px-2 text-sm font-medium text-fg transition-colors duration-150 hover:bg-overlay"
      panelLabel={p.panel[group]}
      panelWidth="w-[min(26rem,calc(100vw-2rem))]"
    >
      {(run) => (
        <>
          <div className="max-h-[min(22rem,55vh)] overflow-y-auto">
            {phrases.map((phrase) => {
              const next = insertPhrase(value, phrase, group);
              return (
                <button
                  key={phrase}
                  type="button"
                  className={menuItem}
                  disabled={next.text.length > maxLength}
                  onClick={run(() => {
                    pendingSelect.current = next.from;
                    onChange(next.text);
                  })}
                >
                  <StarterText text={phrase} />
                </button>
              );
            })}
          </div>
          <p className="mt-1 border-t border-line px-3 pt-2 pb-1 text-xs text-fg-muted">{p.hint}</p>
        </>
      )}
    </MenuButton>
  );

  return (
    <TextAreaField
      field={field}
      label={label}
      hint={hint}
      rows={rows}
      placeholder={placeholder}
      value={value}
      maxLength={maxLength}
      onChange={onChange}
      labelAction={menu}
      textareaRef={textareaRef}
    />
  );
}
