# Mobile UI design policy

Read this before designing or changing any application interface. These are product
rules for Senswave mobile; apply Material Design 3 guidance through our existing
components and brand.

Durable users, goals and platform scope live in [PRODUCT.md](../../PRODUCT.md).
Impeccable's new-screen workflow default lives in
[config.json](../../.impeccable/config.json); explicit task instructions override
that default.

## Responsibilities and decision order

Material Design 3 defines interaction, hierarchy, navigation, adaptive layout,
states, touch ergonomics, feedback, motion and accessibility. Senswave's existing
shadcn-based web product defines visual language: semantic colors, typography,
radii and component appearance. Do not import Material palettes or recreate
Google's component visuals unless explicitly requested.

Resolve decisions in this order:

1. User task and information hierarchy.
2. Accessibility and usability.
3. Android/iOS conventions.
4. Material Design 3 interaction and layout guidance.
5. Established Senswave product patterns.
6. Existing components and primitives.
7. Decoration.

Accessibility and task completion take priority over matching a visual pattern.

## Implementation boundaries

All active next-dev screens, subforms, overlays and recovery states use the current native design system. Shared wrapper names or preserved APIs do not authorize legacy rendering. DefaultHeader, Button, Input, InputNumber, PasswordInput, IconSelector and SenswaveModal render only the current system. Legacy preview tiles and Dialog are retired.

Global RootToast, RootSiblingParent and automatic error-driven Keyboard.dismiss are retired on every route, including new/unknown routes and delayed responses. Feedback belongs to its form, list, Result or dashboard. Home initialization distinguishes a confirmed 404 from a read failure, preserves cached data on failure and offers local Retry. Keep the dashboard-scoped WidgetCommandSnackbar and the Home device-list tile snackbar.

- Auth, home selection, creation and settings use local React Native Reusables components in
  `src/components/ui`. These render native controls. Keep imports local; use
  `next-frontend/apps/web` as a visual reference, without importing its DOM components.
- App components use `FC`/`FC<Props>` and interface props. Copied React Native
  Reusables primitives keep upstream signatures.
- Screen styling uses `StyleSheet.create()` and `useTheme()` colors. Reusables
  primitives use NativeWind; root CSS variables derive from the same `ThemeProvider`.
  Keep the current brand palette, radii, typography and touch targets.
- Authentication, HTTP calls, Google OAuth and SecureStore use the existing native
  providers. Validate beside the fields and at the provider boundary.
- Configure new Reusables primitives through `components.json`; inspect the local
  component before copying another one. Install only the primitives a screen needs.

## Screen hierarchy and actions

- Every screen has one clear purpose. Identify essential information, the primary
  action, secondary actions and navigation before choosing a layout.
- Keep the primary action obvious; give equal emphasis only to equally important
  actions. Place actions next to the object or content they affect. In read recovery,
  Retry is primary and Return is outlined; Return stays primary when it is the only action.
  Let long recovery content scroll within the available window.
- Use progressive disclosure for advanced controls. Group related content by
  proximity and consistent spacing before adding cards, borders or separators.
- Space between groups should make their hierarchy clear. Auth, reset and invitation
  screens own their layouts. Keep fields and actions in one keyboard-aware scrolling
  page; use growing content or `marginTop: "auto"` for bottom placement on tall screens.
  Actions stay reachable on short windows and with large text. Do not measure a shared
  footer, nest keyboard-avoiding containers or hide submit actions while editing.
  Back stays beside the header; password visibility stays beside the field.
  Apply gaps to visible form groups, not the keyboard-aware scroll content itself:
  the keyboard library appends a technical spacer that must not receive a group gap.
- Distinguish destructive actions through wording, semantics and styling. Use
  confirmation or undo when needed to prevent irreversible data loss.
- Ambiguous icons need visible labels; every icon-only action needs an accessible
  name. Do not add a floating/fixed action without a frequent, important task.

## Adaptive layout and mobile ergonomics

- Start with the smallest supported window. Use available width, not device names,
  and adapt at breakpoints; do not proportionally shrink desktop UI.
- On wider windows, constrain text/form width and reorganize content or navigation
  when it improves the task. Use multiple panes only when simultaneous context helps.
  Do not stretch a narrow form across a tablet.
- Reuse existing spacing scales and typography. Handle orientation, split screen,
  long translations and larger system text without clipping essential content.
- Respect safe areas, cutouts, gesture regions and system bars. Match their surfaces
  to the screen and keep system-bar icons legible in light and dark mode.
- `AlertDialogOverlay` owns dialog insets on all four edges and bounds the content
  to that viewport. Native dialog actions stay vertical at every window width;
  callers keep their scrollable body and mutation handlers. Do not pad the same
  native modal host with a second set of insets.
- Touch targets must have at least a 48 × 48 dp effective area. A smaller visible
  icon is fine inside that target; padded or expanded targets must not overlap.
- The keyboard must not cover the focused input or required action. Use the
  existing keyboard-aware container and scrolling, correct input types, autofill,
  and Next/Done/Go actions appropriate to the form.

## Navigation and overlays

- Navigation follows information architecture. Keep frequent destinations easy to
  reach, make the current location clear and distinguish navigation from mutations.
- Preserve Expo Router history, Android hardware/predictive Back behavior supported
  by the app, and iOS back gestures.
- Back closes a transient overlay before leaving its underlying screen. Dismissal,
  outside taps and unsaved-input handling must be predictable.
- Home keeps its shared exit confirmation mounted while loading, empty, failed
  or populated. Android Back opens it in each state; Cancel/Back closes it, Exit
  calls the platform exit handler, and blur dismisses the confirmation.
- Use a dialog for a focused decision, a sheet/drawer for temporary contextual
  content, and a separate screen or inline flow for a complex or multi-step task.
- Avoid stacked modals. Manage focus on open/close and expose a usable dismiss action.
  Use existing native modal/menu providers or appropriate native primitives.

## Forms, feedback and state

Validate consumed read fields before mounting previews, widget forms or broker
settings. Invalid tile/command reads retain reported values and the shared device
cache. Unavailable operation previews use a local Alert and Retry preview; never
pass malformed ranges or option entries to native controls. Subscription read
failures keep the current broker's validated rows beside Alert/Retry; Retry performs
only the failed read, and rows from another broker stay hidden.

Broker settings show required Name/Server/Client name errors after a save attempt
in edit mode as well as creation. Keep untouched required errors quiet on entry.
One synchronous broker lock excludes Save and Delete, including retained callbacks;
fields and selectors reject changes while blocked. The destructive trigger uses
`AlertDialogTrigger asChild` with the shared Button for native focus restoration.
After accepted DELETE/404, remove both broker tabs and show only scrollable
navigation recovery if returning fails. Retry cannot resend DELETE or remount
client/subscription actions. Unknown list-row states use Status unavailable/Retry.

An initial Home read failure offers local Retry and Choose home without showing
empty-account onboarding. Confirmed empty accounts retain Create/Join.
Create device mounts only for a ready Owner/Manage home and binds its draft to
that home. Retained submissions recheck home, role, loading, focus and payload
identity. After acceptance, a failed return shows Device created and Return;
return recovery is scrollable and cannot repeat POST or list refresh.

- Ask only for data needed by the task. Use explicit labels, useful hints, suitable
  controls, and errors next to the affected field that explain how to recover.
- Preserve valid input after errors. Never communicate validation only through color.
- Cover applicable idle, focus, pressed, selected, disabled, loading, empty, success
  and error states. Hover is additional feedback for pointer input, never a
  requirement to discover essential content or actions.
- Every mutation gives understandable feedback. Forms keep one submit button with
  progress while pending. Home device controls update optimistically and delay their
  spinner as specified below. Disable relevant pending controls and prevent duplicate
  submission.
- Load locally when only one section is waiting. Preserve usable context and give
  retry/recovery for failures rather than an unexplained blank screen.
- Keep important errors and recovery actions visible. Auth, reset, home selection
  joining, creation and settings use inline feedback. The global no-toast rule applies to every route.
- Add subscription uses one keyboard-aware `FormSection` with one Topic field and
  inline field/action feedback. Require a non-whitespace topic, retain the 256
  character limit, trim surrounding whitespace only, and preserve case, slash
  segments, internal spaces and wildcards. Keep the input natively editable while
  a request is pending, guard draft changes and duplicate submission, then return
  once after acceptance.
- Dashboard creation uses one keyboard-aware `FormSection` with Name, Icon, Rows
  and Columns plus a full-width amber Create dashboard action. Match Home creation's
  brand icon selector and offer only the same 16 dashboard icons as its former quick
  list. Capitalize their labels while keeping the submitted keys lowercase; dashboards
  do not use the Home API catalog. Trim Name to 3–64 characters, and retain Rows/Columns
  as string drafts validated as decimal digits in the 1–10 and 1–5 bounds. Put feedback
  and the primary action after the fields with `marginTop: "auto"` on tall screens;
  keep them in the same keyboard-aware scroll content on short screens. Go and touch
  share a synchronous submit lock; text fields stay natively editable while pending
  but ignore changes, and accepted creation returns once after a best-effort refresh
  of the matching device. The Device selector falls back to the first listed dashboard
  while a refreshed nonempty list has no matching current ID.
- Native `/device/dashboard/details` uses one keyboard-aware `DashboardForm` for
  Name, Icon, read-only grid size and full-width Save changes, followed by a
  confirmed Delete dashboard section in the same scroll. Use `IconSelector`
  `variant="brand"`, matching Create Home's compact field and four-column bottom
  sheet, with only the historical 16 dashboard icons and no global search. Preserve
  a saved icon outside the offered set and omit an unchanged icon from PATCH.
  Trim Name to 3–64 characters and
  PATCH only changed Name/Icon values to the route dashboard ID. Show Retry for
  invalid or failed reads; keep drafts and inline errors after failed saves/deletes,
  update the saved baseline on accepted saves, and never repeat accepted deletion
  after refresh/navigation failure. Cancellation and Android Back send no DELETE;
  dashboard/details suppresses legacy toast overlays.
