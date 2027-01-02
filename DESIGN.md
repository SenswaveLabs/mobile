---
name: Senswave Mobile
description: Native Android smart-home UI with shared light/dark theme roles and task-focused controls.
colors:
  canvas-light: "#F9F7F1"
  canvas-dark: "#100D08"
  foreground-light: "#1B1610"
  foreground-dark: "#EEEBE5"
  surface-light: "#F9F7F1"
  surface-dark: "#211D16"
  muted-light: "#615A50"
  muted-dark: "#AAA498"
  accent-light: "#F7B817"
  accent-dark: "#FBC031"
  on-accent: "#321A03"
  secondary-light: "#33363F"
  secondary-dark: "#2A2A2A"
  on-secondary-light: "#F5F5F5"
  on-secondary-dark: "#E0E0E0"
  destructive-light: "#B42318"
  destructive-dark: "#FF5252"
  border-light: "#8C857A"
  border-dark: "#847C70"
  focus-light: "#009286"
  focus-dark: "#47BAAC"
  tile-light: "#FFFEFA"
  tile-border-light: "#D8D2C7"
  tile-border-dark: "#484136"
  tile-subtle-dark: "#2F2A22"
  tile-subtle-light: "#F0ECE3"
typography:
  body:
    fontFamily: "Roboto"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
  label:
    fontFamily: "Roboto"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: "20px"
  support:
    fontFamily: "Roboto"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  metadata:
    fontFamily: "Roboto"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "18px"
  readout:
    fontFamily: "Roboto"
    fontSize: "24px"
    fontWeight: 500
    lineHeight: "32px"
  page-title:
    fontFamily: "Roboto"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: "32px"
  section-title:
    fontFamily: "Roboto"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "28px"
  header-title:
    fontFamily: "Roboto"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: "24px"
rounded:
  native-card: "8px"
  status: "5px"
  device-tile: "12px"
  pill-tab: "24px"
  pill-bar: "28px"
spacing:
  compact-alert-icon-gap: "8px"
  tile-action-feedback-gap: "12px"
  tile-content-inset: "12px"
  screen-gutter: "16px"
  touch-target: "48px"
components:
  button-primary:
    backgroundColor: "{colors.accent-light}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.native-card}"
    typography: "{typography.body}"
    padding: "11px 16px"
  button-outline:
    backgroundColor: "{colors.canvas-light}"
    textColor: "{colors.foreground-light}"
    rounded: "{rounded.native-card}"
    typography: "{typography.body}"
    padding: "11px 16px"
  button-destructive:
    backgroundColor: "{colors.canvas-light}"
    textColor: "{colors.destructive-light}"
    rounded: "{rounded.native-card}"
    typography: "{typography.body}"
    padding: "11px 16px"
  input-field:
    backgroundColor: "{colors.surface-light}"
    textColor: "{colors.foreground-light}"
    rounded: "{rounded.native-card}"
    typography: "{typography.body}"
    padding: "12px 14px"
  icon-field:
    backgroundColor: "{colors.surface-light}"
    textColor: "{colors.foreground-light}"
    rounded: "{rounded.native-card}"
    typography: "{typography.body}"
    padding: "8px 14px"
  device-tile-light:
    backgroundColor: "{colors.tile-light}"
    textColor: "{colors.foreground-light}"
    rounded: "{rounded.device-tile}"
    padding: "{spacing.tile-content-inset}"
  device-tile-dark:
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.foreground-dark}"
    rounded: "{rounded.device-tile}"
    padding: "{spacing.tile-content-inset}"
  screen-header:
    backgroundColor: "{colors.canvas-light}"
    textColor: "{colors.foreground-light}"
    padding: "4px 16px"
    height: "56px"
  bottom-tabs:
    backgroundColor: "{colors.tile-subtle-light}"
    rounded: "{rounded.pill-bar}"
    padding: "4px"
  bottom-tab-selected:
    backgroundColor: "{colors.foreground-light}"
    textColor: "{colors.canvas-light}"
    typography: "{typography.label}"
    rounded: "{rounded.pill-tab}"
    padding: "0 16px"
    height: "48px"
  tab-bar-tab:
    textColor: "{colors.muted-light}"
    typography: "{typography.support}"
    height: "48px"
  tab-bar-tab-selected:
    textColor: "{colors.foreground-light}"
    typography: "{typography.label}"
    height: "48px"
  command-snackbar-light:
    backgroundColor: "{colors.secondary-light}"
    textColor: "{colors.on-secondary-light}"
    typography: "{typography.support}"
    rounded: "{rounded.native-card}"
    padding: "12px 16px 4px"
  command-snackbar-dark:
    backgroundColor: "{colors.secondary-dark}"
    textColor: "{colors.on-secondary-dark}"
    typography: "{typography.support}"
    rounded: "{rounded.native-card}"
    padding: "12px 16px 4px"
  compact-alert-light:
    textColor: "{colors.destructive-light}"
    typography: "{typography.support}"
    padding: "0"
  compact-alert-dark:
    textColor: "{colors.destructive-dark}"
    typography: "{typography.support}"
    padding: "0"
