export type ComponentPageFeature = {
  title: string;
  description: string;
};

export type ComponentUsageNote = {
  title: string;
  description: string;
};

export type ComponentPageContent = {
  summary: string;
  whenToUse: string[];
  featureHighlights: ComponentPageFeature[];
  usageNotes: ComponentUsageNote[];
  demoIntro: string;
  apiIntro: string;
};

type ComponentPageContentInput = {
  id: string;
  name: string;
  kind: string;
  category: string;
  source: string;
  scenarios: string[];
  keyProps: string[];
};

type ComponentFamily =
  | "art"
  | "data"
  | "display"
  | "feedback"
  | "form"
  | "infrastructure"
  | "layout"
  | "navigation"
  | "overlay"
  | "workflow";

const dataIds = new Set([
  "calendar",
  "descriptions",
  "list",
  "statistic",
  "table",
  "timeline",
  "transfer",
  "tree",
  "watermark",
  "dm-table",
  "dm-pro-table",
  "dm-tree",
  "dm-status",
  "dm-infinite-scroll",
]);

const displayIds = new Set([
  "avatar",
  "badge",
  "card",
  "chat",
  "collapse",
  "divider",
  "empty",
  "image",
  "markdown",
  "progress",
  "qr-code",
  "result",
  "skeleton",
  "spin",
  "tag",
  "typography",
]);

const feedbackIds = new Set([
  "alert",
  "app",
  "message",
  "modal",
  "notification",
  "popconfirm",
  "tour",
  "dm-message",
]);

const formIds = new Set([
  "auto-complete",
  "button",
  "cascader",
  "checkbox",
  "color-picker",
  "date-picker",
  "date-time-picker",
  "date-time-range-picker",
  "form",
  "input",
  "otp-input",
  "input-number",
  "mentions",
  "radio",
  "rate",
  "segmented",
  "select",
  "slider",
  "switch",
  "swap",
  "time-picker",
  "tree-select",
  "upload",
  "dm-query",
  "dm-search",
]);

const layoutIds = new Set([
  "col",
  "flex",
  "grid",
  "layout",
  "console-page",
  "row",
  "space",
  "splitter",
  "dm-layout",
  "dm-splitter",
  "dm-truncate",
]);

const navigationIds = new Set([
  "anchor",
  "affix",
  "back-top",
  "breadcrumb",
  "carousel",
  "dropdown",
  "float-button",
  "fab",
  "megamenu",
  "menu",
  "pagination",
  "steps",
  "tabs",
  "dm-breadcrumb",
  "dm-menu",
  "dm-pagination",
  "dm-tabs",
  "dm-page-header",
  "dm-toolbar",
]);

const overlayIds = new Set(["drawer", "popover", "tooltip", "dm-drawer"]);

