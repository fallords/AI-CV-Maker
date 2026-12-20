"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { MAX_CUSTOM_SECTIONS, createId } from "@/lib/cv-schema";
import {
  CORE_SECTIONS,
  SECTION_LISTS,
  allSectionsInOrder,
  customSectionKey,
  findCustomSection,
  isBuiltinSection,
  isCoreSection,
  isPersonalFilled,
  isSectionFilled,
  isSectionHidden,
  sectionDomId,
  sectionHasEntries,
  type BuiltinSectionKey,
  type SectionKey,
} from "@/lib/cv-sections";
import { fmt, useI18n } from "@/lib/i18n";
import { ConfirmDialog } from "../ui/Dialog";
import { Check, Chevron, Plus, Trash } from "../ui/Icons";
import { prefersReducedMotion, useFlipList } from "../ui/motion";
import { btn } from "../ui/styles";
import { AddCustomSectionDialog, CustomSectionEditor } from "./CustomSections";
import {
  AwardsSection,
  InterestsSection,
  LanguagesSection,
  OrganizationsSection,
  ReferencesSection,
} from "./ExtraSections";
import {
  CertificationsSection,
  EducationSection,
  ExperienceSection,
  ProjectsSection,
  SkillsSection,
} from "./ListSections";
import { PersonalSection } from "./PersonalSection";
import { builtinSectionTitle } from "./section-titles";
import { SummarySection } from "./SummarySection";
import type { SectionProps } from "./types";