---

# Design System: Senswave Mobile

## Overview

**Creative North Star: "Senswave's existing native smart-home interface"**

This record captures the incumbent Android interface. Material Design 3 guides interaction, hierarchy, adaptive behavior and accessibility; the existing Senswave web product supplies the visual language. Native screens use React Native, the shared `ThemeProvider` and local React Native Reusables components.

Light and dark semantic roles set the app canvas, reusable surfaces, fields, focus and destructive feedback. Home device tiles keep controls on neutral surfaces and use the existing amber action role; their command failures surface in one list-scoped snackbar instead of inside the tile. Everyday use and configuration are separated: the device screen is a read-only dashboard, and editing lives behind a settings gear. This document records the native system; it does not establish a new identity or visual direction.

**Key Characteristics:**
- Native system typography and controls.
- Shared light/dark theme roles feed React Native Reusables semantic colors.
- Device tiles use a quiet fill and outline; command feedback rides in a snackbar so tile geometry never changes.
- Screen chrome stays quiet: a canvas-colored stack header, a floating pill tab bar at the bottom for in-place sections, and underlined top tabs for settings-style forms.
- Viewing is read-only by default; configuration is one deliberate step away (gear, long press or Settings tab).

## Colors

The light and dark values come from `ThemeProvider`; the root layout maps those roles into NativeWind semantic tokens. The frontmatter records the shell roles and the additional device-tile colors used by this surface. Specialized data-source status tones and other specialized theme roles remain defined in `ThemeProvider` and the mobile UI guide.

### Primary
- **Amber action:** `accent-light` and `accent-dark` color editable controls, selected options and the selected bottom tab; `on-accent` supplies their foreground.
- **Teal focus:** `focus-light` and `focus-dark` identify keyboard focus.

### Secondary
- **Charcoal secondary:** `secondary-light` and `secondary-dark` support the existing secondary role; their foregrounds are `on-secondary-light` and `on-secondary-dark`.

### Neutral
- **Canvas:** `canvas-light` and `canvas-dark` are shared screen and safe-area backgrounds.
- **Foreground and muted text:** `foreground-*` and `muted-*` preserve readable hierarchy in both themes.
- **Surface and edge:** `surface-*` and `border-*` back reusable fields, cards and outlines.
- **Device tiles:** `tile-light`, `tile-border-*` and `tile-subtle-*` cover the dedicated light tile surface, its outline and the quiet selection fill. In dark mode, the field surface also supplies the tile role; the subtle fill is one step lighter so chips and badges stay visible on tiles.
- **Destructive feedback:** `destructive-light` and `destructive-dark` supply the semantic error role.

**The Shared Theme Role Rule.** Keep app-shell and reusable semantic colors derived from the existing light/dark `ThemeProvider` roles.

Explicit Light/Dark choices override system appearance; System follows the current
scheme. Text-only Create room uses the canvas foreground. Operation type letters
use `authForeground` on `authFieldBackground`, preserving their full type labels
and AA text contrast through the list row's disabled opacity.
Read-only operation configuration follows Widget details: 14/20 labels and
selectable 16/24 values in full foreground, without disabled-control opacity.

