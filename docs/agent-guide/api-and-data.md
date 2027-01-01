# Domain and API contracts

## Home tile controls

`PATCH v1/devices/{id}` accepts the existing tile fields with two additional type
strings: `Slider` and `Options`. Both use `operationId`; `displayableOperationId`
remains the Display readout reference. Slider configuration contains `step`
(default 1; 0 permits continuous Number operations) and `unit` (at most 5
characters). Its finite ordered range comes from the Number/Integer operation.
Integer sliders require a positive integral step. Discrete ranges are limited
to 10,000 steps to match the installed native slider's allocation limit.

Display responses add `configuration.range = { min, max }` for Slider and
`configuration.options: string[]` for Options. Options are operation-owned names;
their MQTT payload values stay inside the operation contract. Send a number or
an exact option name through the existing `POST v1/devices/{id}/tile/action`
body `{ value }`. Backend validates type, range/step or option membership and
retains existing device ownership and action permissions. No database migration
or new endpoint is required. Existing Default/Switch/Display payloads remain valid.

## Display summaries with multiple readings

Display keeps `displayableOperationId`, primary `tile.value` and `configuration.unit`.
Its configuration may also include `label` (up to 64 characters) and `readings`
(up to eight additional entries `{ operationId, label, unit }`, units up to five
characters). Each reference must select a different Number, Integer or Boolean
operation on the same device, excluding the primary operation. Configuration
writes omit runtime values and types; the server normalizes them before saving.
Display now accepts a Boolean primary operation for a read-only On/Off summary.
It still rejects actions through the tile action endpoint.

Display responses decorate the primary configuration with `label` and
`operationType`; each additional reading receives `value`, `operationType` and
its operation name when its configured label is empty. Keep native readings;
never invent unit conversions. The existing tile update event covers primary
and additional references. An operation referenced by a tile must be unassigned
before deletion. Existing scalar consumers and V1/V2 configuration envelopes stay
compatible. The implementation is in the sibling backend checkout and must be
integrated before clients rely on the additional metadata. Verify the backend
solution build and Devices test projects when changing this shared contract.

BooleanOperation presence `false` means Inactive, separately from a switch
reporting Off. Inactive summaries keep a disconnected icon beside the room in a neutral status chip, mask cached values
with em dashes and block commands; live subscriptions continue so they can
recover. Missing presence remains Status unavailable and is not inferred as
Inactive. No configured presence means no availability claim.

## Domain model

| Entity | Meaning |
|--------|---------|
| DataSource | MQTT broker feeding data in; system parses + stores it. Has Subscriptions (MQTT topics). |
| Device | Hardware unit. Has **Operations** (functions) and **Widgets** (dashboard UI controls). |
| Operation | One device function. Has `topic` (MQTT) + `type`. |
| Widget | Dashboard control bound to one Operation. |
| Home | Aggregates Devices into Rooms. Shareable with RBAC. Has one DataSource. |
| Automation | Fires Operations automatically when Conditions match. |
| Dashboard | Per-device configurable widget UI. |

**Home roles (RBAC):** `Display` = view + act. `Manage` = `Display` + configure Home settings.

## Core types

**Operations**
```ts
type OperationType = "Boolean" | "Number" | "Integer" | "Text" | "HexColor" | "Options";
```
Each Operation has `topic` (MQTT) + `type`. `Options` type carries a configurable allowed-string list (edited via `OptionsOperationFormModal`). `HexColor` = hex string. `Number`/`Integer` support decimal-separator config.

**Widgets**
```ts
type WidgetType = "Invalid" | "Empty" | "Button" | "Display" | "Switch" | "Radio" | "Slider" | "Color";
```

| Widget | OperationType | Behaviour |
|--------|---------------|-----------|
| Button | Any | Sends configured value on press |
| Display | Text / Number / Integer | Shows current value, read-only |
| Switch | Boolean | Toggle true/false |
| Radio | Options | Pick from the widget's configured operation options |
| Slider | Number / Integer | Range slider, configured min/max |
| Color | HexColor | Full color picker (`reanimated-color-picker`) |
| Empty | — | Placeholder grid slot |
| Invalid | — | Misconfigured-widget fallback |