- Dashboard command errors use one nonmodal snackbar in the dashboard root,
  outside scroll/grid layout, above the bottom safe area. Include the widget
  identity, a short explanation, guarded Retry and an accessible close target.
  Keep it until dismissal, accepted retry, a newer failure or leaving the dashboard;
  only one message is shown. Preserve each widget's endpoint and failed primitive
  value. Retry must recheck focus, identity, permission and pending state, and a
  late success from another widget must not dismiss the current failure. Keep
  live commands/Retry available to Display; `canManage` gates configuration only.
  Actual access loss or a route/home identity change invalidates retained retries.
  Keep bottom controls reachable without changing row heights, card bounds or scroll
  position. Color errors stay inside its already-open editor without a duplicate
  snackbar. The Display widget is read-only; the Display home role retains command
  permission. Home tiles use their own list-scoped snackbar (see Home tile actions).
- The native Device dashboard binds dashboard selection to the routed device.
  It distinguishes loading, failed reads with Retry, empty dashboards and known
  offline devices; never render controls for a stale device/dashboard response.
  Every home role may choose and view dashboards and use permitted live widget
  controls. The device screen is read-only: its stack header (`DefaultHeader` with
  `subtitle`/`trailing`) shows the device name, Offline/room status and (owners/managers
  only) a Device settings gear, so no title row sits above the grid. A device whose Home
  tile is a Switch goes through `DevicePowerFrame`, for every role that may use controls.
  While it is off, one centered round Turn on button on the plain canvas replaces the
  dashboards and their tabs, with a quiet "Show dashboards" action below it: a Switch tile
  can be any Boolean, so readings must stay reachable without a command. Opened that way,
  dashboards keep a notice row with Turn on. The button stays until the command is accepted
  and supports pull to refresh. The header has no power control; turn a device off from the
  Home tile, a widget or Device settings › Overview › Power (`DevicePowerSection`, owners
  and managers). A missing reading or an offline device never shows the power button. It
  shares `useDeviceTileAction` with the Home tile, is disabled when `blocksCommands` is
  true (the source notice then says why), and reports failures
  through `TileFeedbackProvider` on this screen; the selected
  dashboard fills the screen without free-cell placeholders, and a bottom pill bar of 48 dp dashboard tabs when there are two or
  more (hidden while offline). It never shows dashboard Add/details, placement or
  unlink; an empty device sends managers to Settings › Dashboards.
- Device settings (`device/details`, opened by the gear or a home-tile long press)
  uses the same `DefaultHeader` shape as the device screen once the device loads:
  the device name as title and "Settings · <room>" as subtitle (recovery states keep
  the generic "Device Settings" header). It has the tabs Overview (the device form and, for the owner, Delete), Widgets
  (`DeviceWidgetsPane`, shared with `device/widget/list`) and Dashboards
  (`DeviceDashboardsPane`: Add dashboard, rows open dashboard details, Edit layout
  opens `device/dashboard/layout`). The owner also gets Sharing (`DeviceSharingPane`): one
  select field for each person of the home, saved at once, with "Same as home" to remove
  the setting of the device. The form stays mounted while other tabs are
  shown so drafts survive. `device/dashboard/layout` renders the grid with
  `canManage` for widget placement and unlink, only for a listed dashboard and a
  manager. Direct configuration routes deny Display before reads/forms and recheck
  permission in retained callbacks.
- Automation, operation, widget, dashboard, room and data source details render `ResourceHeader`: the
  stack header title is the resource name and the subtitle is "<Kind> · <context>"
  ("Automation · Enabled|Disabled", "Operation · <type> · <device>",
  "Widget · <type> · <operation>" with "· Disabled" when it is off, "Dashboard · <device>", "Room · <home>",
  "Data source"). Header options persist, so recovery after a loaded resource must
  render the kind-only `ResourceHeader`. While loading and in
  recovery the layout's kind-only header ("Automation", "Operation", "Widget",
  "Dashboard") stays. Their forms omit the repeated "<Kind> details" FormSection
  title and restating helper (`FormSection` title/helper are optional); create
  screens keep "Create …" with its helper, and their stack header uses the same verb
  as the heading and submit button. Header titles use sentence case.
- Widgets shows each operation as a compact `OperationTile` header
  variant (48 dp, 28 dp dark type badge, name and "Operation · <type>", no surface)
  with a "+ Widget" text action; sections after the first get a hairline divider and
  20 dp spacing, and widgets are indented under their operation. Widget status uses `common/Switch` with a
  20 dp pending slot; descriptions show the type and only add "Disabled" when off.
- Grid keeps its Widgets heading, geometry and inline recovery in one vertical
  scroll with device identity, dashboard selection and management actions.
  Render Device/Dashboard settings as quiet foreground icon-and-label actions that fit one
  row on narrow screens, keeping the grid prominent. Render
  every grid row immediately, including an empty dashboard; managers tap a free
  48 dp cell to choose a widget. Read-only roles see the grid without add actions.
  Use measured width and 8 dp gaps. Rows share the measured height left on screen
  (`fitGridRows`), so a dashboard fills the window without vertical scrolling. Scroll
  only when a row would drop below 48 dp times the font scale (short window or large
  text). The placement canvas uses the same rows. A snackbar never changes them. New
  dashboard types must follow the same fill-the-screen rule. Validate saved geometry
  before indexing; malformed geometry stays visible with local Retry. Do not add
  a separate placement mode, numeric size inputs or +/- controls to this page.
- `/device/dashboard/placeWidget` reads the routed dashboard ID and validates
  the captured initial cell before presenting the explicit-device picker. Exclude
  widget IDs already placed on this dashboard. Picker rows choose immediately,
  without power requests or operation navigation, then show a focused grid editor.
  Drag the selected preview to move it, tap a free cell for an alternate move, and
  drag its 48 dp bottom-right handle to resize. Snap geometry to whole cells, clamp
  it to the grid and block collisions. Keep native canvas scrolling available outside
  an active gesture; expose named movement and resizing accessibility actions.
  Occupied widgets are noninteractive context in this editor. Show one Add widget
  action and persistent inline save feedback. Save the latest valid draft once;
  failures retain it and accepted writes recover return without another PUT.
  Back leaves without saving. The API adds placements and rejects duplicate IDs,
  so this editor covers unsaved placements rather than changing existing ones.
  Use a neutral surface and 1 dp outline for the resting selected draft, `authFocus`
  for an active gesture/focus, and error color plus text for blocked movement.
  A subdued 16 dp diagonal icon and subtle handle surface sit within the 48 dp
  hit target; avoid a large inverse corner block or a thick permanent focus ring.
- Grid owns dashboard-only widget unlink in one confirmed native dialog. Capture
  device, dashboard and widget IDs, DELETE only the placement, retain the widget
  definition, and remove the local placement after acceptance. Failure keeps the
  widget and exposes local Retry. In the layout editor, widgets are inert: `WidgetView`
  with `onSelect` blocks commands, pointer events and inner accessibility nodes, and a
  tap selects the widget. `LayoutEditorBar` then offers Remove; long press and the named
  native accessibility action open the same dialog. Display gets no removal callback.
- Read the home data source only through `utils/dataSourceStatus`. Device dashboards
  show `DashboardSourceNotice` for every state except ready and disable controls when
  `blocksCommands` is true (missing, disconnected, error). Checking, connecting,
  restarting and unknown states keep controls available. Pull to refresh also calls
  `refreshCurrent({ background: true })`, so a missed live update cannot lock controls.
- Dashboard widgets must distinguish a missing reading from a real value: never fall
  back to the Slider minimum, Switch off or black. Show the no-reading state from
  DESIGN.md and keep the control usable.
- Keep compact props omitted on other `Alert` uses so their established card
  treatment remains unchanged.
- Widget creation uses one keyboard-aware `FormSection`, with operation context,
  Name, a compatible Widget type sheet, type configuration and full-width Create
  widget in the same scroll. Put the creation feedback/action group after the
  fields with growing space above it, following `HomeForm`: bottom aligned on tall
  screens and fully scrollable on short screens/with the keyboard. Apply this to
  every widget type. Preserve exact operation option/icon keys and command
  values; trim Name to 3–64 characters. Pending requests guard draft changes and
  duplicates, errors stay inline, and accepted creation can only return once.
  The type sheet lists only the API's available types. **Show unavailable types**
  adds the others as disabled options with the API's reason below the label. They
  are hidden again each time the sheet opens, and the action is absent when every
  type is available.
  Read failures offer Retry. Display cannot mount configuration routes or their
  reads; retained mutations recheck current permission and routed identity.
- Widget details edit the name and the configuration with the fields of creation.
  Operation and type are text in a separate section under Save, because they are fixed. Save
  changes stays disabled until something changes; "Widget saved." and other failures
  appear above it, and a name that the API refuses appears at the Name field. Failed
  saves keep the draft. The header and the delete confirmation show the saved name.
  A separate Delete widget section has a native Reusables confirmation.
  Cancel and Android Back send no request; failed deletion stays inline and an
  accepted deletion cannot repeat during return recovery. Definition deletion and
  dashboard-only unlink remain distinct operations.
- Widget fields use the same outlined native inputs and selection sheets as other
  forms. Numeric drafts clear invalid payload values; Slider requires a finite
  operation range and a valid step within the existing 10,000-step limit. Radio
  uses 2–10 unique, valid operation options with inline errors. Its option form
  uses a keyboard-aware scroll, a bottom-aligned Add option action and the brand
  icon bottom sheet restricted to the historical 15 Radio icons. Keep saved keys
  unchanged. Opening a saved widget never writes a default into its configuration.