## Typography

**Display Font:** No separate display face is defined; Android uses its native system sans face (Roboto).
**Body Font:** Android system sans (Roboto).

**Character:** Native system type keeps device names, values and recovery text legible without a decorative display layer. Styles retain normal system text scaling.

### Hierarchy
- **Body** (`typography.body`): general native interface copy.
- **Label** (`typography.label`): device identity and concise control labels.
- **Support** (`typography.support`): wrapping helper and action-error copy.
- **Metadata** (`typography.metadata`): room and secondary context.
- **Readout** (`typography.readout`): prominent numeric device values.
- **Page title** (`typography.page-title`): the heading of a standalone create or edit form (`FormSection`, default variant) and the Home app bar's home name.
- **Section title** (`typography.section-title`): section headings in a 48 dp row (`ContentSection`). Devices and Automations both use it, so switching Home tabs keeps the heading's size and position.
- **Header title** (`typography.header-title`): the stack header title in `DefaultHeader` and `ResourceHeader`.

## Layout

Metro sets NativeWind's `inlineRem` to 16, so rem-based utility sizes resolve from a 16 dp base; numeric React Native `StyleSheet` values are dp. Device tiles adapt between grid cards and open list rows: grid tiles have a 112 dp minimum height, while list rows have an 84 dp minimum and use a sibling boundary. Grid cards keep their inset and control spacing; Slider controls span the grid row and retain their content alignment. No fixed error height is used.

The compact-alert tokens define its icon gap, the space after a control, and the tile content inset. They apply to dashboard-widget feedback, not as a new global spacing scale.

Screens use a 16 dp gutter (`spacing.screen-gutter`) and 48 dp minimum touch targets (`spacing.touch-target`) for every header action, tab and row action. Form and settings content caps at 448 dp and centers on wide windows; recovery states center within the same cap. In-place section switchers float at the bottom: the pill bar keeps 16 dp side margins, 8 dp above, and at least 16 dp (or the bottom safe-area inset plus 8 dp) below. On Home nothing is painted around the pill: the list scrolls behind it and reserves its measured height as bottom padding, and the snackbar sits above it. Content that a snackbar can cover reserves its measured height plus 16 dp as bottom padding while it is shown.

## Elevation & Depth

Device tiles, compact alerts, headers and both tab bars are flat. Grid tiles use their theme surface and outline; list rows remain open with a quiet boundary between siblings. Separation comes from tone, not shadow: the bottom pill bar sits on the subtle tile fill, the selected pill uses the amber accent, and command snackbars use the charcoal secondary surface so they read above content without elevation. Other app components retain their existing shadow helpers.

## Shapes

Device grid tiles use gently rounded corners (`rounded.device-tile`); list rows remain square and open. Existing Reusables cards and snackbars use the native card radius, while status chips keep a tighter corner. Navigation pills are fully rounded: the bar uses `rounded.pill-bar` and each 48 dp tab `rounded.pill-tab`. Icon badges (operation type letters, Radio options, the small Color swatch) are circles. The compact error has no container shape because it has no separate card, border or background.

## Components

### Alerts

- **Default Alert:** Keep the existing local Reusables card appearance and API for forms and other callers: themed card surface and border, rounded corners, and its current internal spacing. Compact mode is opt-in.
- **Compact widget alert:** `compact` removes the card surface, border, absolute icon placement and internal padding. The `CircleAlert` icon stays in normal flow, aligns with the first text line and uses `spacing.compact-alert-icon-gap`; copy uses `typography.support` and wraps with native font scaling. Compact copy inherits the full semantic destructive color: in dark mode, `#FF5252` on `#211D16` measures 5.2562:1. Existing noncompact descriptions retain their established destructive/90 styling.
- **Where compact applies:** dashboard widget cells, the widget list and widget placement use the compact variant for local, non-command errors. Home device tiles never render an inline alert; their failures go to the list snackbar described under Device Tiles.

**The Opt-In Alert Rule.** Compact alerts are opt-in for widget surfaces; every other Alert keeps its bordered card treatment.

### Command Snackbar