**Automations**
```ts
type ConditionType = "Boolean" | "Number" | "Text" | "Option";  // unknown types are kept and shown as unsupported
type ResultType = "Operation";
type TriggerType = "Operation";  // unknown types are kept and shown as unsupported

const OperationToConditionMap: Record<OperationType, ConditionType> = {
    Boolean: "Boolean",
    Number:  "Number",
    Integer: "Number",
    Text:    "Text",
    HexColor: "Text",
    Options: "Option",
};
```
An Automation has `triggers` (an Operation whose value change makes the backend check the automation), `conditions` (all must match; none means it always runs) and `results` (which Operations fire, with what value). There is no condition connector. Responses also carry `lastTriggeredAtUtc` (ISO string or `null`). Limits: 1–7 triggers with no repeated operation, 0–7 conditions, 1–7 results. An automation saved before triggers existed has none and does not run.

| Call | Body or result |
| --- | --- |
| `GET v1/automations/display?homeId=` | `{ items, homeRunLimits: { runsToday, runsPerDay } }`; 200 with no items for an empty home, 404 is a read error |
| `POST v1/automations/` | `{ homeId, name, icon, triggers: [{ type: "Operation", operationId, configuration: {} }], conditions, results }`; 409 `NameAlreadyExists` or `AutomationsLimitReached` |
| `PATCH v1/automations/{id}` | `{ name?, icon? }` only; triggers, conditions and results change through their own `PUT` and `DELETE` calls |
| `PUT v1/automations/triggers/{automationId}` | `{ type: "Operation", operationId, configuration: {} }`; 409 when the operation already triggers it |
| `DELETE v1/automations/triggers/{triggerId}` | 400 for the last trigger |
| `DELETE v1/automations/conditions/{conditionId}`, `DELETE v1/automations/results/{resultId}` | Removes one saved child |

A response trigger is `{ id, type, operationId, operationName, configuration }`. Validate `triggers` and `lastTriggeredAtUtc` in the list and details reads (`utils/automationRules`). Conditions and results are typed, like widgets:

| Child | Shape |
| --- | --- |
| Condition | `{ id, operationId, operationName, type, configuration }` |
| `Boolean` condition | `configuration: { value: boolean }` |
| `Number` condition | `configuration: { min, max }`, both finite, `min < max` |
| `Text` condition | `configuration: { value: string }`, not empty |
| `Option` condition | `configuration: { values: string[] }`, at least one option name in the operation's order; matches when the operation shows one of them |
| Result | `{ id, type: "Operation", operationId, operationName, configuration: { value } }` |

A result `value` has the type its operation accepts: JSON `true`/`false` for Boolean, a number for Number and Integer, text for Text and HexColor, an option name for Options. Never send `"true"` or `"5"` as text to a Boolean or numeric operation. The backend answers 400 with `ValueNotAcceptedByOperation`, `ConditionNotSupportedForOperation`, `InvalidConditionConfiguration` or `InvalidResultConfiguration`; `utils/automationRules.automationErrorMessage` maps the known codes to inline text.

Each automation carries `runLimits: { cooldownSeconds, cooldownEndsAtUtc, runsToday, runsPerDay }`; days are UTC days. Validate `runLimits`, `homeRunLimits` and the child lists with the shared validators in `utils/automationRules`. Every automation call needs only manage access to the home, so owners and managers have the same rights; viewers read.

Child operation choices use `GET v1/devices/operations/display?deviceId={deviceId}&size=2147483647`; keep both the selected device identity and full-collection limit. Map Boolean to `Boolean`, Number/Integer to `Number`, Text/HexColor to `Text` and Options to `Option`. Child forms first read the selected operation with `GET v1/devices/operations/{id}` to learn its type, range and options. A new automation keeps child drafts locally until its create POST. Owners and managers add to a saved automation with `PUT v1/automations/conditions/{automationId}` or `PUT v1/automations/results/{automationId}` with the shapes above. Preserve entered strings exactly. Number conditions require finite bounds with `min < max`; Boolean `false`, zero and negative finite bounds are valid.

**DataSources**
```ts
type MqttVersion = "MqttV5" | "MqttV311" | "MqttV310";
type DataSourceDto = { id, name, url, clientName, port, mqttVersion, tls };
type SubscriptionDto = { id, topic };
type CreateSubscriptionRequest = { topic };
```
Topic payloads parsed via per-Operation JSON path selectors to extract values.