const composerPageContent = new Map<string, ComponentPageContent>([
  [
    "chat-session-composer",
    {
      summary:
        "ChatSessionComposer is a controlled semantic-document composer backed by a native textarea and a typed host admission/recovery contract. The existing string-based Chat.Composer API remains available.",
      whenToUse: [
        "Use it for text-only conversations that need explicit accepted, rejected and unknown outcomes without loading the optional editor runtime.",
        "Keep storage, upload preparation, command policy and recovery ownership in your application.",
      ],
      featureHighlights: [
        {
          title: "One controlled document",
          description:
            "Supply value and echo onDocumentChange updates with their origin and revision. Enter adds a line; Cmd/Ctrl+Enter submits by default.",
        },
        {
          title: "Recovery and attachments",
          description:
            "Pending admission leaves editing available. Late acceptance preserves newer edits and attachment occurrences; unknown outcomes retain their immutable submission snapshot and stable ID.",
        },
      ],
      usageNotes: [
        {
          title: "Required host",
          description:
            "Provide scope, draftKey, host and a controlled value. The host owns capabilities and a recovery owner that outlives the editor; transport success alone is not typed admission.",
        },
        {
          title: "Structured draft preservation",
          description:
            "The native textarea cannot edit reference, quote or claimed-command nodes. Such documents remain recoverable behind a readable preview and explicit JSON export instead of being flattened.",
        },
        {
          title: "Optional draft storage",
          description:
            "draftAdapter loads scoped drafts automatically. Save draft explicitly; restoration uses a new controlled revision. Files require reattachment unless the host declares their handles recoverable.",
        },
        {
          title: "Stylesheet",
          description:
            "Import @duskmoon-dev/components/styles.css once. Root and /chat consumers do not load Lexical.",
        },
      ],
      demoIntro:
        "The live in-memory host demonstrates rejection, response loss, reconciliation, explicit draft saving/remount, attachment retry and independent Stop. It performs no backend execution and promises no durable storage.",
      apiIntro:
        "ChatSessionComposerProps and ChatSessionComposerHandle are read from the public semantic-composer type module. Imported host, document and provider types remain editor-independent.",
    },
  ],
  [
    "rich-chat-composer",
    {
      summary:
        "RichChatComposer adds atomic references, claimed leading commands and attributed quotes to the same controlled semantic document and host lifecycle as ChatSessionComposer.",
      whenToUse: [
        "Use the optional /chat/rich entry when references or quotes must retain stable identities through editing, clipboard operations and admission.",
        "Use host-provided providers to resolve authorized references and distinguish prompt commands from non-prompt actions.",
      ],
      featureHighlights: [
        {
          title: "Semantic editing",
          description:
            "Reference/quote occurrences preserve their provider identities and attribution. Claimed commands retain identity with empty arguments; deleting the command token exits command mode.",
        },
        {
          title: "Editor-owned history",
          description:
            "Controlled echoes preserve selection and undo history. Explicit replace, restore, clear and scope changes reset editor history; durable undo across remounts is not promised.",
        },
      ],
      usageNotes: [
        {
          title: "Optional entry and peers",
          description:
            "Import RichChatComposer only from @duskmoon-dev/components/chat/rich. Install lexical, @lexical/history and @lexical/plain-text at the matching pinned version 0.53.0; keep one runtime in the consuming application.",
        },
        {
          title: "One semantic input",
          description:
            "RichChatComposerProps aliases ChatSessionComposerProps. Echo document updates directly; do not round-trip structured drafts through a separately controlled string or Lexical JSON.",
        },
        {
          title: "Clipboard and failure recovery",
          description:
            "Composer-aware copy/paste retains semantic nodes and creates new occurrence IDs; external plain text remains text. An unavailable editor preserves the original document with an explicit JSON export.",
        },
        {
          title: "Host boundaries",
          description:
            "The host supplies command meaning, reference authorization, uploads, settings and typed receipts. The live preview is a page-lifetime fake host, not a model or backend integration.",
        },
      ],
      demoIntro:
        "The live rich preview exercises references, quotes, claimed commands, editable skills, uncertain admission, running-turn intents and authoritative queue/settings updates. Start a demo turn to expose follow-up and steer controls.",
      apiIntro:
        "RichChatComposerProps shares the full ChatSessionComposerProps interface below. The public handle contains semantic operations and exposes no Lexical classes or node keys.",
    },
  ],
  [
    "chat-authoritative-queue",
    {
      summary:
        "ChatAuthoritativeQueue presents the host's queue projection and capability-gated edit, remove and promote actions without implementing a scheduler.",
      whenToUse: [
        "Use it when the backend exposes authoritative queue items, revisions and mutation acknowledgments.",
        "Keep Chat.Queue for applications that already own queue rendering and callback policy; its existing API remains supported.",
      ],
      featureHighlights: [
        {
          title: "Canonical reconciliation",
          description:
            "Actions capture the relevant revision and item/turn identity. Pending controls do not optimistically dequeue; the host's returned projection determines visible membership.",
        },
        {
          title: "Safe document edits",
          description:
            "Text edits preserve portable document semantics. Structured edits require the explicit renderDocumentEditor slot, and attachment ownership stays with the host.",
        },
      ],
      usageNotes: [
        {
          title: "Capabilities",
          description:
            "Supply projection, capabilities, onMutation and onProjection. Unsupported operations stay unavailable; targetTurnId is required for promoting an item into an active turn.",
        },
        {
          title: "Stale and consumed items",
          description:
            "The backend decides what happens if an item starts execution while an editor is open. Apply canonical rejected/conflicting projections as well as accepted ones; do not fabricate a local restore or dequeue.",
        },
        {
          title: "Live host controls",
          description:
            "In the preview, start a demo turn and submit a follow-up before trying queue edits, removal or promotion. Acknowledgments change the same host projection shown above the queue.",
        },
        {
          title: "Stylesheet",
          description:
            "Import @duskmoon-dev/components/styles.css once; queue presentation uses the shared Core classes.",
        },
      ],
      demoIntro:
        "The live fake host creates queued follow-ups only after admission, then applies revision-checked queue mutations. The surrounding rich composer supplies structured examples; no production scheduling capability is implied.",
      apiIntro:
        "ChatAuthoritativeQueueProps and ComposerQueueEditorProps are read from ComposerQueue.types.ts. Portable queue projection and mutation shapes come from the shared Composer protocol types.",
    },
  ],
  [
    "composer-settings",
    {
      summary:
        "ComposerSettings presents host-owned model, reasoning or policy choices and keeps their selected values authoritative until the host applies an acknowledged change.",
      whenToUse: [
        "Use it for reusable composer settings whose availability and selected values come from the application or backend.",
        "Supply explicit unavailable reasons and acknowledgment handlers instead of treating selection as backend configuration success.",
      ],
      featureHighlights: [
        {
          title: "Controlled choices",
          description:
            "Each setting supplies its current value and choices. Selecting a candidate records pending state while the displayed selected value remains bound to host props.",
        },
        {
          title: "Revision-safe requests",
          description:
            "Requests capture scope, setting identity and expected revision. Rejected or stale responses cannot falsely confirm a setting; scope changes abort pending work.",
        },
      ],
      usageNotes: [
        {
          title: "Apply host state",
          description:
            "Provide scopeKey, revision, settings, onRequest and onAcknowledged. Apply acknowledged values to your authoritative state and pass new props; the component does not configure a model or backend itself.",
        },
        {
          title: "Unavailable settings",
          description:
            "Use unavailableReason on a setting or choice to explain missing capabilities. The live Restricted model choice deliberately returns a rejection while retaining the previous model.",
        },
        {
          title: "Submission options",
          description:
            "If a selected setting affects requests, supply the acknowledged value in the composer's options. The submission controller snapshots those options with the logical request.",
        },
        {
          title: "Stylesheet",
          description:
            "Import @duskmoon-dev/components/styles.css once. The settings use the existing controlled Select presentation.",
        },
      ],
      demoIntro:
        "The live fake host delays model acknowledgments. Choose Fast to see an acknowledged change or Restricted to see a rejected change; neither choice executes a model.",
      apiIntro:
        "ComposerSettingsProps and its setting, choice, request and result types are read from ComposerQueue.types.ts. Queue-only editor props are omitted from this settings reference.",
    },
  ],
]);