One nonmodal snackbar reports failed device commands, owned by the surface that sent them: the dashboard (`WidgetCommandSnackbar`) or the Home device list (`TileFeedbackProvider`). It sits 16 dp above the bottom safe area with 16 dp side margins and a 448 dp maximum width, on the charcoal secondary surface with its on-secondary text (`components.command-snackbar-*`). The message names the device or widget and wraps; actions sit right-aligned below it: an amber **Retry** text button (64 × 48 dp minimum) when the failed command can be retried, and a 48 dp close target. A newer failure replaces the current one; retry and close are guarded against stale identities.

**The Stable Geometry Rule.** Command feedback never resizes tiles or grid rows, moves other content or changes scroll position; it overlays in the snackbar, and lists reserve its height as bottom padding.

### Headers and Navigation

Quiet, canvas-colored chrome that gets out of the way of devices and controls.

- **Screen header (`DefaultHeader`):** 56 dp minimum, canvas background, 16 dp gutter. A 48 dp Back target with a 24 dp arrow aligned to the content gutter, then the title (18/24 dp, 600, up to two lines) with an optional single-line 12/16 dp muted `subtitle` for status such as "Offline · Living room". An optional `trailing` slot holds one 48 dp action, such as the Device settings gear (22 dp). The device screen puts the device name, status and gear here so no title row sits above the dashboard. When the Home tile is a Switch and the device is off, dashboards and their tabs give way to one round 160 dp power button centered on the plain canvas (subtle tile fill, 64 dp power icon, no card or outline) with "Turn on" below it and a 48 dp "Show dashboards" text action. The two views cross with a 280 ms fade, or none with Remove animations.
- **Resource header (`ResourceHeader`):** detail screens title the header with the resource being edited, not its type: the device (in Device settings, "Settings · <room>"), automation, operation, widget, dashboard, room or data source name over a muted "<Kind> · <context>" line, such as "Operation · Number · Pico Controller", "Widget · Radio · <operation>", "Dashboard · <device>", "Room · <home>", "Data source" or "Automation · Enabled". Until the name loads, and in recovery states, the title is just the kind. The content below drops the repeated "<Kind> details" heading and any helper that only restates it; create screens keep their "Create …" heading and helper, and their header uses the same verb as that heading and the submit button ("Create device", "Add result"). Header titles use sentence case.
- **Home app bar (`ProfileHeader`):** growing 64 dp minimum with separate named 48 dp targets for the home picker (24/32 dp, 600 home name), the Home settings gear (22 dp) and the profile avatar. A single muted 12/18 dp status line appears only for a connected data source.
- **Bottom pill tabs (`BottomTabs`):** a floating, horizontally scrollable pill bar for switching sections in place: Devices / Automations on the home screen, and dashboards on the device screen when there are two or more (hidden while the device is offline). The bar uses the subtle tile fill with 4 dp padding; each tab is a pill of at least 48 dp with a 14/20 dp label and an optional 18 dp icon stacked above it. The selected tab uses the amber accent fill with on-accent icon and text at 600 weight, like other selected options; others use foreground text at 500. Android Back returns to the first section before leaving the screen. Tabs share the bar while their names fit. When they do not, long names are cut with "…" and take the space that short names leave. Each keeps at least 144 dp (times the text size); below that the bar scrolls, keeps the selected tab in view and shows a chevron with a short fade at each side that hides more tabs; tapping it scrolls. This follows the measured width, not the number of tabs. The amber fill slides to the pressed tab (see Tab motion).
- **Top tabs (`TabBar`):** underlined tabs for settings-style forms that stay mounted while switching: Device settings (Overview, Widgets, Dashboards, and Sharing for the owner), Home settings (Overview, Rooms, Data source, Sharing; members see only Overview and Rooms), My profile (Account, Data sources, About), Data source details (Overview, Settings) and Automation create and details (Overview, Triggers, Conditions, Results). A tab that needs attention carries a ` •` marker after its label and a matching accessible name. Tabs are 48 dp, share the width (`grow` gives long labels more room), and sit on a hairline tile-border rule. The selected tab has a 2 dp foreground underline and 600 foreground text; others use muted text at 500.
- **Brand loader (`BrandLoader`):** the five-cell mark from the app icon, 96 dp, shown on the canvas while the session loads after the splash. A soft dip in brightness travels across the cells in an 1800 ms loop; the wave gap takes the canvas color. With system Remove animations on, the mark stays still. Other loading states keep the native indicator.
- **Tab motion (`tabMotion`):** the selected marker is one object that moves, in `BottomTabs` and `TabBar`. Pill or underline, label color and icon color share 280 ms with an exponential ease-out; the first render is settled, not animated. The marker starts on press, one frame before the section renders. On Home the new section also fades in over 24 dp from its tab's side. Settings panels switch in place without motion, because they hold drafts. With system Remove animations on, every change is instant.