/** Crossed-out eye: marks sections that are hidden from the CV (decorative, paired with text). */
function EyeOff() {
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

/** Key of a panel in the editor: the personal details, or a CV section. */
type PanelKey = SectionKey | "personal";

/** The panel a CV opens on: the first core panel that still needs filling in, else the personal details. */
function defaultOpenPanel(cv: Parameters<typeof allSectionsInOrder>[0]): PanelKey {
  if (!isPersonalFilled(cv)) return "personal";
  const next = allSectionsInOrder(cv).find((key) => isCoreSection(key) && !isSectionFilled(cv, key));
  return next ?? "personal";
}

/**
 * One section of the CV as a collapsible panel on the editor's sheet of paper. The
 * header is a button that opens and closes the body; it carries the section's title,
 * a tick once the section has content and an eye when it is hidden from the CV.
 * Controls that act on the section itself (`actions`) sit beside the button, not in it.
 * A closed panel keeps its fields in the page (`hidden`), so what is typed is never lost.
 */
function FormPanel({
  id,
  title,
  untitled = false,
  filled,
  hiddenFromCV = false,
  open,
  enter,
  onToggle,
  actions,
  flipKey,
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
  flipKey: string;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const panelId = `${id}-panel`;
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-32 border-b border-line last:border-b-0"
      data-flip-key={flipKey}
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

function BuiltinEditor({ sectionKey, ...props }: SectionProps & { sectionKey: BuiltinSectionKey }) {
  switch (sectionKey) {
    case "summary":
      return <SummarySection {...props} />;
    case "experience":
      return <ExperienceSection {...props} />;
    case "education":
      return <EducationSection {...props} />;
    case "projects":
      return <ProjectsSection {...props} />;
    case "skills":
      return <SkillsSection {...props} />;
    case "certifications":
      return <CertificationsSection {...props} />;
    case "organizations":
      return <OrganizationsSection {...props} />;
    case "awards":
      return <AwardsSection {...props} />;
    case "languages":
      return <LanguagesSection {...props} />;
    case "references":
      return <ReferencesSection {...props} />;
    case "interests":
      return <InterestsSection {...props} />;
  }
}

interface FormEntry {
  key: PanelKey;
  domId: string;
  title: string;
  untitled: boolean;
  filled: boolean;
  hidden: boolean;
  node: ReactNode;
  actions?: ReactNode;
}

/** Lets other views (the Check tab) open a panel before they move focus into it. */
export interface CVFormHandle {
  /**
   * Opens the panel whose element id is `domId` ("personal" or a `sectionDomId`), adding an
   * optional section to the list if it isn't shown yet. False when no section has that id.
   */
  openSection: (domId: string) => boolean;
}

/**
 * The CV editor, as an accordion: a progress line, then the personal details and every
 * section in the CV's own order (`allSectionsInOrder`, so the Design tab's order and
 * visibility apply), one panel open at a time, then the control for adding a section.
 *
 * The core sections are always listed. Optional ones are listed once they hold an entry
 * (even an empty one) or are added with "Add a section"; custom sections always are.
 * Each panel's element id is `sectionDomId(key)` and each entry carries `data-item-id`,
 * so other views can jump to them (open the panel first with `CVFormHandle.openSection`).
 */
export function CVForm({ ref, ...props }: SectionProps & { ref?: Ref<CVFormHandle> }) {
  const { cv, dispatch } = props;
  const { t } = useI18n();
  const f = t.form;
  const s = t.sections;
  const c = s.custom;

  const [openKey, setOpenKey] = useState<PanelKey | null>(() => defaultOpenPanel(cv));
  // The panel the person opened themselves, whose body fades in (the first one doesn't).
  const [enterKey, setEnterKey] = useState<PanelKey | null>(null);
  // Optional sections listed in this session even without entries (just added, or emptied since).
  const [added, setAdded] = useState<ReadonlySet<SectionKey>>(
    () => new Set(allSectionsInOrder(cv).filter((key) => sectionHasEntries(cv, key))),
  );
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [customDialog, setCustomDialog] = useState(false);
  const customButtonRef = useRef<HTMLButtonElement>(null);
  const sectionsRef = useRef<HTMLDivElement>(null);
  // Element to focus once the CV change that creates or removes it has rendered.
  const focusRequest = useRef<(() => HTMLElement | null | undefined) | null>(null);
  // Panel whose header should come into view once it has opened.
  const scrollRequest = useRef<string | null>(null);

  const order = allSectionsInOrder(cv);

  // A section that gains entries (from any source) stays listed even if they are removed again.
  const gained = order.filter((key) => !added.has(key) && sectionHasEntries(cv, key));
  if (gained.length > 0) setAdded(new Set([...added, ...gained]));

  const isListed = (key: SectionKey) => isCoreSection(key) || !isBuiltinSection(key) || added.has(key);

  useEffect(() => {
    const find = focusRequest.current;
    if (!find) return;
    const el = find();
    if (!el) return;
    focusRequest.current = null;
    el.focus();
    el.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [cv, openKey]);

  useEffect(() => {
    const domId = scrollRequest.current;
    if (!domId) return;
    scrollRequest.current = null;
    const el = document.getElementById(domId);
    if (!el) return;
    // Only scroll when the header ended up off screen or low down (a panel above it closed).
    const top = el.getBoundingClientRect().top;
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    if (top >= margin && top <= window.innerHeight * 0.4) return;
    el.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [openKey]);

  const toggle = (key: PanelKey, domId: string) => {
    if (openKey === key) {
      setOpenKey(null);
      return;
    }
    setOpenKey(key);
    setEnterKey(key);
    scrollRequest.current = domId;
  };

  useImperativeHandle(
    ref,
    () => ({
      openSection(domId) {
        if (domId === "personal") {
          setOpenKey("personal");
          return true;
        }
        const key = allSectionsInOrder(cv).find((k) => sectionDomId(k) === domId);
        if (!key) return false;
        if (isBuiltinSection(key) && !isCoreSection(key)) setAdded((prev) => new Set([...prev, key]));
        setOpenKey(key);
        return true;
      },
    }),
    [cv],
  );

  const entries: FormEntry[] = [
    {
      key: "personal",
      domId: "personal",
      title: f.personal.title,
      untitled: false,
      filled: isPersonalFilled(cv),
      hidden: false,
      node: <PersonalSection {...props} />,
    },
  ];

  for (const key of order) {
    if (!isListed(key)) continue;
    const hidden = isSectionHidden(cv, key);
    if (isBuiltinSection(key)) {
      entries.push({
        key,
        domId: sectionDomId(key),
        title: builtinSectionTitle(key, t),
        untitled: false,
        filled: isSectionFilled(cv, key),
        hidden,
        node: <BuiltinEditor sectionKey={key} {...props} />,
      });
      continue;
    }
    const section = findCustomSection(cv, key);
    if (!section) continue;
    const title = section.title.trim();
    const shownTitle = title || c.untitled;
    entries.push({
      key,
      domId: sectionDomId(key),
      title: shownTitle,
      untitled: !title,
      filled: isSectionFilled(cv, key),
      hidden,
      node: <CustomSectionEditor section={section} dispatch={dispatch} />,
      actions: (
        <button
          type="button"
          className={`${btn.ghost} shrink-0 px-3 hover:!bg-danger-soft hover:!text-danger-text`}
          aria-label={`${c.deleteSection}: ${shownTitle}`}
          title={c.deleteSection}
          onClick={() => setPendingDelete(section.id)}
        >
          <Trash /> <span className="max-sm:sr-only">{c.deleteSection}</span>
        </button>
      ),
    });
  }

  // Progress over the personal details and the core sections.
  const coreTotal = 1 + CORE_SECTIONS.length;
  const coreDone = (isPersonalFilled(cv) ? 1 : 0) + CORE_SECTIONS.filter((key) => isSectionFilled(cv, key)).length;

  const addable = order.filter((key): key is BuiltinSectionKey => isBuiltinSection(key) && !isListed(key));
  const customAtLimit = cv.customSections.length >= MAX_CUSTOM_SECTIONS;

  const addSection = (key: BuiltinSectionKey) => {
    const id = createId();
    dispatch({ type: "addItem", section: SECTION_LISTS[key][0], id });
    setAdded((prev) => new Set([...prev, key]));
    setOpenKey(key);
    focusRequest.current = () =>
      document.getElementById(sectionDomId(key))?.querySelector<HTMLElement>(`[data-item-id="${id}"] input`);
  };

  const deleting = pendingDelete === null ? undefined : findCustomSection(cv, customSectionKey(pendingDelete));
  const deletingTitle = deleting?.title.trim() ?? "";

  // Sections slide to their new place when their order changes (moved in the Design tab).
  useFlipList(
    sectionsRef,
    entries.map((e) => e.key),
  );

  return (
    <div>
      <div className="pb-4" data-testid="form-progress">
        <p className="text-sm font-medium text-fg">{fmt(s.progress, { done: coreDone, total: coreTotal })}</p>
        <div className="mt-2 h-1 overflow-hidden rounded-[2px] bg-line" aria-hidden="true">
          <div
            className="h-full bg-fg motion-safe:transition-[width] motion-safe:duration-300"
            style={{ width: `${(coreDone / coreTotal) * 100}%` }}
          />
        </div>
      </div>
      <div ref={sectionsRef}>
        {entries.map((e) => (
          <FormPanel
            key={e.key}
            id={e.domId}
            title={e.title}
            untitled={e.untitled}
            filled={e.filled}
            hiddenFromCV={e.hidden}
            open={openKey === e.key}
            enter={enterKey === e.key}
            onToggle={() => toggle(e.key, e.domId)}
            actions={e.actions}
            flipKey={e.key}
          >
            {e.node}
          </FormPanel>
        ))}
      </div>
      <div className="mt-2 border-t border-line-strong pt-8 pb-6" role="group" aria-labelledby="add-section-title">
        <h2 id="add-section-title" className="font-display text-[19px] leading-tight font-semibold text-fg">
          {s.addSection.title}
        </h2>
        <p className="mt-2 max-w-[60ch] text-sm text-fg-muted">{s.addSection.body}</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {addable.map((key) => (
            <li key={key}>
              <button type="button" className={btn.secondary} onClick={() => addSection(key)}>
                <Plus /> {builtinSectionTitle(key, t)}
              </button>
            </li>
          ))}
          <li>
            <button
              ref={customButtonRef}
              type="button"
              className={btn.secondary}
              onClick={() => setCustomDialog(true)}
              disabled={customAtLimit}
            >
              <Plus /> {s.addSection.custom}
            </button>
          </li>
        </ul>
        {customAtLimit && (
          <p className="mt-2 text-sm text-fg-muted">{fmt(s.addCustom.limit, { max: MAX_CUSTOM_SECTIONS })}</p>
        )}
      </div>
      <AddCustomSectionDialog
        cv={cv}
        dispatch={dispatch}
        open={customDialog}
        onClose={() => setCustomDialog(false)}
        onAdded={(sectionId, itemId) => {
          setOpenKey(customSectionKey(sectionId));
          focusRequest.current = () =>
            document
              .getElementById(sectionDomId(customSectionKey(sectionId)))
              ?.querySelector<HTMLElement>(`[data-item-id="${itemId}"] input`);
        }}
      />
      <ConfirmDialog
        open={deleting !== undefined}
        title={c.deleteTitle}
        body={deletingTitle ? fmt(c.deleteBody, { title: deletingTitle }) : c.deleteBodyUntitled}
        confirmLabel={c.deleteSection}
        cancelLabel={c.cancel}
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (deleting) {
            dispatch({ type: "removeCustomSection", id: deleting.id });
            focusRequest.current = () => customButtonRef.current;
          }
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
