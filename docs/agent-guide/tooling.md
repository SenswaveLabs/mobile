# Tooling, builds and releases

## Commands

```bash
pnpm install --frozen-lockfile # install deps
pnpm android                  # first build (compiles native code)
pnpm start --dev-client       # subsequent runs (dev server)
pnpm typecheck                # TypeScript check
pnpm lint                     # Oxlint and Oxfmt checks
pnpm fix                      # Oxlint and Oxfmt fixes
pnpm hooks:install            # enable pre-commit formatting and end-to-end tests
pnpm test                     # every tests/unit/*.test.mjs suite (CI)
pnpm test:poc                 # auth, consent gate, email confirmation, support screens and reset behavior
pnpm test:data-sources        # source list/assignment, broker details, settings and subscriptions
pnpm test:homes               # home selection, joining, creation, settings, maps and recovery
pnpm test:dashboard           # home dashboard filtering, recovery and device-tile controls
pnpm test:automations         # automation list, create, details, children and state
pnpm test:build               # separate next-dev identity and Android version-code validation
pnpm test:icons               # Home/Device catalogs, selectors, glyphs and submission keys
pnpm test:e2e --device <id>   # Maestro flows on an emulator; erases app data, see tests.md
pnpm test:e2e:full --device <id> # the same, plus the journey that creates and deletes data
```

- Run `pnpm typecheck`, `pnpm lint`, and `pnpm test:poc` before committing.
- Use pnpm only; commit `pnpm-lock.yaml`. Keep all `dependencies` and `devDependencies` versions in `package.json` exact; `saveExact` applies this to future additions. Project pnpm settings live in `pnpm-workspace.yaml`; keep its existing build approvals.
- Security fixes for transitive dependencies are pinned as `overrides` in `pnpm-workspace.yaml`. Check them with `pnpm audit`. After an Expo, React Native or other parent upgrade, remove entries that the new parent no longer needs. Keep Metro on the version Expo requires, and keep the `@react-native/metro-config` override equal to the `react-native` version. Do not add new releases to `minimumReleaseAgeExclude` just to clear an alert.
- `patches/` holds one patch: `babel-plugin-module-resolver` reads the named exports of `glob` 14. Recreate or drop it when the package version changes, then verify `expo export`, `expo prebuild`, the ARM64 debug build and a running dev server while files change.
- Upgrade Expo one SDK at a time: use the versions `pnpm dlx expo-doctor` expects, regenerate `android/` with `expo prebuild` and build after each step. `expo prebuild` deletes and regenerates `android/`, so never keep manual changes there. Create a new development client after an upgrade.
- `plugins/withCmakeVersion.js` applies the `CMAKE_VERSION` environment variable to every native module, because most libraries ignore it and their default CMake fails on long Windows paths. It changes nothing when the variable is not set, as in CI.
- Release builds minify Java and Kotlin code with R8 (`android.enableMinifyInReleaseBuilds`), the default since SDK 58. Debug builds do not, so test a release build after adding a native library; a library that uses reflection may need ProGuard rules.
- Dev URL override: `ConfigurationProvider.overrideUrl(url)` — only when `EXPO_PUBLIC_ENVIRONMENT=Development`.
- Prereqs: Node.js **26.15.1** (`.nvmrc`), **pnpm 12.8.1** (`packageManager`), Android Studio + Java 17. Expo CLI comes from project dependencies.