### Shared Native Controls

Shared Button, Input, InputNumber, PasswordInput and DefaultHeader expose only the current native brand rendering. Omitting a variant never selects an old visual branch. List tiles have one ListRow presentation. `common/Text` adapts Reusables Text using the native type scale, current foregrounds and caller-owned line limits; recovery and legal copy wrap. Loading is a native 32 dp progress indicator with the current foreground, Divider uses the theme border, and MarkdownDisplay keeps themed body and separator roles with underlined foreground links.

`ConfirmDialog` owns a native Modal and named PortalHost with Reusables AlertDialog, a scrollable body and stacked full-width brand actions. Cancel and Android Back preserve the caller's state without a mutation. `SenswaveModal` is the current full-screen native content shell with a growing header and a 48 dp Close target; What's New retains its version lifecycle within that shell. Icon selection always uses the compact four-column BottomSheetSelect, never that shell.

Global RootToast and its keyboard dismissal are retired across next-dev, including initialization, unknown routes and late responses. Home read failures retain cached content and show local Alert/Retry; a confirmed empty account shows onboarding. Other failures stay with their form/list/Result. The dashboard and Home device-list Command Snackbars keep their separate ownership.

### Device Tiles

- **Grid:** Themed tile fill and outline, a 12 dp content inset, rounded corners and a 112 dp minimum height.
- **List:** Transparent, square rows with an 84 dp minimum height; keep the existing boundary only between siblings.
- **Controls:** Keep controls within the tile's current layout. Tiles never show inline errors: Switch, Slider, Options and Display failures report to the list-scoped Command Snackbar, and the tile rolls back to its last reported value. After a missed update, a 14 dp clock badge overlays the device icon without changing layout.
- **Entry points:** Tapping a tile opens the read-only device screen; a long press opens Device settings for owners and managers.

### Automation Tiles

Automations reuse the device-tile vocabulary so the Home sections read as one system. Devices and Automations share list geometry (`common/homeList`) and each offers the same list/grid toggle with its own stored choice. Both tiles also share one anatomy (`common/homeTile`): the icon sits beside the name (20 dp icon and 14/20 dp name in cards, 22 dp and 15/21 dp in rows), with details under the name. Every tile says Enabled or Disabled in a 12/18 dp status line under the name (green or muted dot), the same words as the details screen; On/Off would read as the automation running now. Owners and managers also get the amber Switch of device tiles (`SwitchDeviceTile` with `showValue={false}`), at the bottom right in cards and at the trailing edge in rows, with a spinner only after 300 ms. A failed change rolls back and reports in the list-scoped Command Snackbar. Like Devices, a muted helper under the heading explains the row actions when the list has items ("Tap to edit. Use the switch to enable or disable it."). A tile whose automation has no trigger replaces the status text with "No trigger" and uses the error tone for the status dot; the accessible name keeps the state and adds "No trigger". An enabled automation that used all its runs for today shows "Daily limit reached" the same way.

### Automation Safety Notice

The Results section of the automation form opens with a warning against attaching dangerous devices (`AutomationSafetyNotice`). It is a full-width box with 8 dp corners, 12 dp padding, a 1 dp border and a 20 dp triangle icon beside a 14/20 dp semibold title and 14/20 dp body, all in the theme's warning tone. People who cannot add results do not see it.

### Dashboard Widgets

