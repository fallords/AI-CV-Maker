/**
 * English strings for the CV section editors (new sections, custom sections).
 * Owned by the SECTIONS agent; `sections.id.ts` must provide the same shape. Wired into lib/i18n/en.ts as `t.sections`.
 */
const sections = {
  /** Short note under the heading of a section that is hidden from the CV. */
  hiddenNote: "Hidden from your CV.",
  hiddenHelp: "What you enter here is kept. To show the section again, use the Design tab.",
  /** Screen reader suffix on the header of a section that is hidden from the CV. */
  hiddenNav: "hidden from CV",
  /** Screen reader suffix on the header of a section that has content. */
  filled: "filled",
  /** Progress line above the sections; counts the five core sections only. */
  progress: "{done} of {total} sections filled",
  /** The control under the sections that adds an optional section. */
  addSection: {
    title: "Add a section",
    body: "Only add what helps with the job you’re applying for. Most CVs need just the sections above.",
    custom: "Custom section",
  },
  /**
   * "Add an example line" next to description fields and the summary: fill-in starters
   * from lib/phrases.ts, in the CV's language. `trigger` and `panel` are per field.
   */
  phrases: {
    trigger: {
      experience: "Add an example line",
      projects: "Add an example line",
      organizations: "Add an example line",
      summary: "Add an example sentence",
    },
    panel: {
      experience: "Example lines for work experience",
      projects: "Example lines for projects",
      organizations: "Example lines for organisations and volunteering",
      summary: "Example sentences for your summary",
    },
    hint: "Replace each [blank] with your own details.",
  },
  /** Shown when a list reaches its entry limit. */
  listLimit: "This section has reached the limit of {max} entries.",
  languages: {
    title: "Languages",
    add: "Add language",
    item: "Language",
    name: "Language",
    namePlaceholder: "e.g. English",
    level: "Proficiency (optional)",
    levels: {
      "": "No label",
      basic: "Basic",
      conversational: "Conversational",
      professional: "Professional",
      fluent: "Fluent",
      native: "Native",
    },
    empty: "No languages added yet.",
  },
  organizations: {
    title: "Organisations & volunteering",
    intro: "Student bodies, clubs, community groups and volunteer work.",
    add: "Add organisation",
    item: "Organisation",
    role: "Role",
    rolePlaceholder: "e.g. Treasurer",
    organization: "Organisation",
    location: "Location",
    startDate: "Start date",
    endDate: "End date",
    current: "I’m still active here",
    description: "What you did",
    descriptionHint: "One point per line. Start a line with “-” to make it a bullet point.",
    empty: "No organisations added yet.",
  },
  awards: {
    title: "Awards",
    add: "Add award",
    item: "Award",
    name: "Award",
    namePlaceholder: "e.g. Best Final Project",
    issuer: "Awarded by",
    date: "Date",
    description: "Description",
    descriptionHint: "Optional: what it was for, in a line or two.",
    empty: "No awards added yet.",
  },
  references: {
    title: "References",
    intro: "Ask people before you list them, and only include contact details they’re happy to share.",
    add: "Add reference",
    item: "Reference",
    name: "Name",
    position: "Position",
    organization: "Organisation",
    email: "Email",
    phone: "Phone number",
    relationship: "Relationship",
    relationshipPlaceholder: "e.g. Former manager",
    empty: "No references added yet. Many CVs leave them out until an employer asks.",
  },
  interests: {
    title: "Interests",
    intro: "Optional. A few specific interests can give an interviewer something to ask about.",
    add: "Add interest",
    item: "Interest",
    name: "Interest",
    namePlaceholder: "e.g. Long-distance running",
    empty: "No interests added yet.",
  },
  custom: {
    untitled: "Untitled section",
    sectionTitle: "Section title",
    sectionTitleHint: "Shown as the heading of this section on your CV.",
    titleRequired: "Enter a title, otherwise this section has no heading on your CV.",
    deleteSection: "Delete section",
    deleteTitle: "Delete this section?",
    deleteBody: "The “{title}” section and everything in it will be removed from your CV.",
    deleteBodyUntitled: "This section and everything in it will be removed from your CV.",
    cancel: "Cancel",
    add: "Add entry",
    item: "Entry",
    title: "Title",
    subtitle: "Subtitle",
    subtitleHint: "Optional: for example the organiser, publisher or place.",
    startDate: "Start date",
    endDate: "End date",
    description: "Description",
    descriptionHint: "One point per line. Start a line with “-” to make it a bullet point.",
    empty: "No entries in this section yet.",
  },
  addCustom: {
    dialogTitle: "Add a custom section",
    label: "Section title",
    placeholder: "e.g. Courses",
    required: "Enter a title for the section.",
    existing: "You already have a section called “{title}”.",
    confirm: "Add section",
    cancel: "Cancel",
    limit: "You’ve added {max} custom sections, which is the maximum.",
  },
};

export default sections;