const purposeById: Record<string, string> = {
  affix:
    "pins supporting actions or navigation to the viewport while the surrounding document continues to scroll.",
  alert:
    "communicates important inline status, validation, or operational messages without interrupting the current workflow.",
  anchor:
    "builds in-page navigation for long documentation or settings screens.",
  app: "provides application-level holders for message and notification APIs.",
  "auto-complete":
    "pairs text entry with suggested options for searchable pickers and command inputs.",
  avatar:
    "represents a person, team, object, or entity in compact UI surfaces.",
  "back-top": "gives long pages a persistent return-to-top affordance.",
  badge:
    "adds short status, count, or classification markers around nearby content.",
  breakpoint:
    "names the responsive screen sizes used by Grid hooks and queries.",
  breadcrumb:
    "shows the current location in a nested route or information hierarchy.",
  button: "triggers primary, secondary, destructive, or icon-only actions.",
  calendar:
    "renders date-oriented browsing and selection with month and year modes.",
  card: "groups related content and actions into a small self-contained surface.",
  chat: "composes unboxed agent answers, native activity disclosures, collapsible user bubbles, controlled waiting queues, and native or controlled composers.",
  "console-page":
    "arranges an app bar, sidebar, workspace, and native mobile navigation in a responsive shell.",
  carousel:
    "cycles through a limited set of panels while keeping one panel in focus.",
  cascader:
    "selects a value from a nested hierarchy without exposing the whole tree at once.",
  checkbox: "captures independent boolean or multi-select choices.",
  col: "defines responsive grid columns inside row-based layouts.",
  collapse:
    "hides and reveals optional sections without leaving the current page.",
  "color-picker":
    "captures theme colors, brand swatches, or user-selected color values.",
  "config-provider": "passes component configuration through a subtree.",
  "data-grid":
    "presents records with search, filters, sorting, and column settings.",
  "date-picker":
    "chooses a calendar date or an ordered date range, with year navigation and an Apply action.",
  "date-time-picker":
    "chooses a local date and time, with an explicit Apply action and configurable bounds.",
  "date-time-range-picker":
    "chooses two independent local datetimes in one field, with configurable quick ranges and a single Apply action.",
  descriptions:
    "presents labeled record fields for summaries, details, and review screens.",
  divider: "separates dense content while preserving visual rhythm.",
  "dm-auxiliary":
    "shows supporting content with optional actions and a close control.",
  "dm-breadcrumb":
    "shows page location with compact trails and optional stored navigation history.",
  "dm-drawer":
    "opens a side panel with configurable footer and submit controls.",
  "dm-infinite-scroll":
    "loads more content as a scroll container approaches its threshold.",
  "dm-layout":
    "combines menus, breadcrumbs, and collapsible navigation in an application shell.",
  "dm-menu":
    "renders navigation from menu schemas with product branding and click callbacks.",
  "dm-message":
    "shows transient success, error, warning, info, and loading feedback.",
  "dm-page-header":
    "frames a page title with breadcrumbs, back navigation, and extra actions.",
  "dm-pagination":
    "moves through result pages with optional refresh, selection totals, and responsive controls.",
  "dm-pro-table":
    "presents records with a title bar, toolbar actions, and column controls.",
  "dm-provider":
    "applies shared theme, locale, direction, and component configuration to a subtree.",
  "dm-query":
    "builds a query form from field definitions with search and reset controls.",
  "dm-search":
    "collects table filters across text, choice, date, and custom fields.",
  "dm-splitter": "resizes panels with optional saved sizes and reset controls.",
  "dm-status":
    "shows empty, loading, error, or success content in a consistent status panel.",
  "dm-table":
    "presents typed tabular records with search, pagination, and column controls.",
  "dm-tabs":
    "switches among related panels with optional paths and card styling.",
  "dm-toolbar":
    "groups primary and secondary actions, including overflow menus.",
  "dm-tree":
    "browses hierarchical records with selection and contextual toolbar actions.",
  "dm-truncate":
    "shortens long text with overflow details, tooltips, and optional copying.",
  drawer: "opens side-panel workflows without replacing the underlying screen.",
  dropdown: "attaches contextual action menus to a compact trigger.",
  empty: "explains an empty content state and gives the user a next step.",
  flex: "arranges inline or wrapping content with a small layout API.",
  "float-button":
    "keeps a high-priority shortcut available over the page content.",
  fab: "places a primary action or native popover speed dial near a viewport edge.",
  form: "coordinates form state, validation, field layout, and submit handling.",
  "get-dm-theme":
    "reads the current DuskMoon prefix, color tokens, and component theme values.",
  "get-prop": "extracts the type of a named property from another type.",
  "get-props": "infers the React props type accepted by a component.",
  "get-ref": "infers the ref target type accepted by a component.",
  grid: "exposes responsive breakpoint information for adaptive layouts.",
  image: "renders images with preview and placeholder behavior.",
  input: "captures short text, search, password, and textarea input.",
  "otp-input":
    "captures an OTP or PIN through one native text input and decorative slots.",
  "input-number": "captures bounded numeric values with step controls.",
  layout:
    "composes application shells with header, sider, content, and footer regions.",
  list: "renders repeated records with item metadata and secondary actions.",
  markdown:
    "renders Markdown content with GitHub-flavored syntax, front matter, color previews, and configurable soft line breaks.",
  mentions: "captures text input with mention suggestions.",
  menu: "renders structured navigation or action lists.",
  megamenu: "groups navigation links in browser-managed popover panels.",
  message: "shows transient global feedback after user actions.",
  modal: "blocks for confirmation, focused forms, and critical decisions.",
  notification: "shows global notices that need more context than a message.",
  "on-dm-theme-update":
    "subscribes to theme changes and returns a function to unsubscribe.",
  pagination: "moves through large result sets with page and size controls.",
  popconfirm: "asks for confirmation around a risky inline action.",
  popover: "shows rich contextual content attached to a trigger.",
  progress: "visualizes completion, loading, or capacity state.",
  "qr-code": "encodes a URL or payload for handoff to another device.",
  radio: "captures one choice from a mutually exclusive set.",
  rate: "captures or displays simple rating values.",
  result: "summarizes the outcome of a completed workflow.",
  row: "creates guttered horizontal grid layouts.",
  segmented: "switches between a small number of sibling modes.",
  select: "chooses one or more values from a bounded option set.",
  swap: "switches between two decorative indicators using one native checkbox.",
  "set-dm-prefix-cls":
    "sets the DuskMoon CSS class prefix and notifies theme listeners.",
  "set-dm-primary-color":
    "sets the primary color token and notifies theme listeners.",
  skeleton:
    "shows a stable loading placeholder that matches the future content shape.",
  slider: "captures a value or range on a continuous scale.",
  space: "applies consistent spacing between neighboring elements.",
  spin: "shows local loading state for a pending operation.",
  splitter: "creates resizable panels for workspace-style layouts.",
  statistic: "emphasizes a metric, count, or countdown.",
  steps: "shows progress through an ordered workflow.",
  switch: "toggles an immediate on/off setting.",
  table:
    "renders structured data with columns, sorting, filters, selection, and pagination.",
  tabs: "switches between related content panels in the same context.",
  tag: "labels records with compact metadata or removable filters.",
  theme:
    "exposes default tokens, theme algorithms, and current design token helpers.",
  "time-picker":
    "chooses a local clock time or an ordered time range using hours, minutes, and seconds.",
  timeline: "shows ordered events, milestones, or audit history.",
  tooltip: "adds short explanatory text to compact controls.",
  tour: "walks users through key areas of an interface.",
  transfer: "moves records between available and selected lists.",
  tree: "renders hierarchical data with selection, expansion, and checking.",
  "tree-select": "combines tree selection with compact form input behavior.",
  typography:
    "standardizes text, title, paragraph, link, copy, edit, and ellipsis behavior.",
  "unstable-set-render":
    "registers an override for rendering content into a DOM container.",
  upload:
    "collects files with validation, file-list management, and custom request hooks.",
  "use-persisted-page-size":
    "manages page size state and optionally saves it in local storage.",
  version: "provides the current DuskMoon React package version.",
  watermark: "adds repeated ownership or confidentiality marks behind content.",
};