A dashboard fills the screen: its rows share the height between the header and the
tab bar, and it scrolls only when a row would drop below 48 dp (more with larger text).
Tiles under 88 dp tall are compact: at least 140 dp wide, Switch, Slider and Color put
the name beside the control; narrower ones keep a 12/16 dp name. Slider puts it on one
line with the value, and Color puts it above a 28 dp swatch. A Radio with room for only
one option shows its name and the selected option, as an amber pill with the option's name
or as badge and name when there is room, and a tap opens a sheet with every option. When
one line cannot hold labelled options, a taller Radio wraps them into rows; only then do
labels drop to icons, and scrolling is the last resort. Compact names take a second line
when the tile has room.

Missing readings never look like real values. Slider shows an em dash with a muted thumb,
Switch an empty dashed track with a dash, Color an empty swatch with a dash (no wheel),
and Radio no selection. The controls still work, so the first command can set a value.

When the home's data source is disconnected, failed or missing, a compact notice above the
grid says so, all dashboard controls are disabled, and owners get one text action to the
connection. Checking, connecting, restarting and unknown states show the notice but keep
controls on.
Pull to refresh also rereads the source state.

Dashboard controls reuse the device-tile surface and border roles, 12 dp corners,
8 dp compact insets and 14/20 dp labels. On dashboards, amber marks only what is on or
selected. Button tiles have no state, so they use the subtle tile fill with a stronger
outline and foreground text. Selected Radio options use amber; Switch uses an amber/neutral indicator rather than a red/green
card. The Switch grows with its tile, from 40 × 24 dp
up to 80 × 48 dp, with a 16/24 dp label on large tiles. Display separates its muted name from its 24/32 dp readout and preserves zero
and missing values. Names truncate within small cells while their accessible names
remain complete. Narrow Sliders stack identity and value above the 48 dp control.
Radio tiles show the widget name on one line when height allows and drop it before
the options get squeezed; the name always stays the group's accessible label.
Each option stacks its configured icon in a round 32–48 dp badge (amber fill when selected,
the subtle tile fill otherwise, with no outline) above a single-line 12/16 dp label.
Options share the cell's long axis so every option fits by default; the cell
scrolls, with an indicator, only when an option would drop below 48 dp.
When a labelled option would be under 56 dp wide or 52 dp tall (more with larger
system text), all labels go and the icons stay; labels remain the accessible names. Color tiles of at
least 160 × 200 dp show an inline hue ring with a center preview and a brightness
slider, plus an edit button in the center that opens the sheet editor; releasing a drag sends the new HEX once, and a rejected send snaps the ring
back to the kept color with the error on the tile label. Smaller Color tiles show a
centered 44 dp round swatch that opens the themed bottom-sheet
editor. Button/HexColor configuration uses that
same field/editor, with local configuration confirmation instead of a live send.
Keep the rectangular color control, HEX input, preview and named Cancel/Confirm
actions on the sheet; valid input, gesture drafts, failure recovery and keyboard
reachability follow the [UI policy](docs/agent-guide/interface.md). Use a quiet
20 dp color handle and a 24 dp hue track with a 48 dp touch area.

Widget creation and read-only details follow the existing FormSection layout,
outlined fields, selection sheets and inline feedback. Destructive definition
deletion stays below configuration; dashboard unlink has its separate confirmation.
Creation actions grow to the bottom of the same keyboard-aware scroll, including
the Radio option form. Do not make shared FormSection defaults bottom aligned:
details retain their natural configuration/save/delete sequence.
The device screen is a read-only dashboard: the selected dashboard fills the
screen with no title row, free-cell placeholders, Add/details, placement or unlink.
An empty device points managers to Settings › Dashboards. Layout editing lives in
`device/dashboard/layout`, opened from that tab: there the complete grid is visible
even when empty, with quiet dashed free cells and neutral add icons, and tapping a
free cell opens widget choice immediately. Widgets there are previews and never send
commands. A tap selects one with a 2 dp `focus` outline, and a fixed bottom bar names it and
offers Remove; holding a widget is a shortcut to the same confirmation. The bar keeps its
height, so selecting does not resize the grid. Moving or resizing a placed widget means
removing and adding it again, because the API has no placement update.
The placement editor uses a neutral selected preview with a 1 dp outline, reserving
teal for active gesture/focus. Use a subdued move affordance and 16 dp diagonal
icon on a subtle corner surface within a 48 dp resize hit target; avoid the large
inverse corner block. Geometry
snaps to grid cells; no numeric size form or +/- toolbar appears on the dashboard.
One amber Add widget action confirms the unsaved layout.