Node.js 26.15.1 includes the 26.15.0 security fixes, among them the High-severity TLS, HTTP/2 and crypto issues CVE-2026-143941, CVE-2026-143942, CVE-2026-143943 and CVE-2026-143948 ([release notes](https://nodejs.org/en/blog/release/v26.15.0)), on top of the 26.12.1 Brotli decoder RCE fix (CVE-2026-111497). Keep `.nvmrc`, the `package.json` Node minimum and `eas.json` Node versions aligned; `localpreview` inherits its version from `preview`. After updating, run `nvm install` and `nvm use` before installing dependencies or starting Metro. CI, the EAS Cloud schedule workflows and the private APK builder read `.nvmrc`; existing Node processes and builder images need restarting or rebuilding with the patched runtime. The installed React Native app does not run Node.js.

TypeScript checks `src/**/*.ts`, `src/**/*.tsx` and the root environment declarations.
Generated analysis snapshots such as `graphify-out/` stay outside that scope.

Oxlint and Oxfmt ignore the generated `android/**` directory so production
bundles are not re-linted after a native build. Source files remain covered by
`pnpm lint`.
The pre-commit hook runs `pnpm fix` across the whole repository, then requires
passing end-to-end tests unless they are skipped explicitly; see [Running tests](tests.md). Run
`pnpm hooks:install` once per clone to enable it.
Launch backgrounds in `app.json` match the shared canvas: light `#F9F7F1`, dark
`#100D08`. The adaptive icon uses a gradient background image, a foreground and a
monochrome layer from `src/assets`; the splash, favicon and launcher icon show the
same five-cell mark. Splash/adaptive-icon changes require prebuild and a new native build;
a JavaScript reload updates in-app colors but not an installed splash screen.

The JavaScript entry is `index.js`, not `expo-router/entry`. It registers
`src/App.tsx`, which supplies Expo Router's route context, `Head.Provider` and the
root optimistic-action wrapper. Keep that path in local and production exports;
entry-point changes require restarting Metro and reloading the app. This wrapper
uses existing React/Expo APIs and does not add a native-module build requirement.
See [Repository and conventions](repository.md) for its Suspense placement.

When changing shared mobile/backend contracts, build `Senswave.sln`. If the mobile
development app uses the Docker API, rebuild and recreate that API service after
backend changes; restarting the existing image does not include source changes.
Verify the running service is healthy before checking the mobile flow.

Home maps use `@maplibre/maplibre-react-native` 11 and its Expo plugin in `app.json`.
Adding or updating this module requires prebuild and a new development client:
`pnpm exec expo prebuild --platform android --no-install`, then `pnpm android`.
Expo Go cannot render this native map. The picker uses the same OpenStreetMap
raster source as web, with visible contributor attribution and a Senswave User-Agent.
It relies on MapLibre's native HTTP cache and offers no offline download or prefetch
feature. Public tiles follow the [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/)
and have no availability guarantee; select a suitable hosted provider before scaling
traffic beyond normal interactive use. Expo web shows a fallback and retains GPS.

## Environment variables

| Variable | Description | Template default |
|----------|-------------|------------------|
| `EXPO_PUBLIC_ENVIRONMENT` | `Development` or production | `Development` |
| `EXPO_PUBLIC_SENSWAVE__API__URL` | Backend base URL | `http://10.0.2.2:7070` (Android emulator) |
| `EXPO_PUBLIC_API_GOOGLE_CLIENT_ID` | Google OAuth client ID | — |
| `EXPO_PUBLIC_MINIMAL_API_VERSION` | Minimum compatible API version | `1.0.0` |
| `EXPO_PUBLIC_CONTACT_EMAIL` | Support email shown in app | `contact@senswave.net` |
| `E2E_USER_EMAIL`, `E2E_USER_PASSWORD` | Test account for `pnpm test:e2e`; not built into the app | empty |
| `E2E_BROKER_*` | MQTT broker for `pnpm test:e2e:full`; not built into the app | `tests/mqtt` |

## Build, CI, versioning

**EAS profiles**

| Profile | Distribution | Android | Notes |
|---------|--------------|---------|-------|
| development | internal | APK | Dev client enabled |
| localpreview | internal | APK | Extends `preview` |
| preview | internal | — | Auto-increments version |
| production | store | — | Auto-increments version; manual only |

**GitHub workflows**

| Workflow | Trigger |
|----------|---------|
| `build.yaml` | PRs to `main`: lint, types, all `tests/unit/*.test.mjs`, production Android JS export and ARM64 debug compilation on GitHub-hosted runners. Pushes or manual runs on `main`: the same checks and Android build to seed Gradle cache. |
| `notify-discord.yaml` | Reusable notification job called after Mobile CI and Next Dev Proposal, including failures and cancellations. |
| `notify-discord-send.yaml` | The job behind `notify-discord.yaml`, which picks its runner. |

Configure `DISCORD_WEBHOOK_URL` as a repository Actions secret. The notification
workflow is called locally by `build.yaml` and works on `main` and pull request
branches. It uses a GitHub-hosted runner. When that sends nothing, for example because
the account has no Actions minutes left, the self-hosted runner sends the message. Pull
requests from forks have no secret, so they skip the message and never reach the
self-hosted runner this way. Both jobs have no checkout and only `actions: read` to
fetch run metadata. Messages include status, branch, workflow commit, actor,
duration, attempt and the original run link; mentions are disabled. The notification
job allows delivery failure. The signed next-dev APK build and deployment send
their own notification from `Next-Infra`.

New UI changes live on `next-dev`. Verification jobs read Node from `.nvmrc` and pnpm from
`packageManager`; installs use the frozen lockfile. The build job creates `.env`
from `.env.template`, verifies production JavaScript with
`pnpm exec expo export --platform android`, then generates the native project with
`pnpm exec expo prebuild --platform android --no-install`. Java 17 and
`gradle/actions/setup-gradle@v4` prepare Gradle; do not also enable `setup-java`'s
Gradle cache. The native check runs `./gradlew :app:assembleDebug
-PreactNativeArchitectures=arm64-v8a --build-cache --parallel --no-daemon --profile
--console=plain` in `android`. `cache-read-only: false` saves reusable Gradle state.
Pushes and manual runs on `main` run the same `build` job, populating cache on
the base branch so new PRs can restore it on their first run. Wait for that build
to finish before measuring a new PR. Cache written by a PR remains isolated from
sibling PRs; subsequent commits in that PR can reuse it. Gradle validates task
inputs before reusing outputs, so dependency or native configuration changes may
still require compilation. See [GitHub cache access rules](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching#restrictions-for-accessing-a-cache).
The `gradle-profile` artifact contains `android/build/reports/profile/` and is
uploaded even after a failed build when a report exists. This check covers
production JS bundling and ARM64 native compilation; release-only tasks and other
ABIs require validation before releases.
The generated project's debug key signs the PR verification APK. All public
`Mobile` jobs use GitHub-hosted runners; they never build on the VPS. PRs cannot
request a release. `CI=true` disables interactive tooling; superseded PR runs
are cancelled, while release requests finish.

The `build` job first removes preinstalled toolchains it does not use (.NET, Haskell,
CodeQL, Boost), because Expo SDK 58 native builds fill the default runner disk. A full
disk shows up as a failed C++ file; search the log for `No space left on device`.

Standard Linux runners are free and unlimited for public Mobile; they do not use
the private-repository minute quota. See [GitHub runner billing](https://docs.github.com/en/actions/reference/runners/github-hosted-runners).

For next-dev, a dedicated GitHub App has only **Actions: write** on private
`SenswaveLabs/Next-Infra`, plus GitHub's automatic metadata access. Configure
`MOBILE_INFRA_APP_ID` as a Mobile variable and `MOBILE_INFRA_APP_PRIVATE_KEY` as
a Mobile secret. Do not grant Contents, Pull requests, Workflows or Administration
write, and do not reuse `NEXT_INFRA_TOKEN`. The token dispatches the private
`propose-next-dev-mobile.yaml` workflow with the actual Mobile CI run ID.
Private infra independently verifies that the run belongs to Mobile/next-dev
and passed its quality job, then creates a version PR on a GitHub-hosted runner.
The PR records the real CI actor, source SHA and CI link. A human reviews and
merges it; only a push to infra/main starts the VPS build and deployment.
There is no cron, automatic merge, or mobile deployment dispatch endpoint.

The source identity is immutable: `MOBILE_VERSION=<source SHA>-<Mobile workflow
run number>`. Infra's trusted Dockerfile builds that exact commit using Node
from `.nvmrc`, pnpm from `packageManager`, the frozen lockfile, Java 17 and the
Android SDK. A fresh signing stage reads a dedicated next-dev key via BuildKit
secrets. The final Nginx image contains the APK, checksum and download page.
It uses the existing registry, Compose, Traefik and Ansible deployment pattern.

`app.config.js` preserves `app.json` for normal development and production.
Only `SENSWAVE_BUILD_PROFILE=next-dev` changes the installed name, scheme and
Android package to `Senswave next-dev` / `com.develite.senswave.nextdev`, and
requires `SENSWAVE_ANDROID_VERSION_CODE`. That value increases with new Mobile
CI runs without changing production or EAS-managed versions. The APK bundles
its JavaScript, connects to `https://next-dev-api.senswave.net`, and runs without
Metro. It supports ARM Android phones; the initial builder requires Linux x64.

Download after a successful infra deployment:
`https://next-dev-mobile.senswave.net/senswave-next-dev.apk`.
Allow installation from the browser when Android prompts, then open the APK.
Install a newer APK over the existing test app to preserve data. This is a manual
update; production can remain installed alongside it.

See `Next-Infra/docs/next-dev-mobile.md` for the GitHub App setup, private workflow
permissions, signing key, OAuth registration, VPS prerequisites and DNS/TLS.
Production store releases remain manual; this flow does not use EAS Build,
upload APKs to GitHub storage, or publish to Google Play.

**Versioning** — `{major}.{minor}.{patch}`:

| Change | Forces app update |
|--------|-------------------|
| major differs | Always |
| minor differs | Always |
| patch: `appPatch > apiPatch` | Yes |

Minimum API version controlled by `EXPO_PUBLIC_MINIMAL_API_VERSION`. Forced update also possible via Play Store.

**PR rules** — notify on test failure, never merge autonomously. Title prefix `fix:` / `feat:` / `chore:`.

**Issue and PR templates** — `.github/ISSUE_TEMPLATE` has forms for a bug, a feature and a task; `.github/pull_request_template.md` fills the PR description. Backend and frontend have the same set, so make shared changes in all three repositories. `gh issue create --body` and `gh pr create --body` skip the templates: read the matching file first and use its headings. Report vulnerabilities as described in the [security policy](../../.github/SECURITY.md), never in an issue.

NativeWind's Babel preset requires the direct `@babel/plugin-transform-react-jsx` development dependency so Gradle's direct Node invocation can resolve it without pnpm's CLI paths.

React Native Reusables uses NativeWind 4.2.7 and Tailwind CSS 3.4.19; the previous DOM Tailwind v4/PostCSS pipeline is removed. Add native libraries with `pnpm exec expo install <package> --pnpm` so Expo selects SDK-compatible versions, and commit the resulting lockfile. `react-native-svg` and MapLibre require a new development client build; restart Metro with `--clear` after adding native dependencies or changing NativeWind configuration so its resolver includes the new modules.