- Button/HexColor configuration and live Color widgets use a compact swatch/HEX
  trigger and the same themed bottom-sheet color editor. Keep HEX input, preview,
  the installed rectangular color panel/hue control and Cancel/Confirm reachable.
  Use a small 20 dp selection handle and a slim 24 dp hue track with a 48 dp touch
  area; hide HEX text in narrow tiles while keeping the color in the control's label.
  Accept the existing `#RGB`/`#RRGGBB` strings without rewriting an unchanged value.
  Typing/dragging changes only a draft; Button-form Confirm applies configuration
  locally, and live Confirm sends once. Failed sends preserve the chosen draft
  and show feedback beside Confirm; success updates the accepted value and closes
  once. Cancel/scrim/Back discard unsent drafts, and pending sends block duplicate
  confirmation/dismissal. Live Color tiles of at least 160 × 200 dp instead show an
  inline hue ring with a center preview and a brightness slider; releasing a drag
  sends the new HEX once (unchanged colors send nothing, but a hue picked from black,
  white or grey sends a vivid color), an edit button in the wheel center opens the
  sheet editor for HEX and screen-reader use (the drag-only wheel is hidden from it), a rejected send remounts
  the wheel at the kept color and the tile label shows the error. Smaller tiles keep
  a centered 44 dp round swatch above the HEX value that opens the sheet editor.
- Live widgets reuse neutral device-tile surfaces, 12 dp corners, readable value
  hierarchy and amber controls. Keep action names and accepted values visible
  while pending. Color Cancel/Back discard its unsent draft; Radio options keep
  at least 48 dp targets and the correct scroll direction. Radio tiles show the
  widget name on one line when height allows, and drop it when it would squeeze or
  start scrolling the options; the name always stays the radiogroup's accessible
  label. Next, all option labels go together (under 56 dp wide, or 52 dp tall scaled
  with text) and only icons stay, before anything scrolls. Otherwise each option stacks its configured icon in a round 32–48 dp badge (amber
  fill when selected, `deviceTileSubtle` otherwise, no outline) above a single-line
  12 dp label. Options
  share the tile's main axis (width when `columnSpan >= rowSpan`, else height) so
  all of them fit without scrolling; the tile scrolls, with an indicator, only when
  an option would drop below 48 dp wide or 52 dp tall (taller with larger system
  text). Widget list status
  changes use a separate 48 dp target and persistent local error feedback; picker
  rows remain selection-only.
- The Topic field of operation creation is `DataPointSelector`, a full-height
  `BottomSheetSelect` that keeps one size while its list changes. Search and New topic
  stay above the list. Sections show topics used by this device, not used yet and used by
  other devices; the last ones name their device and cannot be chosen. Each opening reads
  the list again. Loading, no topics, no match, no data source and a failed read with Retry
  have separate states, and New topic stays available after a failed read. Offer the
  searched text as the new topic only when nothing matches. New topic opens in the same
  sheet, creates the topic once, chooses it and closes. Android Back returns from it to the
  list. Users see "topic", never "data point".
- Operation creation uses the brand header, one keyboard-aware FormSection page
  capped at 448 dp, native auth fields, selection sheets, inline field/action
  feedback and a growing bottom Create operation action. Include Boolean custom
  values, numeric range/separator fields, Options and their option modal, and JSON
  path editing; do not leave legacy controls inside a redesigned outer shell.
  Remove creation previews, detached sticky actions and toast validation from this
  flow. Preserve exact topics, type keys and primitive payload values, validate
  only active fields, guard pending drafts/duplicate writes and return once after
  acceptance even if refresh/navigation fails. `OperationForm` has the
  modes `create`, `edit` and `view`; `view` changes nothing. The implementation/validation boundaries are recorded in the
  [correction design](../superpowers/specs/2026-10-28-dashboard-pr29-corrections-design.md).

### Contextual icon palettes

Dashboard creation/details offer exactly their historical set:
`grid-outline`, `apps-outline`, `layers-outline`, `albums-outline`,
`pie-chart-outline`, `stats-chart-outline`, `analytics-outline`, `bar-chart-outline`,
`list-outline`, `clipboard-outline`, `document-text-outline`, `options-outline`,
`settings-outline`, `construct-outline`, `briefcase-outline`, `filter-outline`.

Radio option creation offers exactly:
`bulb-outline`, `flash-outline`, `power-outline`, `checkmark-outline`,
`close-outline`, `play-outline`, `pause-outline`, `stop-outline`, `moon-outline`,
`sunny-outline`, `snow-outline`, `flame-outline`, `thermometer-outline`,
`water-outline`, `leaf-outline`.

Use readable labels while preserving these keys. Existing historical selections
outside the palettes remain renderable; opening or cancelling a sheet cannot
replace them. Restrict offered choices, not the stored data. Home/Device catalogs
and Automation's full 318-key palette keep their own data contracts in the same sheet presentation.

### Form error placement — Senswave design decision

Classify errors by what failed, not by whether validation ran locally or a backend
response arrived after submission. A form may contain multiple fields.

- **Field error:** a specific value is missing or invalid, such as an empty password,
  malformed email, incomplete invitation code or mismatched password confirmation.
  Show supporting/error text directly below the affected input and mark that field
  invalid. A backend error may also belong to a field when it identifies that field.
- **Action error:** the submission as a whole failed, such as invalid login credentials,
  an expired/rejected invitation, a connection failure or an unavailable service.
  Show one persistent inline message immediately above the primary action, within
  the same keyboard-aware scroll content. Do not mark otherwise valid fields invalid
  or move focus to an arbitrary field.