Dashboard command failures use the dashboard-scoped Command Snackbar and follow
the Stable Geometry Rule. Keep an open color editor's error beside Confirm, with
its unsent draft retained. Do not duplicate that error on the dashboard. Source/read/unlink errors
and Home device-list feedback retain their distinct contextual treatment.

### Device Settings

Device settings (`device/details`) is the single place to configure a device, behind the gear or a tile long press, and only for owners and managers. `TabBar` tabs share one mounted screen so drafts survive tab switches: **Overview** (the device form and the confirmed Delete in one keyboard-aware scroll, 448 dp cap, 40 dp between major sections), **Widgets** and **Dashboards** (Add dashboard, rows that open dashboard details, and Edit layout). The owner also sees **Sharing**.

**Widgets** groups widgets under their operation. Each operation is a compact 48 dp header row with no surface: a 28 dp circular type badge (13/18 dp, 700 letter, inverted foreground fill), the operation name (16/22 dp, 600) over a muted 12/16 dp "Operation · <type>" line, and a "+ Widget" text action. Groups after the first get a hairline divider and 20 dp spacing; widget rows are indented under their header and use the shared Switch with a 20 dp pending slot.

### Configuration Consistency

- **Secondary section actions:** Match Devices/Add device. Use
  `ContentSection.headerAction` with `SectionHeaderAction` beside the heading;
  helper text belongs 2 dp below the title, at the same position with or without an
  action. Add operation follows this rule in both picker and
  management views.
- **Icon fields:** Match Create Home's selected-value field and four-column icon
  bottom sheet. Dashboard and Radio offer their historical 16/15 contextual keys,
  without global search. Home/Device use their API catalogs; Automation uses its complete 318-key global palette in a virtualized four-column sheet. Preserve stored historical keys outside the choices.
- **Creation forms:** Keep one keyboard-aware scroll and growing bottom action;
  fields, errors and the action remain reachable on short windows and with IME.
- **Operation configuration:** Apply the design system to every conditional field,
  options subform and JSON-path editor, preserving exact typed payloads. A branded
  header around legacy controls is not a completed redesign.

## Do's and Don'ts

### Do:
- **Do** derive shell and Reusables semantic colors from the existing light/dark `ThemeProvider` roles.
- **Do** report device command failures in the owning surface's single Command Snackbar, with Retry and a 48 dp close target.
- **Do** keep compact widget alerts in normal flow, with the icon aligned to the first line and the tokenized gap; preserve the default Alert card everywhere else.
- **Do** put screen identity and status in `DefaultHeader` (`subtitle`, `trailing`) rather than a title row inside the content.
- **Do** name the edited resource in the header on detail screens (`ResourceHeader`), with its kind and context in the subtitle.
- **Do** choose tabs by purpose: `BottomTabs` for daily use (Home sections and device dashboards), where the thumb reaches, and `TabBar` for managing (settings, automations, profile), where the keyboard, Save and messages need the bottom of the screen.
- **Do** keep viewing screens read-only and route configuration through Device settings.

### Don't:
- **Don't** render inline errors inside Home device tiles, or let command feedback resize tiles, rows or the dashboard grid.
- **Don't** add a nested border, colored rail, shadow, separate card or fixed height to the compact widget alert.
- **Don't** add a title row above the device dashboard, or show free cells, placement or unlink outside `device/dashboard/layout`.
- **Don't** give the header, tab bars or snackbar a shadow; they separate by tone.
- **Don't** repeat the header as a "<Kind> details" heading or a helper that restates it inside the content.
- **Don't** replace the incumbent Senswave palette with Material color values.
