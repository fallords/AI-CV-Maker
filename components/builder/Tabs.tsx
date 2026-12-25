"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";

export interface TabSpec<T extends string> {
  key: T;
  label: ReactNode;
  /** Element id of the tab button. */
  tabId: string;
  /** Element id of the panel it controls. */
  panelId: string;
}

/**
 * Index tabs (ARIA tabs pattern with a roving tabindex: arrow keys, Home and End move
 * between tabs and select them). Text on the table with a rule along the bottom; the
 * selected tab is ink with a 2px ink bar on that rule. Put the tab list directly on top of
 * the panel it controls.
 *
 * `segmented`: the same tabs drawn as a two-way switch on paper (ink outline, the selected
 * option filled with ink), for a choice that has no panel directly below it.
 */
export function Tabs<T extends string>({
  label,
  tabs,
  selected,
  onSelect,
  className = "",
  segmented = false,
}: {
  label: string;
  tabs: TabSpec<T>[];
  selected: T;
  onSelect: (key: T) => void;
  className?: string;
  segmented?: boolean;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex((tab) => tab.key === selected);
    let next: number | null = null;
    if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next === null) return;
    e.preventDefault();
    onSelect(tabs[next].key);
    const id = tabs[next].tabId;
    Array.from(listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])
      .find((el) => el.id === id)
      ?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      className={`flex ${segmented ? "rounded-[4px] border border-fg" : "items-end gap-6 border-b border-line-strong"} ${className}`}
      onKeyDown={onKeyDown}
    >
      {tabs.map((tab) => {
        const active = tab.key === selected;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            id={tab.tabId}
            aria-selected={active}
            aria-controls={tab.panelId}
            tabIndex={active ? 0 : -1}
            onClick={() => onSelect(tab.key)}
            className={
              segmented
                ? `inline-flex min-h-10 flex-1 items-center justify-center gap-2 px-4 text-sm font-medium first:rounded-l-[3px] last:rounded-r-[3px] motion-safe:transition-colors motion-safe:duration-150 ${
                    active ? "bg-accent text-accent-fg" : "bg-surface text-fg hover:bg-overlay"
                  }`
                : `-mb-px inline-flex min-h-11 items-center gap-2 rounded-t-[2px] border-b-2 text-[15px] font-medium motion-safe:transition-colors motion-safe:duration-150 ${
                    active ? "border-fg text-fg" : "border-transparent text-table-ink hover:border-line-strong hover:text-fg"
                  }`
            }
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