**Home**
```ts
interface Home { id, name, icon, isOwner, canManage?, dataSource: HomeDataSource, location: Location, rooms: Room[] }
// GET v2/homes/{id} and GET v2/homes return permissions { manages, owns } instead of isOwner and
// canManage. HomeProvider maps both; the home picker maps owns to isOwner.
interface HomeDataSource { id, name, state }
// Both endpoints return the list dataSources [{ id, name }], never a state. The name can be empty.
// A home has at most one data source today, so HomeProvider maps the first one to dataSource.
// The state comes from GET v1/homes/{id}/datasources and from SignalR.
```

**User**
```ts
enum ThemeMode { Light = "light", Dark = "dark", Default = "default" }
interface UserData { language: string; theme: ThemeMode; email: string; name: string; image?: string; hasActiveConsent: boolean }
```
`name` = first char of email uppercased + rest before `@`. `Default` theme = follow system.
UserProvider validates consumed account fields before applying account or theme state and returns read, JSON and shape failures through `Result`.

**Result pattern**
```ts
SimpleResult.success() / SimpleResult.failure("message")
Result.success<T>(data) / Result.failure<T>("message") / Result.failureWithData<T>("message", data)
```

## API layer

- Hook: `useHttpClient()` → `get`, `post`, `patch`, `put`, `delete`.
- Returns `HttpResponse`: `{ isSuccess, statusCode, response }`.
- 15s request timeout. `get(path, { timeoutMs })` changes it for one request.
- **401** → auto token refresh, retry once with new token.
- **451** → logout (`LegalMiddleware`: user has not accepted latest Terms/Privacy).
- **403** with the error code `NoConsents` → the same logout, for backends that do not send 451 yet.
- Any other **403** → the user sees the resource but lacks the right for the action. Never log out. A screen that
  changes something in a home builds its failure text with `requestFailure(response, fallback)`
  (`src/utils/requestFailure.ts`), which explains the missing right.
- Path prefix `/api/v1/...` or `/api/v2/...`, built by `ConfigurationProvider.getApiUrl`.
- Use the v2 endpoint where one exists. A v2 list answers 200 with no items when it is empty, so
  404 is a read error. The v1 lists of operations, rooms and home sharings do the same.