function familyFor(input: ComponentPageContentInput): ComponentFamily {
  if (input.kind === "art-component") return "art";
  if (input.kind === "infrastructure-export") return "infrastructure";
  if (input.kind === "dm-workflow-component") return "workflow";
  if (dataIds.has(input.id)) return "data";
  if (displayIds.has(input.id)) return "display";
  if (feedbackIds.has(input.id)) return "feedback";
  if (formIds.has(input.id)) return "form";
  if (layoutIds.has(input.id)) return "layout";
  if (navigationIds.has(input.id)) return "navigation";
  if (overlayIds.has(input.id)) return "overlay";
  return "display";
}

function featureHighlightsFor(
  input: ComponentPageContentInput,
  family: ComponentFamily,
): ComponentPageFeature[] {
  const scenarioFeature = input.scenarios[0]
    ? {
        title: "Covered behavior",
        description: input.scenarios[0],
      }
    : null;

  const keyApiFeature =
    input.keyProps.length > 0
      ? {
          title: "Primary API surface",
          description: `${input.name} is most often configured through ${input.keyProps
            .slice(0, 4)
            .map((prop) => `\`${prop}\``)
            .join(", ")}.`,
        }
      : null;

  const familyFeatures: Record<ComponentFamily, ComponentPageFeature[]> = {
    art: [
      {
        title: "CSS-art wrapper",
        description:
          "Renders the matching @duskmoon-dev/css-art scene through a typed React component.",
      },
      {
        title: "Accessible decoration",
        description:
          "Defaults to decorative output while allowing aria labels and roles when the scene carries meaning.",
      },
    ],
    data: [
      {
        title: "Structured records",
        description:
          "Designed for repeated or hierarchical content where users scan, compare, and inspect details.",
      },
      {
        title: "Stateful interactions",
        description:
          "Documents the props that control sorting, selection, expansion, pagination, or value changes where available.",
      },
    ],
    display: [
      {
        title: "Visual hierarchy",
        description:
          "Focuses on status, metadata, empty/loading states, or content grouping without owning application state.",
      },
      {
        title: "Theme integration",
        description:
          "Uses DuskMoon tokens so the component follows the active docs theme.",
      },
    ],
    feedback: [
      {
        title: "User feedback",
        description:
          "Covers transient, inline, or blocking feedback patterns for user actions and system status.",
      },
      {
        title: "Action recovery",
        description:
          "Shows how the component keeps next actions visible after success, warning, or failure states.",
      },
    ],
    form: [
      {
        title: "Controlled and uncontrolled usage",
        description:
          "Documents default values, value props, and change callbacks for form integration.",
      },
      {
        title: "Validation state",
        description:
          "Surfaces status, size, disabled, and option data patterns where the component supports them.",
      },
    ],
    infrastructure: [
      {
        title: "Package helper",
        description:
          "Explains the exported helper, hook, or type and where it fits in app setup code.",
      },
      {
        title: "Non-visual API",
        description:
          "Provides typed usage examples even when there is no rendered component preview.",
      },
    ],
    layout: [
      {
        title: "Composition primitive",
        description:
          "Documents spacing, responsive behavior, and nested regions used to build larger screens.",
      },
      {
        title: "Stable geometry",
        description:
          "Examples keep predictable dimensions so the surrounding UI does not jump while content changes.",
      },
    ],
    navigation: [
      {
        title: "Wayfinding",
        description:
          "Covers the route, section, step, or action-list patterns that help users move through an interface.",
      },
      {
        title: "Current state",
        description:
          "Shows selected, active, open, or current props where the component exposes them.",
      },
    ],
    overlay: [
      {
        title: "Contextual surface",
        description:
          "Documents trigger, placement, and open-state patterns for content rendered above the page.",
      },
      {
        title: "Dismissal behavior",
        description:
          "Highlights controlled state and close callbacks where overlays expose them.",
      },
    ],
    workflow: [
      {
        title: "DuskMoon workflow wrapper",
        description:
          "Wraps lower-level primitives into a higher-level DuskMoon-prefixed workflow API.",
      },
      {
        title: "Application defaults",
        description:
          "Examples show the defaults and composition points expected by internal DuskMoon app screens.",
      },
    ],
  };

  return [
    ...familyFeatures[family],
    ...(keyApiFeature ? [keyApiFeature] : []),
    ...(scenarioFeature ? [scenarioFeature] : []),
  ].slice(0, 4);
}

function whenToUseFor(
  input: ComponentPageContentInput,
  family: ComponentFamily,
): string[] {
  const useCases: Record<ComponentFamily, string[]> = {
    art: [
      "Use it when a page needs a reusable DuskMoon visual asset rendered from CSS rather than an image.",
      "Keep it decorative unless the illustration carries information that must be announced.",
    ],
    data: [
      "Use it when users need to scan structured content and act on individual records.",
      "Prefer it over ad hoc markup when the content has repeatable fields, hierarchy, or navigation state.",
    ],
    display: [
      "Use it to clarify state, metadata, content hierarchy, or loading without creating a new workflow.",
      "Pair it with semantic content so visual treatment never becomes the only source of meaning.",
    ],
    feedback: [
      "Use it immediately after user actions or system checks that need visible confirmation.",
      "Choose the least interruptive feedback surface that still makes the state clear.",
    ],
    form: [
      "Use it inside forms, filters, settings, and any workflow that captures user input.",
      "Prefer controlled props when the value must stay synchronized with application state.",
    ],
    infrastructure: [
      "Use it in setup, integration, or type-level code rather than as visible page content.",
      "Keep usage close to the application boundary so global configuration remains easy to audit.",
    ],
    layout: [
      "Use it to build predictable page, toolbar, panel, or grid structure.",
      "Keep layout primitives responsible for geometry and let child components own behavior.",
    ],
    navigation: [
      "Use it when users need to move between sections, pages, steps, or contextual actions.",
      "Expose current and disabled state so navigation remains clear to keyboard and screen-reader users.",
    ],
    overlay: [
      "Use it when supporting content should stay attached to a trigger or task context.",
      "Prefer controlled open state when the surrounding workflow needs to react to dismissal.",
    ],
    workflow: [
      "Use it in DuskMoon application screens that need a packaged, opinionated workflow component.",
      "Reach for the lower-level standard component when the screen needs custom composition.",
    ],
  };

  return useCases[family];
}

function usageNotesFor(
  input: ComponentPageContentInput,
  family: ComponentFamily,
): ComponentUsageNote[] {
  const importNote =
    input.kind === "art-component"
      ? {
          title: "Stylesheet",
          description:
            "Import @duskmoon-dev/art-components/styles.css once before rendering art components.",
        }
      : {
          title: "Stylesheet",
          description:
            "Import @duskmoon-dev/components/styles.css once in the app or docs shell.",
        };
  const artContractNotes: Record<string, ComponentUsageNote> = {
    "art-circular-gallery": {
      title: "Native gallery",
      description:
        "The upstream arc uses 20 cards and CSS Motion Path, :has(), @property, and Anchor Positioning. Omit href to open each card's native hash preview; custom href values navigate normally. The published card-width default is 0.09 times scene size. CSS Art 1.20.7 fixes native preview centering; use that version or later to receive the fix.",
    },
    "art-csswitch": {
      title: "Responsive controls",
      description:
        "Console modes follow viewport breakpoints at 1010, 670, 460, and 360px, independently of size. Named native buttons show press feedback; application actions belong to the consuming app.",
    },
    "art-snowball-preloader": {
      title: "Mask background",
      description:
        "Set --art-snowball-preloader-bg to match the surrounding background. The mask needs CSS relative-color support and its texture loads from upstream's external URL. Add a separate status message to announce loading.",
    },
    "art-gemini-input": {
      title: "Native textarea",
      description:
        "Auto-growth uses field-sizing: content with rows=1 by default. Name the textarea through textareaProps or an associated label. Actions are consumer-owned; use button props for callbacks or an explicit submit type. Parent disabled disables the field and both buttons.",
    },
    "art-plasma-ball": {
      title: "Native checkbox",
      description:
        "Use checked/defaultChecked and onCheckedChange for state. inputProps forwards native disabled, form and accessible-name attributes. Checked state activates the rays; hovering attracts them. hideBase moves the native toggle over the ball.",
    },
  };
  const stateNote: ComponentUsageNote =
    family === "infrastructure"
      ? {
          title: "Runtime placement",
          description:
            "Use helper exports at application setup boundaries or in typed utility modules.",
        }
      : {
          title: "State",
          description:
            "Start with default props for static examples, then switch to controlled props when state must be shared.",
        };
  const themeNote: ComponentUsageNote =
    family === "art"
      ? {
          title: "Sizing",
          description:
            "Use the size prop and CSS custom properties to adapt the scene without replacing markup.",
        }
      : {
          title: "Theme",
          description:
            "The preview inherits the active DuskMoon data-theme value from the docs layout.",
        };

  return [
    importNote,
    stateNote,
    themeNote,
    ...(artContractNotes[input.id] ? [artContractNotes[input.id]] : []),
  ];
}

export function componentPageContentFor(
  input: ComponentPageContentInput,
): ComponentPageContent {
  const composer = composerPageContent.get(input.id);
  if (composer) return composer;
  const family = familyFor(input);
  const purpose =
    purposeById[input.id] ??
    (input.kind === "art-component"
      ? `renders the ${input.name} CSS-art scene as a reusable React component.`
      : `documents the ${input.name} export from ${input.source}.`);

  return {
    summary: `${input.name} ${purpose}`,
    whenToUse: whenToUseFor(input, family),
    featureHighlights: featureHighlightsFor(input, family),
    usageNotes: usageNotesFor(input, family),
    demoIntro:
      family === "infrastructure"
        ? "These examples focus on typed integration because the export does not render a component preview."
        : "Feature demos are authored for the component page, then supplemented with behavior scenarios from the component test coverage.",
    apiIntro:
      input.keyProps.length > 0
        ? `The API reference below lists every parsed exported type or interface for ${input.name}. Start with ${input.keyProps
            .slice(0, 4)
            .map((prop) => `\`${prop}\``)
            .join(", ")} for common usage.`
        : `The API reference below lists every parsed exported type or interface for ${input.name}.`,
  };
}