- Render form action failures with the local [React Native Reusables Alert](https://reactnativereusables.com/docs/components/alert):
  `Alert` with `variant="destructive"`, a `CircleAlert` icon and `AlertDescription`.
  Use the default variant for informational notices. Keep these alerts in normal
  layout flow above the action; field supporting text remains attached to its input.
- Preserve entered values, release the pending lock and keep retry available. Clear
  stale action feedback when the relevant input changes or a new attempt starts.
  Expose errors to assistive technology. The message takes its own layout space;
  it must not float over the button, dismiss the keyboard or trigger a duplicate toast.
- Apply the same placement when an action uses two or more fields: an empty password
  belongs below Password; "Invalid email or password" belongs above Sign in.
  For joining, code length/format errors belong below the code; rejection returned
  by the join request belongs above Join home.

Material Design 3's [text-field documentation](https://github.com/material-components/material-web/blob/main/docs/components/text-field.md)
supports field-associated error text. Placing action errors above the primary
button is Senswave's explicit design decision, not a prescribed MD3 position.
Expo's native UI guidance requires reachable actions and preserved drafts during
failed saves; it does not prescribe this exact placement. Keep this policy in the
repository guide rather than modifying installed Expo skills.

## Accessibility and motion

- Provide native accessible names, roles, states and logical screen-reader order;
  announce relevant changes without interrupting every update. Associate labels with fields.
- Support keyboard navigation and visible focus where applicable, including external keyboards. Overlays must restore focus; no keyboard traps.
- Preserve system text scaling and web zoom. Avoid fixed-height text containers
  that clip content at large font sizes.
- Maintain WCAG AA contrast: at least 4.5:1 for normal text and 3:1 for large text;
  meaningful non-text UI indicators need sufficient contrast too. Verify both themes.
- Do not encode essential meaning using color alone. Text, icons and semantics
  must communicate selected, error and destructive states.
- Room selection's Create room action uses `authForeground` on the sheet canvas.
  Operation type markers use `authForeground` on `authFieldBackground` for every type
  and the unknown fallback; retain their letters and full type names.
- Motion explains cause/effect, spatial relationships or state changes. Keep it
  efficient; skip purely decorative animation. Respect native reduced-motion
  settings.
- Tab changes use `common/tabMotion`: `TabPill` for content-sized tabs, `TabUnderline`
  for tabs sharing a row, `TabLabel`/`TabIcon` for colors and `SectionTransition` for
  the Home section. Reuse them with their shared timing; do not draw a static selected
  marker. Controlled bars use `useTabSelection` so the marker starts before the section
  renders.
- Verify screen-reader and touch behavior on native screens.

## Visual tokens and component selection

- Use the existing light/dark `ThemeProvider` roles. React Native Reusables semantic
  tokens (`background`, `foreground`, `card`, `primary`, `muted`, `border`, `input`, `ring`
  and their foreground pairs) derive from those colors in the root layout.
- Do not replace Senswave's palette with Material token values. Introduce a semantic
  role only for a concrete need, with light/dark values.
- Every screen uses the same themed canvas background: light `#F9F7F1`, dark
  `#100D08`. Native `colors.background` and `authBackground` match. Match headers, safe areas and launch backgrounds to this
  canvas; do not introduce different page backgrounds for auth, empty or loaded
  states. Fields, cards and overlays may use their appropriate surface roles.
- Before creating a component, inspect the existing project component and the
  applicable local React Native Reusables primitive; compose them when appropriate. Create a new
  component only when needed, without changing the meaning of a reused control.
- Extend the existing visual system rather than introducing an unrelated one-off.

Translate Material's interaction patterns using the existing native modal/menu
providers and appropriate React Native Reusables primitives. Install additional
primitives only for a concrete screen need.

Do not use tabs for an unrelated value selector or a switch for an action that
requires an explicit submission.

## Anti-patterns

Avoid competing primary buttons, nested cards, excessive borders, arbitrary
spacing, decorative gradients/shadows, ambiguous icon actions, hover-only content,
complex modal flows, desktop controls compressed into a phone, and native screens
wrapped in new WebViews solely to reuse a web component. Reuse the simplest
standard control that explains the task.

## Before implementation and handoff

Briefly determine the goal, essential information, primary/secondary/navigation
actions, applicable states, narrow/wide behavior, accessibility needs and existing
component choices. Do this in the implementation plan; do not require a separate
approval or design document for a routine change.

Implement the simplest interface that meets those needs. Verify the changed flow,
Back, keyboard, touch targets, light/dark mode and text scaling in the relevant
runtime. A browser preview does not verify native keyboard, safe areas or
hardware Back. Follow [Validation](validation.md) and report unverified behavior.

## Current component and screen conventions

- App components are functional, typed `FC` / `FC<Props>`, with interface props; copied React Native Reusables primitives retain upstream signatures.
- Native screen styling uses `StyleSheet.create()` and `useTheme()` colors. Local
  React Native Reusables primitives use NativeWind; there are no Expo DOM screens.
- `(auth)` uses a native `Stack` with instant screen changes. Each route renders
  `AuthFlow` with its own fixed screen, preserving its form while another route
  covers it and restoring it on Back. The auth layout shares the resend cooldown
  through `ResendCooldownContext`. Password reset and the public legal pages also
  switch without animations in the root stack; headers remain inside their screens.
  Navigation and Remember me keep fields and buttons visually enabled while their
  synchronous guard prevents repeated actions. Form submissions retain pending feedback.
- The root layout fills both system-bar safe areas with `colors.background` on every
  route: light `#F9F7F1`, dark `#100D08`. Status-bar icons follow the app theme.
- Auth, reset, home selection, empty state, joining and home forms use 16 dp of
  bottom content padding above the root-managed gesture/system-bar safe area.
  Keep section spacing off the auth scroll content container: the keyboard-aware
  scroll view appends its own spacer, which must not receive another section gap.
- `SenswaveModal` extends beneath the Android system bars; its container applies
  safe-area padding once. The location picker grows its map into the available
  height between the introduction and attribution/actions, with 16 dp below the
  confirm button. A 220 dp minimum map height keeps short windows and large text
  scrollable without shrinking the map away.
- Home deletion/leaving and access removal use the local React Native Reusables
  `AlertDialog` with an explicit Cancel and Delete/Leave/Remove action. Keep its trigger, title, description
  and actions within the same controlled root. A named portal inside a native
  Modal isolates the covered screen for assistive technology and handles hardware
  Back as cancellation. `common/Button` forwards the native ref so the primitive
  can restore focus to its trigger. Its label uses scalable native `Text` so the
  dialog's text context cannot override button label measurement. Scroll long
  confirmation text while keeping actions visible; stack full-width actions at
  every window width. Retain the existing request lock and inline recovery.
- Auth and reset use 448 dp maximum width, 24 dp side padding, 24 dp field gaps and
  32 dp section gaps. Native fields have a 52 dp minimum height, 1 dp border and
  8 dp radius; submit buttons have a 48 dp minimum height and 8 dp radius.
  Their keyboard-aware scroll content includes context, errors and actions.
- `/consents` uses one auth-style scroll with a Senswave brand header, separate
  named Terms and Privacy links, local account feedback and stacked full-width
  Accept/Cancel actions. Keep Accept disabled until an account read confirms that
  consent is missing. A failed read offers Retry; after an accepted POST, retry
  checks account status only. Use the exact follow-up copy “Consent submitted.
  Check account status to continue.” A failed return offers navigation-only
  Continue. Cancel, header Back and Android Back call `session.logout()`; legal
  document Back returns to the gate. Keep legal links underlined with readable
  `onBackground` text, and let essential explanatory/status copy wrap without a
  line cap. Suppress legacy toast overlays on this route.
  `DefaultHeader` keeps its `/` brand fallback, supports `backFallback` for public
  legal headers and lets `onBack` override history after keyboard dismissal.
  Validate consumed consent status as a boolean before routing; ignore retained
  Accept/Continue handlers after blur or cancellation. Default theme resets from a
  user-data read check the captured session after SecureStore deletion before
  applying the reset; no-argument resets and synchronous Light/Dark updates retain
  their existing behavior.
- `/confirmEmail` uses one growing native scroll with local status, Retry and Sign
  in recovery. Native external links are normalized by the app's `+native-intent`
  boundary for the installed Expo Router decode sequence; keep any extra encoding
  there, not in the route or provider. Accept only one nonempty scalar `userId` and
  `code`; preserve the opaque code through provider URL query encoding. Lock each
  server/user/code request while pending and latch accepted success so refocus never
  repeats it. Retained Retry callbacks recheck route identity/focus and capture the
  current provider method before queueing; a recreated context object cannot cancel
  same-link work. Ignore stale feedback after identity changes or blur, and suppress
  legacy toasts.
- Public `/privacy` and `/terms` use brand `DefaultHeader` with `/start` as the
  no-history fallback; history Back remains intact. Private legal routes let the
  authenticated Stack own the header. `LegalDocumentView` owns the single growing
  scroll, document loading and local Retry, with a 448 dp content cap. Render exact
  server version as readable 16 dp text, summary and markdown; allow an empty
  summary, but reject blank version/content and malformed consumed data. Bind
  reads to document kind and API base URL, ignore stale kind/server/focus results,
  and suppress legacy toasts.
- `/maintenance` uses one native scroll and local Retry plus pull-to-refresh under
  one request lock. After `initialize()` completes, read current provider state
  before routing; use readable 20 dp regular title text and keep provider-owned
  consent navigation intact. The About tab of
  `/user/profile` (`AppInformation`; `/user/info` redirects there)
  opens the mail app from Contact email, with inline copy guidance when none exists, and
  keeps all metadata and legal destinations in one 448 dp scroll.
  Essential status/explanation and metadata values must wrap without truncation;
  the info-only `SimpleItemList` value opts out of `common/Text`'s default line cap.
  Suppress legacy toasts on these routes; do not change the shared text default.
- Native `Input` connects its visible label to the field, exposes errors to assistive
  technology and shows focus/error borders. `PasswordInput` adds a named 48 dp
  visibility toggle. Auth-field labels sit 8 dp above their fields. Buttons retain
  their label and expose disabled/busy state.
  Async submissions keep inline failure messages and release their synchronous lock.
- Auth-variant native input placeholders use the full `authMuted` role; override the upstream primitive's 50% placeholder opacity so hints retain readable contrast on both canvases.
- Registration requires 10–64 characters, lowercase, uppercase, number, special
  character, matching confirmation and explicit Terms/Privacy agreement. Success
  shows email verification; forgot password continues to `/resetPassword` with email.
- Server selection is Development-only. Validate absolute HTTP(S) addresses in the
  form and adapter; pass null to restore the configured default. The form follows
  the effective URL from `ConfigurationProvider`.
- Native home selection uses one `FlatList` and the shared `ListRow`. Keep the current home visibly selected with the themed outline, subtle tint and checkmark; its accessible label retains “current home” without a repeated visible status line. Other homes switch on tap; wait for a successful `HomeProvider.setCurrent` result before navigating and prevent duplicate switches. Keep switch errors beside the attempted home without an overlay toast; list errors include a visible Retry action. Load once per focus and support pull-to-refresh. Put Home details in a separate 48 dp target beside the selected row, outside its switch target. Use 16 dp side gutters, a 24/32 dp page title and 20/28 dp section heading; do not repeat the title in a subtitle. Keep empty-state guidance only when there are no homes; after a successful load with one selected home and no alternatives, omit the Other homes heading and empty-state copy. Create/Join are secondary actions in a wrapping footer that grows to the bottom on short lists and follows long lists in scroll content. Use the optional `DefaultHeader` `brand` variant, `Icon` `brand` color and `Button` `brand-outline` type on this screen.
- Native `/home/join` uses the brand header and `HomeCodeInput`: eight native Reusables inputs grouped 4+4 in one row when they fit, with a centered 4+4 wrap on narrow windows or large text. Keep each segment at least 48 dp wide; its group gap distinguishes the two halves. Each segment owns its native focus and selection bounds; its active border uses `authFocus`, like other form fields. Focus is shown by the outline only, without a visible caret, selection highlight or handles; the selected character can still be replaced. Character entry advances focus, Backspace moves back, and complete paste/autofill replaces the invitation. Do not place a transparent editing surface over decorative slots. Trim and uppercase the invite code; validate all eight A–Z/0–9 characters before sending. Keep length/format errors below the field and request failures above Join home, preserve the code after failure and share one synchronous submit lock between button and keyboard. Keep 8 dp between the heading and description and 24 dp between the introduction and code field. The primary action stays in the same keyboard-aware scroll content, with growing space above it. Preserve an existing current home; await first-home initialization with `{ silent: true }` before leaving, so this screen owns feedback. If acceptance succeeds but initialization fails, open `/home/list` rather than resending the invitation. The picker stays available without a current home. Ignore late feedback/navigation after leaving; never log invite codes.
- The dashboard's `NoHomeScreen` is a native empty state with a clear setup heading, a short explanation and a decorative home icon. `Create home` is primary (`Button` `auth` type); `Join home` is secondary (`brand-outline`). Keep both in growing scroll content with a 448 dp maximum width and space above their group, so short windows and large text retain every action. Use brand foreground/muted tokens on the shared canvas background, keeping it aligned with its header and safe areas. Preserve the parent navigation and refresh callbacks.
- Device screens read the access from `useDevicePermissions(deviceId)`, never from the home:
  `manages` opens settings, widgets, operations and dashboard management, `acts` enables the
  controls of tiles and dashboards, and `owns` shows Delete and Sharing. Without `acts` the values
  stay, a dashboard shows `ViewOnlyNotice`, and a Switch device skips the power button. Creating a
  device and choosing a topic still need `Manage` on the home; a person who manages only the
  device types the topic of a new operation and cannot change it later.
- The main home dashboard uses `ProfileHeader` for a growing 64 dp minimum app bar with separate named 48 dp home-picker, Home settings (gear, every role) and profile targets. A bottom `BottomTabs` pill bar switches in place between Devices (the device list) and Automations (`AutomationList`); Android Back from Automations returns to Devices before the exit dialog. The gear opens `/home/details`, titled with the home name over "Home settings". Its `TabBar` has Overview (form and Delete/Leave home), Rooms, Data source and Sharing; members get only Overview and Rooms. The form stays mounted while other tabs are shown, and `HomeForm` takes refreshed values only for unedited fields, so drafts survive. After a room is removed, focus moves to Add room. Automations shows the same Home error and `HomeStateWidget` notices above its heading. Tabs with icons stack the icon over the label so they fit on narrow phones and with large text. The selected tab uses `authPrimary` with `authOnPrimary` icon and text. The device screen uses the same `BottomTabs` for its dashboards; long names are cut and the bar scrolls when the tabs do not fit (see Bottom pill tabs in `DESIGN.md`). The shared avatar uses flat `authFieldBackground`/`authForeground` colors, a quiet `authBorder` outline and no shadow. Only an assigned source with raw `Working` or `Connected` state shows one polite `Data source connected` subtitle below the home name; `HomeStateWidget` returns no healthy content row. Other states use neutral inline text for Checking (“Checking connection…”, until the first state arrives), Connecting and Restarting, and persistent standard `Alert` feedback for disconnected, Error, unavailable and missing-source states. Only Error is destructive. Missing assignment takes precedence over stale state. Missing-source guidance reflects owner/member role; `isOwner` alone gets a separate Connect data source or Connection details action for missing, known disconnected or Error states. Unknown/unavailable states have no source action; Manage and Display never get one. Source health does not hide or disable device controls. Keep the `DataSourceState` badge for settings/details. `DeviceList` owns the single vertical `FlatList`: source feedback, a shared 20/28 dp `ContentSection` Devices heading, horizontal room filters, device tiles and the original untruncated informational footer. Owners/managers with an assigned data source get a quiet `SectionHeaderAction` Add device action for populated, loading and error states. A loaded empty home with All selected puts one primary Add device action in its empty state.
- Devices and Automations share `common/homeList` geometry: a 960 dp centered list,
  16 dp gutters, 8 dp top and 24 dp bottom padding, an 8 dp heading offset, 20 dp
  below the header and the same list/grid column rule, so switching Home sections
  never shifts the heading. Home floats `BottomTabs` over both lists without a background
  and passes its measured height as `bottomInset`, which extends the bottom padding and
  raises the snackbar. Each list has its own `DeviceLayoutToggle` and stored
  choice (`useDeviceLayout`, `useAutomationLayout`), read by the Home screen and passed
  down: a section remounts on every switch and would flash the default grid. Automation rows and cards
  reuse the device tile anatomy from `common/homeTile` and the `SwitchDeviceTile`
  control, so change these shared files instead of styling either list alone.
  Every tile shows the Enabled/Disabled status line. Owners/managers also get its
  52 × 32 dp Switch without the On/Off value (`showValue={false}`) in a 48 dp target
  outside the details target; it applies the new
  state immediately, sends `PUT v1/automations/{id}/state` once per pending row,
  rolls back on failure and reports it in the list-scoped snackbar with Retry.
  Like Devices, a muted helper
  under the heading explains the row actions when the list has items.
- Dashboard room filters expose their names and selected state. Each filter has a 32 dp minimum visual chip with 14 sp text inside a separate 48 × 48 dp minimum touch target; both grow with larger text. `RoomsView` offsets the targets' empty 8 dp so the visible gap is 16 dp above and below the chips; keep the shared `homeList` spacing unchanged. The shared `RoomTile` keeps this compact appearance in disabled dashboard-form previews. Tap filters immediately; owners/managers can hold a room to open its settings. Show the hold-for-settings hint only when devices exist; mention only devices when no rooms exist. When rooms exist, let filters use the full horizontal scroller and keep room creation in Home details → Rooms. With no rooms, omit the filter row and standalone All chip; show all devices. Owners/managers get a quiet "Organize your devices into rooms" hint and Add room action only in this initial state. Read-only members get no creation prompt. If devices are also empty, Add device remains the primary action when a source is assigned. Pull-to-refresh preserves the selected room. The grid has 16 dp side gutters, 8 dp gaps and a 960 dp maximum width: one column below 360 dp or at `fontScale >= 1.25`, two normally, and three at widths of at least 840 dp when text scale permits. Loading, failed reads with Retry, an empty home and an empty room have distinct feedback; an empty room offers View all devices.
- Home device summaries support List and Grid, selected with the local Reusables `ToggleGroup` in single-choice mode beside Devices. Keep its two named 48 dp targets transparent, without a shared outline. Only the selected choice has a 36 dp rounded square of `deviceTileSubtle` with an 18 dp `authForeground` icon; the other icon uses `authMuted`. No permanent outline appears on either target or indicator. Keyboard focus uses an `authFocus` fill and an `authFieldBackground` icon on that same compact square. Ignore empty/current selections so one layout always remains selected. `useDeviceLayout` persists the choice locally; a late stored read cannot undo a new selection, and writes stay ordered. Default remains Grid. Grid uses growing 112 dp minimum tiles, 12 dp radius/padding and 8 dp gaps. Use the dedicated neutral `deviceTileSurface` and quiet `deviceTileBorder` roles from the approved mockup, 20 dp catalog icon, wrapping 14/20 dp name and 12/18 dp room. List uses open 84 dp minimum rows, 22 dp icons, 15/21 dp names and a quiet boundary between siblings; omit the final boundary. Show readouts/controls beside the identity when they fit and stack them on narrow screens or with large text. Numeric single values use 26/32 dp tabular type; multiple readings use labeled 18/24 dp rows with their own units, growing without truncation. Preserve zero, render Boolean as On/Off and missing readings as an em dash. Boolean Display shows a lock and Read only, including when no reading is available; it has no editable switch. Use neutral device icons and surfaces for both On and Off. Amber belongs only to the editable On switch. Omit redundant Active tags and Open dashboard copy; tapping the summary still opens the dashboard and managers retain long-press settings. Controls remain separate from the navigation target with 48 dp touch areas.
- Home Switch, Slider and Options actions use `useDeviceTileAction` and the root `OptimisticActionProvider`. Apply the selected value immediately, block duplicate commands synchronously and disable only that pending control. Retain the accepted value when the action response still contains the earlier reading; subsequent live reads reconcile it. Ignore reads started before a newer command and late completions after the device/home identity changes. On failure, roll back to the last reported value. Command and live-read failures from Switch, Slider, Options and Display tiles never change tile layout: `DeviceList` hosts `TileFeedbackProvider`, which shows one `WidgetCommandSnackbar` with the device name, guarded Retry (resend the failed value or repeat the read) and Dismiss, and pads the list bottom by its height. The latest failure replaces the previous one; a tile's success, unmount or identity change clears its own entry. Every failed command reports again, even with an unchanged message. After a failed read, a small clock badge overlays the device icon and the accessible name adds "Value not updated" until a read succeeds. A successful refresh clears stale feedback even when its value is unchanged. Preview controls never send or subscribe. This policy covers home tile controls; the existing dashboard `SliderWidget` retains reported-value behavior.
- Home tile pending feedback uses only a spinner, first shown after 300 ms and retained until the action finishes, including actions longer than four seconds. Switch and Slider reserve a fixed 20 × 20 dp slot; Options replaces its chevron within the same 32 dp circle. Do not add a Sending row, a progress bar or any pending-only layout space. Keep the full home list visible throughout an action. `OptimisticActionProvider` must remain above Expo Router's route Suspense boundaries; see [Repository and conventions](repository.md) for the Fabric compatibility constraint.
- `common/Switch` is the app's intentional native design-system exception: no React Native Reusables Switch primitive is installed. Keep this shared Reanimated control for the dashboard and settings, with its 48 dp target and switch accessibility state. Device tiles supply `authPrimary`/`authBorder` tracks and `authOnPrimary`/`authFieldBackground` thumbs; callers without overrides retain the existing success/error tracks and secondary thumb. Revisit adoption only after checking every caller and preserving optimistic feedback, pending locks and inactive behavior.
- Dashboard widgets and full-row Slider home tiles use `common/Slider` backed by installed `@react-native-community/slider` 5.2.1; React Native Reusables has no Slider primitive. Keep its native adjustable control at least 48 dp high, including the actual Android SeekBar rather than only the dependency's wrapper; the local ref/style workaround handles the upstream typing and wrapper behavior. Use `authForeground` for thumb/active track and an opaque `authBorder` rail underlay with `pointerEvents="none"` and transparent native maximum track, because Android otherwise dims the rail. Dragging updates the local readout and only its changed release sends a command. Keyboard and assistive-technology changes commit without waiting for a touch release; both paths share the same finite-value, pending and duplicate guards. Preserve the existing caller/API, value synchronization, pending lock, failure recovery and zero when the minimum is negative. The home tile uses optimistic action state; `SliderWidget` continues to use reported state. Reject non-finite or unordered bounds, invalid steps and discrete ranges above 10,000 steps before creating native controls; continuous `step={0}` remains supported. The cap protects against version 5.0.1 allocating an entry for every step, even without markers; revisit it when that dependency behavior changes. Display tiles may show multiple configured native readings with their own labels and units.
- Slider home tiles occupy a complete grid row and use a 24/32 dp value readout. DeviceList packs rows without reordering devices and keeps ordinary tiles at their usual column width; large text remains one column. Options tiles use `BottomSheetSelect`'s tile variant: a wrapping 17/24 dp current value and 20 dp down chevron on a 32 dp neutral circular `deviceTileSubtle` background within a 48 dp minimum target, followed by the existing native single-choice sheet. The trigger exposes expanded/busy state and its circle gets an `authFocus` outline on focus. Keep both controls outside dashboard navigation. Current selection, Back, Close and scrim dismissal send no command; a changed choice sends once and closes the sheet. Both controls use the optimistic action, delayed spinner and rollback feedback rules above. Device settings select numeric/options operations and configure slider step/unit; previews load the actual operation and send no commands.
- Device details uses the brand header with a named 48 dp Back target and an untitled `FormSection` for 24 dp field spacing and save actions. Keep the form and confirmed Delete in the same keyboard-aware scroll (Overview tab), with a 448 dp content cap and 40 dp between major sections. Center device-load and membership recovery within the same 448 dp cap. Validate consumed response fields before caching list/display reads or mounting this editor; malformed tile/configuration/readings/presence data keeps cached devices and local Retry. Preserve the draft, partial PATCH behavior, pending locks, Reset and advanced Tile/Presence disclosures. Tile Type, Presence Type and each operation choice use native `BottomSheetSelect` fields with their existing values and exact backend IDs. Load the full operation catalog once per focus, retain same-device choices during read recovery, show missing historical IDs as unavailable without clearing them, and keep required-operation errors beside the named field while opening its disclosure. Add operation is owner/manager-only and uses the routed device ID. Route-owned pending or accepted deletion disables form mutations. Confirm deletion only for the loaded device, home and current management access; after accepted DELETE, wait for the current-home list refresh before returning. Failed reads keep local Retry and cached membership; Retry/refocus repeat the read only until it succeeds, then retry navigation only. Never repeat DELETE. Keep read and mutation errors with local Retry and suppress legacy detail toasts. Management and deletion remain unavailable while the draft is dirty. After accepted DELETE, disable the management row and reject retained callbacks when route, home or device binding changed.
- Operation details show `OperationForm` in one keyboard-aware scroll and mount it only after a valid response matches the routed operation ID. Owners and managers edit the name, topic, Save on user action and data mapping after the same membership proof as deletion; everyone else gets the `view` mode. The type and its settings are text in a separate section under Save, because the API cannot change them. Save changes stays disabled until something changes, sends only the changed fields and shares one lock with Delete. Its feedback appears above it, a failed save keeps the draft, and a repeated catalog read never closes the form. Rows pass their bound device ID into details. Only owners/managers can delete after the current-home device catalog and full per-device operation catalog prove membership; an old operationId-only link remains view-only. Keep read, membership and delete errors local; full-page recovery uses a 448 dp cap. Cancel and Android Back send no DELETE; the confirmation says that the history and the widgets go too, and that automations that use the operation are disabled. An operation without a topic says so under the Topic field. After accepted DELETE, keep a failed matching-device read in the accepted panel with local Retry; Retry never repeats DELETE. Once the read succeeds, return Retry only retries navigation. `/device/operation/list` is a headerless compatibility alias that replaces to `/device/widget/list`, forwarding a valid device ID and otherwise keeping the canonical bound-device fallback.
- Present operation details as selectable `authForeground` text with label/value
  hierarchy, following Widget details. Include ordered JSON segments, Boolean
  mappings, numeric range/separator and option names/values without coercing stored
  configuration. Do not dim read-only information as disabled inputs/selectors;
  genuinely unavailable controls retain their disabled treatment. Keep deletion
  and recovery children in the same scroll after configuration.
- Native `/home/add` and `/home/details` use `HomeForm`: one keyboard-aware scroll page, a brand header and 448 dp maximum width. Keep 8 dp between title and description and 24 dp between the introduction and fields. Create uses a 30/36 dp title, 16/24 dp description, 24 dp side padding and growing action placement; Home details uses 16 dp side padding and no form title, since the header names the home; read-only members keep a 14/20 dp helper. Back leaves settings without saving. Validate the trimmed name at 3–64 characters. Keep field errors below Name and action alerts above Save/Create; changing the icon or location must not clear a name error. Maintain the mounted draft while saving, block duplicate submissions synchronously and release pending state after a request even if the retained screen lost focus. Successful saves update the saved baseline even while the screen is unfocused; subsequent edits send only fields changed since that save. Creation initializes the first home silently and recovers to `/home/list` after an accepted create with failed initialization. Returning to a retained screen after an accepted create also opens the picker; do not repeat POST.
- Home icon selection uses the existing `IconSelector` and `BottomSheetSelect`. Show a compact, full-width selected-value control matching the 52 dp form-field height, with a 32 dp icon, one-line catalog label and chevron; it opens a scrollable four-column icon grid without search. Preserve catalog loading, retry and selected state. Every IconSelector caller uses the compact field and four-column BottomSheetSelect; omitted variant props cannot select legacy UI. `LocalizationSelector` shows an address or “Selected location”, never raw coordinates. Choose on map opens `home/LocationMapPicker`: a native MapLibre map with a fixed center pin, pan/zoom and explicit confirmation. Cancellation preserves the draft; opening the map requests no location permission. Current-location lookup remains optional, with an inline permission/timeout error and a 10-second request bound. Zero coordinates are valid; restored coordinates update the display. An open picker or pending location request keeps Create/Save unavailable until it finishes. Keep the form's loading callback stable so its rerenders do not close the picker.
- Home settings group the data source, access list and destructive action after the form. Only owners see source/access/delete actions; other members retain their existing edit permissions enforced by the API and can leave. Use the shared `ContentSection` geometry: keep an 8 dp gap between title and helper, as in `FormSection`, preserve a 48 dp minimum header height for actions and status, use 8 dp between header and body/actions, and keep 40 dp open whitespace between major sections. Do not draw horizontal rules between sections. Use `ListRow` for vertical entity rows, with 72 dp minimum height, 16/24 dp title, 14/20 dp support, wrapping content and a quiet bottom rule between sibling rows. Omit the rule after the final item and on single-item lists. Keep edit fields, data-source details and Sharing open on the shared canvas. Keep source/access loading local and provide Retry on failures. Empty Rooms, Data source and Sharing sections retain their header helper, omit empty-state body copy and show one full-width outlined action in a 72 dp slot; Rooms uses Add room after an empty list loads when management is allowed; populated, loading and recovery states retain compact Add in the header. Keep loading and retry feedback visible instead of showing an empty-state action while the rooms list is unavailable. Delete/Leave uses the same action slot. Retain confirmations for deleting a home, leaving or removing access. `Button` `brand-destructive` uses a destructive outline and label; individual access-removal labels identify the affected email. After persisted deletion/leaving, discard only the removed current home, initialize the next selection silently and recover to the picker if initialization fails. Never retain a removed home or repeat a completed destructive request to retry selection.
- The Data sources tab of `/user/profile` (`DataSourcesPane`; `/dataSource/list` redirects there) and `/home/dataSource/select` use one `DataSourceList` FlatList with a `ContentSection` header and named Add data source `SectionHeaderAction`; do not add floating Add controls. Load all brokers once per focus. A 404 is a genuine empty list; failed, malformed and thrown reads keep cached same-session rows and show inline Retry. Row keys use backend IDs. The selection route names its destination home and is available only when routed and current home IDs match and the current home belongs to the owner; missing, changed, already-assigned, Manage and Display states show recovery without Add or assignment. Keep rows visible, selected-source feedback beside its row (header fallback if unavailable), and disable choices/Add while linking. Retain the status badge beside named linking feedback. Row status reads show inline Retry for failed, malformed or thrown responses; Retry rereads that broker's client status and stops the row action. Ignore status completions after blur, row ID change or authenticated screen teardown. Keep mutation errors local with Retry and suppress global toasts. Latch an accepted PUT before background-refreshing that same current home; later Retry may refresh or return only. Prefer Back, return to Home details when history is empty, and send a changed-home route to the current home's details.
- Editable details forms share `common/FormSection`: a 24/32 dp heading, 14/20 dp helper with an 8 dp gap, 24 dp between introduction and fields and between fields, and 24 dp before the full-width save action. Feedback stays above Save with a 12 dp action-group gap. The section owns no scroll container or form state; callers retain their keyboard-aware page, validation, permissions and submission locks. Pass individual fields as children so the shared section owns their spacing. `separated` adds 40 dp before the section.
- Room creation and editing use `room/RoomForm` in one keyboard-aware page, with the current home named in the creation helper and the edit header subtitle. Creation follows the home-creation heading, 24 dp gutters and growing Create room action; editing uses `FormSection`, 16 dp gutters and Save changes after Name. Keep a 448 dp maximum width and 24 dp top padding. Validate the trimmed room name at 3–64 characters, preserve drafts after failures and share a synchronous lock between keyboard and button submission. Failed detail reads show inline Retry. Delete uses a separate `ContentSection` 40 dp below the form, a full-width outlined destructive action in the same 72 dp slot as Home details and the same native Reusables confirmation. Keep deletion errors in the section body above the action. Cancel/Back sends no request; confirmed deletion leaves devices unassigned. Accepted mutations return to the parent and cannot repeat after a failed list refresh or late completion. Stale room/home completions cannot navigate a different editor. Do not show preview tiles, floating action menus, Restore or legacy toast feedback on these routes.
- Native `/device/add` uses `DeviceForm` create mode in one keyboard-aware scroll page, with a brand header, 448 dp maximum width, 24 dp gutters/top padding, a 30/36 dp title, 16/24 dp helper naming the current home, 8 dp title/helper gap and 24 dp field gaps. Keep Name, catalog icon and Room in that order; use the compact `IconSelector` and `RoomSelector`, preserving opaque backend icon keys. Grow the full-width Create device action from the bottom of the same scroll content. Keyboard Done and the button share a synchronous submit lock. Failed POSTs retain the draft and show an inline action alert without a legacy toast; an accepted POST cannot repeat when refresh fails. Ignore late completion/navigation after leaving the screen; a retained accepted create exits on refocus, using Back history or `/` when no history exists. Do not show a creation preview or success toast.
- Native `/dataSource/add` uses a brand header and one keyboard-aware scroll capped at 448 dp, with 24 dp gutters and field spacing, a 30/36 dp title, a 16/24 dp helper and a growing amber Create data source action. Keep the client/port row wrapping at a 2:1 ratio. Required fields validate on the first submit without showing untouched required errors at initial load; preserve exact MQTT enum keys, TLS boolean and create payload field names. Keep the one-user-per-source privacy note and “Credentials are used only for verification purposes.” visible. Failed creates retain drafts and show inline feedback; keyboard and button submission share one pending lock. Accepted creates cannot repeat after blur/refocus and return to `/dataSource/list` if no Back history exists. Never imply credentials are optional or stored, imply creation starts the broker client, log credentials or show legacy toasts.
- Native `/dataSource/brokers/startBrokerClient` uses one keyboard-aware scroll, a brand header and `FormSection`, with 16 dp gutters, 24 dp top padding and a 448 dp content cap. Validate non-whitespace Username/Password at 1–256 characters; never trim or log credentials. Preserve exact values in SecureStore JSON under `brokerClientCredentials-${brokerId}` and in the POST payload. Restore only saved string pairs; fields are disabled during restore and after accepted success. While storage or HTTP is pending, keep fields natively editable to retain the focused input and keyboard, expose their busy state, and reject changes in the handlers while the synchronous submit lock is held. Remember and Start stay disabled. Make Remember a draft-only choice until Start. One 48 dp row owns the checkbox role and toggle. Keyboard Go and the amber Start action share the lock; keep drafts after inline storage/request failures and suppress legacy toasts. Latch accepted requests before matching-home refresh or navigation, ignore stale feedback after blur, and offer navigation-only recovery after a failed return. A missing broker ID stays local and recovers to `/dataSource/list`.
- Data-source details uses `TabBar` above mounted Overview and Settings panels, like the other settings screens. Name the broker in `ResourceHeader`; show its server address only in the Settings fields. Both panels start 16 dp below the tabs and keep their own scroll. Tab targets are at least 48 dp and may grow for large text. Use shared section rhythm for client controls and Subscriptions; rows use `ListRow` with selectable, wrapping topics and named 48 dp removal targets. Add subscription stays in the 48 dp section title row. Settings uses `FormSection` for Connection, matching Home details, and retains a wrapping 2:1 Client name/Port row; Save and separately confirmed Delete remain in keyboard-aware scroll content. Verification fields retain the same 24 dp rhythm. The Delete section uses `ContentSection separated` for 40 dp spacing, keeps recovery beside its full-width action, and limits its dialog to 90% height with scrollable text and reachable actions. Keep section gaps off the keyboard-aware scroll content so its automatic spacer does not gain a second gap. TLS and MQTT version use selected-value fields opening the native BottomSheetSelect; choosing updates only the draft, and Close, scrim or system Back cancels. There is no Reset action. Preserve drafts across tab changes and failed saves, update the saved baseline only after a successful PATCH, and never echo or log verification credentials. Show Retry when broker/client/subscription reads fail; an unrecognized client status is unavailable until refreshed, not disconnected. Add subscription and start-client continue through their existing routes.
- Vertical entity lists use `ListRow` for consistent wrapping content, 48 dp targets and hairline boundaries between sibling rows: home selection, DataSourceList, SimpleItemList, AutomationList, WidgetList, Sharing and Subscriptions. The list owner enables `separator` only when another item follows in the same list or widget group; standalone rows, group headers and final items have no separator. Data-source rows use its `stacked` layout at system font scale 1.3 and above: name/server retain the full row width, followed by status or local Retry outside the navigation target. Selection, pending state and the sibling boundary still enclose the entire row. Normal text retains the trailing status layout. Keep form previews, control grids and live widget controls in their existing presentation. `ContentSection` owns 40 dp of open whitespace between major sections without a divider; list parents must not add another separator or row gap.
- `BottomSheetSelect` fades a stationary scrim while its panel slides independently:
  280 ms entrance and 180 ms exit, honoring the system reduced-motion setting.
  Keep the modal mounted until exit completes and restore accessibility focus
  after dismissal. Options have 56 dp minimum height with 8 dp gaps; the panel
  has 24 dp horizontal padding and 24 dp below its options plus the bottom safe area.
  An option can be `disabled` with a muted `description` that explains why; the
  description is part of its accessible name, and a tap neither selects nor closes.
  Pass options that most users do not need as `more`; an expandable row shows them.
- Keep home-settings headings and descriptions together. Location and linked-source
  actions share wrapping rows; current-location lookup uses `brand-ghost`, and
  Delete/Leave spans the available width. Data-source loading has a visible label
  and busy semantics. The Home icon selector uses the same label type and foreground
  as other form fields, with a compact 52 dp outlined selected-value control.
- Sharing keeps its heading and description with a compact Invite action beside
  the heading when the list has entries. When the list is empty, retain the heading
  description, omit empty-state copy and show a full-width outlined Invite action.
  Plain rows group wrapping email/role text with a named 48 dp remove target,
  pressed feedback and the existing confirmation. Loading has a visible label and
  accessible busy state; errors stay beside the affected action and recovery keeps
  Retry available.
  The invitation route accepts exactly one nonempty home ID matching the current
  owned home. Bind submission and delayed responses to that visit and permission;
  retain the submitted home ID/name alongside the accepted code, email and role.
  The success view and clipboard use this captured invitation. Latch accepted POSTs
  before parsing their code; malformed or missing codes offer local guidance back
  to home settings and cannot cause another POST in the same visit.
- Rooms keep a compact Add action in the section header in empty and populated
  states. Owners and managers use `ListRow` with named 48 dp Edit and Remove actions;
  confirm removal and explain that devices become unassigned.
- Local UI / form state: `useState`.
- Data-source states share the native `DataSourceState` badge. Home settings place
  it beside the source name in a wrapping row. Match web labels and semantic tones:
  Working/Connected → Connected (positive), Restarting/Connecting → warning,
  Error → critical, and NotStarted/Stopped → Disconnected (neutral). The home adds
  Checking → Checking and Empty → Unavailable, both neutral. Reuse
  `getDataSourceStateLabel` for the badge and source-summary accessibility name;
  retain raw status values. The
  `dataSourceStatus` theme palettes mirror the web's light/dark status colors;
  keep readable text, a decorative indicator and no pulse animation. Broker client
  details validate the server status before rendering the badge; unknown values
  stay unavailable and offer Retry rather than being presented as disconnected.
- Quiet creation actions reuse `SectionHeaderAction`, including dashboard Add
  device, Add room, broker Subscriptions Add and widget-list/picker Add operation.
  Pass secondary list actions to `ContentSection.headerAction` beside the heading;
  when present, keep title/action in the header row and render helper below it at
  full width. The title keeps the same height and the helper sits 2 dp below it with or
  without an action, so sibling sections and tabs line up. Its `actions`
  slot is for deliberate body/footer actions, not a substitute header.
  Keep the heading's natural width; let the action group wrap below it when the
  pair cannot fit, rather than squeezing short titles into broken words. Action
  labels wrap inside their targets. Keep custom Room sheet rows aligned with the
  standard selector's 16 dp labels, 56 dp minimum height and 16 dp vertical padding;
  long room names wrap within the row. Preserve each
  caller's permissions, loading states and navigation.
- Re-fetch trigger: increment a numeric state counter.
- Every icon field uses the compact selected-value field and four-column `BottomSheetSelect`, matching Create Home, without search or a quick strip. Home/Device choices come exclusively from their matching API catalogs with English server label keys. Dashboard/Radio keep their historical 16/15 palettes. Automation create/details keep the complete global 318-key `AllIcons` list; do not substitute the former 14-key quick list. Its sheet virtualizes the full list without nesting it in a vertical ScrollView. Preserve exact opaque keys, historical selections, disabled/read-only guards, Cancel/Back and focus return. Catalog loading/errors and Retry icons stay local; unchanged historical keys remain valid for unrelated partial saves.
- `ConfirmDialog` owns its native Modal, named PortalHost and Reusables AlertDialog root. Its body scrolls and its full-width brand actions stack vertically. Preserve caller-owned identity, permissions, confirmation cancellation and mutation locks. `SenswaveModal` is the current full-screen native shell for content/option forms, with a growing title and a 48 dp Close target; it is never an icon browser. It applies all four safe-area insets and leaves keyboard avoidance to the option form's single `KeyboardAwareScrollView`, without an outer `KeyboardAvoidingView`. What's New uses this shell, current typography and its existing version/dismissal lifecycle.
- `common/Text` adapts Reusables Text with current semantic foregrounds and a 14/20, 16/24, 20/28, 24/32, 30/36 dp scale. It has no implicit line clamp; meaningful list/compact limits belong to callers, while errors and legal content wrap. Explicit styles override defaults. `Divider` uses authBorder, `Loading` uses the native 32 dp progress indicator and authForeground by default; its `brand` variant, shown only while the session loads after the splash, is the animated `BrandLoader` mark, and `Markdown` keeps MarkdownDisplay with themed 16/24 dp body, underlined foreground links and themed separators.

## Automations

Automation create and details share four `TabBar` tabs in one mounted form: Overview, Triggers, Conditions, Results. Overview opens first. It holds the When / If / Then summary (each row is a button that opens its tab), the last run in details, name, icon, and in details the state, Save and the Delete footer for owners and managers. Each other tab holds one list with its Add action in the section header. A name validation failure opens Overview and focuses the field.

Create is a stepped form with free tabs: the action is `Next` on Overview, Triggers and Conditions and `Create automation` on Results only. `Next` validates its own tab (name 3–64 characters; 1–7 triggers; conditions are optional). `Create automation` validates everything, opens the first incomplete tab and shows the message there; incomplete tabs then carry a ` •` marker and an accessible name ending in "needs attention".

A saved automation without a trigger never runs: details show a destructive alert above the tabs and its list tile reads "No trigger". An automation that the backend disabled because of a deleted operation reads "Needs review" in the list instead, and its details show one alert with the reason and what to do before it can be enabled. Both disappear when it is enabled. The Conditions empty state says the automation runs on every trigger change. Owners and managers remove any saved trigger, condition or result through a confirmation dialog; the last trigger and the last result have no Remove action and a helper line explains why. Removal shares the write lock with Save and Delete, treats 404 as removed, and reports failures in the form's inline error.

Run limits are read-only text: the Automations heading helper ends with "N of M runs today in this home.", and details Overview shows "N of M runs today. Waits S s between runs." under the last run. A reached daily limit adds one error-tone line that says runs resume tomorrow (UTC). Do not add progress bars or cards for limits.

`AutomationSafetyNotice` sits at the top of the Results section, on create and on details, for
everyone who can add results. It tells people not to attach dangerous devices, because results run
without confirmation. Keep it visible while a save is pending so the form does not move. It is static
text, not a live alert, and uses the theme's warning tone with a full border.

Details deletion uses the existing controlled native Modal and named PortalHost pattern, with a scrollable dialog body and stacked 48 dp actions. Cancel and Android Back dismiss without a write. Bind confirmation to the captured automation, home and session token; dismiss it on route, home, role or focus changes so a retained confirmation cannot delete another automation.

Automation routes use the brand header. The list belongs to the selected home; owners and managers have the same rights: create, edit, add or remove triggers, conditions and results, and delete an automation. Parent forms preserve metadata and child collections in one token-bound session. Child forms use one keyboard-aware `FormSection`, device/operation `BottomSheetSelect` fields, auth-style inputs, inline validation and a bottom-growing Add action. Distinguish device-catalog loading, failure with local Retry, and a successfully empty catalog; Retry schedules the provider refresh and respects pending/accepted locks. Load all operations with `size=2147483647`, distinguish zero operations from failed reads, and ignore stale reads after device changes. Boolean choices stay named and expose selected state. Number bounds must be finite with `min < max`; preserve negative and zero values, and preserve exact Text and HexColor strings without trimming. Draft children append locally; saved-child PUTs await acceptance before appending or returning. Keep mutation locks, live identity/permission checks, inline Retry and navigation-only accepted-write recovery. The trigger form has only the device and operation fields and hides operations that already trigger the automation. Do not add global-toast feedback.

Child forms read the selected operation with `GET v1/devices/operations/{id}` (loading, inline error with Retry, stale reads ignored after operation changes); submitting before it loads focuses the operation selector. Value controls come from the shared `OperationValueField`, also used by the Button widget form: Boolean and Options use a `BottomSheetSelect`, HexColor the swatch/HEX picker, Text a text input, and Number/Integer a slider when the operation has a bounded range within the Slider's 10,000-step cap (a bounded number field otherwise, e.g. 0..65535). Slider values round to the step's precision; the readout is visual only ("—" without a value) because the slider announces its value. Text fields submit the form from the keyboard's done action, and a value error scrolls to and accessibility-focuses the first invalid value field after the selectors pass. Boolean and Text conditions label the field "Required value"; Number conditions use "From" and "To" (From must be below To); Option conditions label the field "Required values" and use `OptionSetField`, a `BottomSheetSelect` in `multiple` mode (checkbox role with only the checked state per option, operation order without repeated names, at least one option). List rows summarise values: True/False, "Between X and Y", "Is one of ...", or a HEX swatch. The Button widget form now shows a slider for bounded ranges.

Automation row accessible names include the visible Enabled/Disabled status in
their single details target. Required Device/Operation errors belong to
`BottomSheetSelect`: error outline, invalid-selection name, explanatory hint and
polite alert supporting text. A rejected submit scrolls the first invalid trigger
into the existing keyboard-aware page and gives it accessibility focus without
calling TextInput focus or dismissing the keyboard. Shared `Expander` keeps one
48 dp button target with its title and `accessibilityState.expanded`.

Condition and result operation selectors keep unique names unchanged. Repeated
names add the operation type and an eight-character ID prefix, falling back to
the full ID when that prefix collides within the same-name catalog. Options and
the selected field use the same label and accessible identity; operation fields
opt into `BottomSheetSelect.multiline` so the distinction stays visible on narrow
windows and with large text. Draft and request names, IDs and values stay exact.
What's New titles and descriptions grow in its existing scroll without line caps;
release notes describe reachable actions and preserve the seen-version lifecycle.

## Profile and account settings

- Honor explicit Light/Dark across system appearance changes and startup. Only
  System follows the current scheme, falling back to Light if unavailable. Read
  the saved preference once; late initialization/reset work cannot replace a newer
  choice. Handle storage read rejection without an unhandled promise.

- `/user/profile` has the brand `My profile` header with the account email as its subtitle, and three `TabBar` tabs: Account (default), Data sources and About. The `tab` route parameter (`account`, `sources`, `about`) selects the first tab; unknown values open Account. Mount `DataSourcesPane` on its first visit and keep it mounted, so its reads do not start from Account and returning does not reload it. Account is one scroll with a 448 dp maximum width and 16 dp gutters. The email is not repeated in the content. `Preferences` saves `Light`, `Dark` or `System` immediately through `BottomSheetSelect`; English stays read-only while it is the only supported language. Sign out uses `brand-outline` and asks for confirmation in `ConfirmDialog`. Delete account has its own separated section, helper copy and `brand-destructive` action. Its helper and dialog name what the backend removes: the account and owned homes with their devices, automations and data sources, plus access for people those homes are shared with. Keep both in step with the backend. Confirm deletion with a native Modal, named `PortalHost` and local Reusables `AlertDialog`; keep copy scrollable, actions stacked and reachable, and Android Back as cancel. Use `AlertDialogCancel`/`Action` with the shared `common/Button` to retain dialog touch and focus behavior. Dialog action labels scale with system text inside targets at least 48 dp high. Keep theme/delete/retry errors inline, retain the saved theme after failure and block duplicate mutations synchronously. If identity is unavailable, show "Account details unavailable" with Retry on Account, say that theme and deletion wait for the details, and block both. Ignore route feedback from requests that finish after blur; keep provider-owned preference updates and logout. Suppress legacy toast overlays on `/user/profile`.

## Existing native components

| Component              | Purpose                                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `JsonPathSelector`     | Define ordered JSON field paths for parsing MQTT messages: at most five segments, 1–63 chars/key, no `"`, `\` or control chars. `utils/jsonPath.ts` shares segment validation with operation submission. |
| `Icon`                 | Wrapper over `@expo/vector-icons`, curated set                                                                      |
| `SenswaveModal`        | Current full-screen native content/option shell; `ModalProvider` is only its context adapter                                                                                   |
| `PasswordInput`        | Native secure input + show/hide toggle                                                                              |
| `SafetyNote`           | Info/warning callout in forms                                                                                       |
| `Expander`             | Collapsible section (Home details: sharing list, rooms)                                                             |
| `BottomSheetSelect`    | Selected-value field with a native modal bottom sheet, cancellation and restored accessibility focus; `selected` flags distinguish repeated labels |
| `Tabs`                 | Local React Native Reusables tabs primitive for related content panels                                              |
| `LocalizationSelector` | Optional home location, native map selection and GPS; address/selected-place display                                |
| `SimpleItemList`       | Generic key-value list                                                                                              |
| `UserProfileImage`     | Flat brand avatar from the user's name initial                                                                       |

## Official references

- [Material Design 3 foundations](https://m3.material.io/foundations/) — interaction, layout and accessibility guidance.
- [Android layout structure](https://developer.android.com/design/ui/mobile/guides/layout-and-content/content-structure) and [action placement](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns) — spacing, hierarchy and contextual controls.
- [shadcn/ui](https://ui.shadcn.com/docs), [theming](https://ui.shadcn.com/docs/theming) and [agent skills](https://ui.shadcn.com/docs/skills) — components, semantic roles and composition.
- [React Native Reusables](https://reactnativereusables.com/docs/installation) — native primitives and NativeWind setup.
- [React Native accessibility](https://reactnative.dev/docs/accessibility) — native roles, states and assistive technology.
- [Android accessibility](https://developer.android.com/guide/topics/ui/accessibility/views/apps-views) — effective touch targets.
- [WCAG contrast](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum) — text contrast requirements.

Device presence is independent of On/Off. Explicit BooleanOperation presence false shows a neutral Inactive chip with a disconnected icon beside the room, masks cached readings and removes interactive controls. A missing set of readings uses a No data chip with a clock icon in that same metadata row. Chips wrap beneath long room names only when necessary; never place these status labels beneath values. Keep the catalog icon. Unknown presence shows a question icon and Status unavailable. Continue subscriptions while inactive. Device settings retain primary label/unit and up to eight additional labeled operation readings, with inline validation, removal, Reset and read-only previews. Separate operations supply additional units; do not fabricate conversions.

Align device values to the trailing edge. Same-measurement unit pairs group at the right with a 24/30 dp primary and 18/26 dp secondary value; unit labels use 12 dp regular muted text. Distinct metrics retain labels at the left and values at the right. Options in horizontal list rows receive 56% of the row (up to 60%), allowing device names to wrap first; the selected value aligns right beside its fixed 32 dp icon. Grid Options keeps the full tile width. Switch status sits next to the switch with its fixed pending slot before the value. Slider values align to the bottom of their heading beside the room metadata, followed immediately by the 48 dp track, without an extra content gap. `deviceTileSubtle` supplies quiet status chips, the selected layout fill and the Options icon background; the rest of the tile selector stays transparent.