- `auth/confirmEmail` stays on v1, because v2 can answer a failed confirmation with a redirect
  that looks like success ([issue 317](https://github.com/SenswaveLabs/backend/issues/317)).

`HomeProvider.initializeCurrentHome()` returns success/failure and always releases
its loading state, including location, request and response-parsing failures.
Every initializer failure stays in local `error` state and returns `false`; a confirmed 404 clears that error and represents an empty account. The home screen shows Alert/Retry while retaining cached content after a failure. The existing `silent` option is accepted for caller compatibility and never enables global notifications. This is client state only, with no change to backend contracts. Home selection remains available before a
current home has been established.

After a successful delete/leave, call the initializer with
`{ silent: true, removedHomeId: id }`. It discards that home before recovery I/O,
including when the initiating screen lost focus. It preserves a different current
selection, including one selected during recovery. If another home is already selected when removed-home recovery starts, it is retained without another `/current` read. A failed initializer sends the
active details screen to the picker; it must not repeat the destructive request.
Ordinary initialization and refresh callers keep their existing behavior.

`HomeProvider.refreshCurrent(options?)` returns success/failure and always
releases its global loading state, including thrown or malformed detail reads.
No-argument callers retain the existing full loading behavior. Passing
`{ homeId, background: true }` reads only that captured home, updates it only
while it is still selected, and leaves global loading unchanged; stale, invalid
or failed responses return `false`. This is a client context option with no API
contract change. The captured-home guard is scoped to the authenticated app's
`HomeProvider` lifetime: the app layout unmounts it on logout, while access-token
rotation retains it for the same account. If the app later switches authenticated
accounts without remounting the provider, add an account-generation guard.

Entering a home never waits for the state of its data source. `setCurrent`,
`initializeCurrentHome` and `refreshCurrent` read `GET v2/homes/{id}`, show the home and return.
`HomeProvider` then reads `GET v1/homes/{id}/datasources` →
`{ state, dataSources: [{ id, state }] }` in the background and takes the state of its source,
without changing `loading`, `error` or the returned result. This read can take 25 s, so it has a
30 s timeout. It answers 404 when the user has no access.

- `Checking` is a local state, used until the first state arrives. The API never sends it.
- `Empty` means that the state is unavailable. The API sends it when it cannot read the state, and
  the app uses it when the first read fails.
- A refresh of the same source keeps the known state and takes the new name. A failed state read
  after it also keeps the known state.
- A `dataSourceStateUpdate` that arrives during the read wins over the response. A late response
  cannot change another home or another source.

The home picker reads `GET v2/homes`; no items means an account without homes.

Deletes never ask the user to remove uses first. The backend removes or unlinks what depends on
the item, and the confirmation says what that is:

| Delete | What else happens |
| --- | --- |
| Home | its devices, rooms, automations and sharings are deleted; the data source stays |
| Device | its operations with their history, widgets and dashboards are deleted |
| Operation | its history and widgets are deleted; a tile or presence that used it goes back to default |
| Widget | it disappears from the dashboards |
| Dashboard | nothing; the widgets stay |
| Automation | its triggers, conditions and results are deleted |
| Broker | it is disconnected and deleted with its subscriptions; its operations have no topic and its homes no data source |
| Subscription | operations that used it have no topic, but keep their history and widgets |
| Data source of a home (unlink) | its subscriptions are deleted; operations in the home have no topic, but devices, history and widgets stay |

Deleting a device or an operation also disables the automations that used it. The confirmation
names them (`reviewWarning`); when they cannot be read, it only says that this happens.

**Review of an automation.** `review: { requiresReview, type, description }` in the list and the
details says why the backend disabled an automation. `OperationDeleted` names the deleted
operations in `description`; an unknown `type` gets a general text. Enabling the automation clears
the review, and 409 `AutomationIncomplete` means that it has no trigger or no result. The live
update `automationRequiresReview` with `{ homeId, automationId }` reloads the list.

**Operation without a topic.** `topic` is empty after its subscription or broker was deleted. A
command of its widget or tile answers 409 `OperationNotLinked`; `commandFailure` has the text.

`DataSourceStateGet` reads `GET v1/datasources/brokers/{id}/clients`; the response
uses a known `connectionStatus` and string `latestSessionId`. Known states are
NotStarted, Working, Restarting, Stopped, Connecting, Connected, Disconnected and
Error. Unknown strings are unavailable, not Disconnected. List tiles enable
inline recovery: failed, malformed and thrown reads keep the status unavailable
with Retry for that same GET. Focus and request generations bind results to the
current broker row, and the authenticated app teardown invalidates late work.
Every status-reader caller uses local error feedback and Retry; no global toast fallback exists. These client behaviors do
not change the API contract.

`DeviceListProvider` owns client-side device-list loading and error recovery. It
requests the complete collection from `GET v2/devices/display` with `size=2147483647` (the API's full-collection
sentinel); omitting size returns only ten devices and gives incomplete room filters.
It derives room filtering from the current home's device collection, preserves a
valid selected room during refresh and resets to All on home changes. Collections
from another home are hidden immediately and late list responses are ignored.
Failed reads retain cached current-home devices and expose an inline error;
a response with no items represents an empty collection. `refresh()` invokes the current home's
full-collection loader and resolves only after the latest read settles. It returns
`true` for a validated collection, also an empty one, and `false` for transport,
response, JSON, shape, stale-read, stale-home or missing-home outcomes. Failed reads
preserve cached devices and expose the inline error; stale reads cannot change the
current collection, error or loading state.
`refreshDevice(deviceId)` returns `true` only when its read matches a device in
the still-current home's cached collection; HTTP, parsing, identity or home/device
binding failures return `false` and preserve the cache. Retained device-update
callbacks consult the current home and device collection before accepting updates.
The cache updater validates consumed device fields as well. Its optional captured
home ID lets `refreshDevice` preserve retained initializer callbacks while rejecting
updates bound to a previous home. Live tile and command readers validate the matching
device ID before changing either their reported values or the shared cache.
Operation deletion uses this result to keep refresh Retry local after DELETE has
been accepted. These are client context behaviors; backend API contracts are
unchanged.

`DeviceProvider` owns the selected device's dashboard collection and display
resource. It reads `GET v2/devices/dashboards/display?deviceId={deviceId}&pageSize=100` and
`GET v1/devices/dashboards/{dashboardId}/display`; `loadError` carries dashboard
read recovery to the screen. Binding another device clears the previous device's
list and detail, and a detail response is accepted only for the active device,
dashboard and collection request. The context keeps its existing `refresh` and
`smartRefresh` signatures. This identity and local recovery state do not change
server contracts.

A data point is one MQTT topic that the broker of a home listens to. `useDataPoints` reads
`GET v1/devices/datapoints?homeId={homeId}&page={page}&size=100` until it has `totalCount`
items of `{ id, topic, dataSourceId, deviceId }`; `deviceId` is `null` for a free one. Operations
of one device can share a data point, operations of different devices cannot. The read needs
`Manage` on the home (403), and a home without a data source gets an empty list.
`POST v1/devices/datapoints` with `{ homeId, topic }` returns 201 `{ id }`, also for a topic that
already exists; 404 means no data source and 409 the limit of topics. The topic is names with
single slashes between them, without `#`, `+`, `*` or a leading `$`; `newTopicError` has the same
rules. `POST v1/devices/operations`
still takes the `topic` and reuses its data point. It answers 409 with `TopicUsedByAnotherDevice`
or `DataSourceReferenceAlreadyInUse` when another device has the topic, and with
`OperationsLimitReached`.

`PATCH v1/devices/operations/{operationId}` takes `name`, `dataPointId`, `isJson`, `jsonNames` and
`saveOnUserAction`, all optional, and answers 204. Send only changed fields. The data point must
already exist; `isJson: false` also removes the JSON path. The type and settings such as range and
options cannot change. Errors: 400 `OperationValidationFailed`, 404 `DataSourceReferenceNotFound`
or `BrokerNotFound`, and 409 `DataSourceReferenceAlreadyInUse`.

Widget creation reads `GET v1/devices/widgets/types?operationId={operationId}`
together with the operation. The response is `{ operationId, available: [{ type }],
unavailable: [{ type, unavailabilityReasons: [{ code, description }] }] }`. The
backend decides which types fit, including Slider range requirements; do not copy
those rules into the app. `parseWidgetTypeAvailability` requires a matching
operation ID and valid entries, and drops types without a creation form, such as
`TimeSeriesGraph`. A failed or malformed read, or no remaining available type,
blocks creation with local Retry. "Available" means only that the type fits, so the
POST can still fail. Widget details do not read this endpoint.

`PATCH v1/devices/widgets/{widgetId}` takes `name`, `enabled` and `configuration`, all optional,
and answers 204. `configuration` replaces the stored one, so the app always sends it complete, and
only when it changed. The type and the operation cannot change. Errors: 400 for refused values, for
example a name with one of `:`, `;`, `'`, `"` or a backtick, and 409 `WidgetNameAlreadyUsed` when
another widget of the operation has the name.

`WidgetList` reads `GET v2/devices/widgets/display` page by page, at most 100 widgets each. Every
page also has `operations`, all operations of the device, so an operation without widgets keeps
its section and its Add widget action.

Every device in `GET v2/devices/display` and `GET v2/devices/{id}` has
`permissions: { acts, manages, owns }`. `GET v1/devices/{id}/display` has none, so the device list
keeps the ones it knows. The live update `devicePermissionsUpdate` reloads the list.

The owner of the home sets the access of a person to one device. `GET v1/devices/sharings?deviceId=`
lists every person of the home with `sharingId`, `friendEmail` and `sharingType` (`Display`, `Action`
or `Manage`); `sharingId` is null when the access comes from the home. `PUT v1/devices/sharings`
with `{ deviceId, sharingType, friendEmail }` sets it, and `DELETE v1/devices/sharings/{sharingId}`
returns to the access from the home.

A device in `GET v2/devices/display` that the backend cannot read has
`error: { code: "DeviceParsingFailed", description }` and an empty tile type; otherwise `error` is
null. Its tile shows "Can't read device" and has no control, and still opens the settings, where
the tile can be chosen again.

Device settings receive an empty `type` for a tile or a presence whose stored type the backend does
not know. The form opens that section, asks for a new type and sends nothing for it until the user
chooses one. When the stored types are known but the device list reports the device as unreadable, its
operation is the cause; the settings show the `error` description and ask for another operation.

`GET v2/devices/{id}` returns `room: { id, name }` instead of `roomId`; device settings map it.

Dashboard placement uses `PUT v1/devices/dashboards/{dashboardId}/widgets` with
`{ widgetId, row, column, rowSpan, columnSpan }`. This endpoint adds a placement;
it rejects a widget ID already on the dashboard and does not update its geometry.
The picker excludes already placed IDs, and gesture editing applies to the unsaved
placement. Removing a dashboard placement
uses `DELETE v1/devices/dashboards/{dashboardId}/widgets/{widgetId}`; it does not
delete the widget definition. Live widget controls keep
`POST v1/devices/widgets/{widgetId}/action` with `{ value }`: Button sends an
empty string, Switch a Boolean, Radio the exact option name, Color the exact hex
string and Slider a number. Preserve values and opaque IDs as received. The
server remains responsible for authorization and validates these writes.

Tile previews and widget initialization share `isConsumedOperation`: matching ID,
known operation type, string name and object configuration, with finite numeric
bounds when supplied and string option names for Options. Each preview also requires
its expected type and Slider range. Widget detail reads validate consumed step,
unit, Button value and Radio-option fields before exposing the form. This checks
client-consumed fields without changing payloads or imposing creation rules on
historical values.

Broker details accept one routed ID and validate every consumed settings field
against the matching response before mounting either panel. V1 detail reads use
`protocolVersion` (`MqttV5`, `MqttV311`, `MqttV310`) and Boolean `useTls`, matching
create/PATCH; `mqttVersion` and `tls` are not response aliases. Save updates this
same validated baseline. Accepted DELETE, including a 404, removes the entire
Overview/Settings tree before return navigation. Retained overview callbacks
cannot start actions after unmount; failed returns retry navigation only, with
`/dataSource/list` (which redirects to the My profile Data sources tab) as the direct-entry fallback. Subscription reads
require an array of string-ID/string-topic rows; failed reads retain the last valid
collection for that broker and expose a GET-only Retry. Previous-broker rows stay
hidden immediately after an ID change. These are client validation boundaries,
with no backend contract change.

### Home and Device icons

Authenticated `GET v1/homes/icons` and `GET v1/devices/icons` return resource-specific
arrays of `{ key, labelKey }` objects, without a resource ID or an existing Home.
Keys are opaque and case-sensitive; the server owns label keys and the mobile app
maps the currently supported English labels. `useIconCatalog()` loads through
`useHttpClient()`, validates nonempty entries and unique keys, and exposes both the
entries and their derived key list. It shares in-flight/successful requests and scopes
its in-memory cache to the configured server and access token. A token refresh
conservatively reloads the catalog. Server, session or resource changes immediately
hide stale keys and ignore late responses. Failures expose inline feedback and retry,
never a local allowed list. The V1 catalog accepts only object entries; it does not
parse the previous string-array shape.

Home/Device forms pass the matching catalog to `IconSelector`; it exclusively constrains the four-column bottom sheet. Each choice shows the English label selected by its entry's `labelKey`; unknown labels fall back to the opaque key. There is no quick strip or search. `resourceIcons.ts` maps resource keys to native Lucide symbols for
presentation only, including safe Home/Device fallbacks. It is not an allowed list.
Unknown or historical selections keep their original stored keys; their display
fallback must never become a submitted replacement. Dashboard and Radio selection
use their historical local palettes (16 and 15 keys) in brand bottom sheets; these
are UI choice restrictions, not backend catalogs or a data migration. Existing
saved keys outside those palettes remain readable and unchanged on unrelated
saves. Automation uses the same compact bottom sheet with the complete 318-key global palette, virtualized for scrolling; its former 14-key quick list is not the allowed set. See the
[UI policy](interface.md) for the required presentation and behavior.

Create requires a nonempty catalog key, including validation of `home-outline` and
`bulb-outline` defaults. PATCH omits an unchanged icon, so unrelated edits remain
usable when the catalog fails. An omitted, null or empty icon preserves the backend
value; an exact unchanged historical key is accepted even if absent from the
catalog. A changed unsupported or wrong-resource key returns `400`. Existing v1/v2
reads retain their public `icon` field.

Coordinate rollout across a metadata-capable `SenswaveLabs/Next-Backend` V1 that
returns `{ key, labelKey }` entries and the updated web and mobile clients. Older
clients expect string arrays and reject the object catalogs.

**Auth endpoints**

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `v1/auth/login` | POST | Email/password login |
| `v2/auth/login/google` | POST | Google login with the ID token as `{ token }` (always forces `rememberMe`) |
| `v2/auth/register` | POST | Register with `source: "mobile"` |
| `v1/auth/refresh` | POST | Refresh access token |
| `v1/auth/confirmEmail` | POST | Confirm email (`userId` + opaque `code` query parameters) |
| `v1/auth/resendConfirmationEmail` | POST | Resend confirmation |
| `v1/auth/forgotPassword` | POST | Send reset email |
| `v1/auth/resetPassword` | POST | Reset password (code) |

**Feature endpoints**

| Feature | Endpoint | Method |
|---------|----------|--------|
| User data | `v1/users` | GET |
| User settings | `v1/users/settings` | PATCH |
| Delete account | `v1/users/account` | DELETE |
| Make consents | `v1/users/consents` | POST |
| Terms | `v1/legal/terms` | GET |
| Privacy | `v1/legal/privacy` | GET |
| API version | `v1/version` | GET |

**Login status codes**

| Code | Meaning |
|------|---------|
| 401 `NotAllowed` | Email not confirmed — show resend button |
| 401 other | Invalid credentials |
| 500 | Server unavailable |

## Authentication flow

- Email/password, Google OAuth, register + email confirmation, forgot/reset password.
- Token type: Bearer JWT. Access + refresh tokens stored in `expo-secure-store` only when `rememberMe` is on, including after a token refresh; app start deletes leftovers when it is off.
- App start: check API compatibility → auto-login via stored refresh token. Restore `rememberMe` from storage first and store the returned tokens, otherwise the saved refresh token expires (14 days by default in ASP.NET Identity) despite regular use.
- After any successful login → redirect to `/consents` (consent gate).

**Consent flow**
1. Login → redirect `/consents`.
2. Fetch `v1/users` → check `hasActiveConsent`.
3. False → show Terms + Privacy → `POST v1/users/consents`.
4. Any 451, or a 403 `NoConsents` → logout (consent expired/revoked).
5. Legal docs served versioned from API (summary + full markdown).

The confirmation link accepts one nonempty scalar `userId` and `code`. Treat the
code as opaque text and serialize both values with `URL.searchParams`; do not
decode, trim, or log the code or complete request URL. The HTTP timeout helper's
rejection log must also avoid request URL interpolation.
Native external links pass through `src/app/+native-intent.ts` before Expo Router's
installed extraction, state parser and local-parameter hook. That boundary validates
the original percent/UTF-8 query, rejects repeated consumed parameters, and adds
only the extra encoding required by this installed decode sequence. Do not add
decoding or extra encoding to the confirmation route or provider.

The mobile legal reader consumes `version`, `summary`, and `content`. `version`
and `content` must be nonblank strings; `summary` may be empty. Preserve their
exact values. Keep any other response members optional at runtime unless the
mobile reader consumes them.

## Real-time (SignalR)

Hub: `signalr/liveupdates/live`. Connects when authenticated. Auth via `accessTokenFactory` returning current `accessToken`. On failure: refresh the token when negotiation returned 401, then retry after 15s. Context: `useSignalR()` → `{ data: { connection? } }`.

**Client → server**

| Method | Args | When |
|--------|------|------|
| `Initialize` | `homeId: string` | Once when the active home ID or the connection changes. The backend updates the subscription when devices or the data source of the home change |

**Server → client** — `"Update"` event, signature `(updateType: string, data: any)`:

| `updateType` | `data` | Effect |
|--------------|--------|--------|
| `deviceTileActionUpdate` | `{ deviceId }` | Per-device registered callback (tile refresh) |
| `widgetsActionUpdate` | `{ deviceId }` | `device.smartRefresh(deviceId)` |
| `dataSourceStateUpdate` | `{ dataSourceId, state }` | Update DataSource state in active home |

Also `"AccessNotGrantedToHome"` `(homeId, message)` — logged only, no redirect.
Context: `useLiveUpdate()` → `addDeviceTileCallback(deviceId, cb)` (several listeners per device; returns an unsubscribe), `addHomeDataSourceCallback(cb)`.
