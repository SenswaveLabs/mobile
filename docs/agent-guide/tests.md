# Running tests

| Type | Location | Runs on | Command |
|------|----------|---------|---------|
| Unit | `tests/unit` | Node.js test runner, no device | `pnpm test` |
| End-to-end, short | `tests/e2e/flows` | Android emulator with Maestro | `pnpm test:e2e --device <adb serial>` |
| End-to-end, full | the short set and `tests/e2e/journey` | the same, plus an MQTT broker | `pnpm test:e2e:full --device <adb serial>` |

New to the project? Follow the [setup guide](../setup.md) first. CI runs only the unit tests. [Validation](validation.md) lists what each unit suite covers.

## Versions

| Tool | Version | Needed for | Source of truth |
|------|---------|------------|-----------------|
| Node.js | 26.15.1 | all tests | `.nvmrc` |
| pnpm | 12.10.1 | all tests | `packageManager` in `package.json` |
| Java | 17 | Android build, Maestro | this guide and CI |
| Maestro CLI | 2.13.0 | end-to-end | this guide |
| Android emulator | API 36, x86_64 | end-to-end | this guide |
| CMake (Android SDK) | 4.1.2 | Android build on Windows | this guide |

These are the versions the tests were last run with. Update this table when they change.

## Unit tests

```bash
nvm use 26.15.1
pnpm install --frozen-lockfile
pnpm test
```

They need no `.env`, backend or emulator.

| Command | Scope |
|---------|-------|
| `pnpm test` | every `tests/unit/*.test.mjs` suite |
| `pnpm test:poc` | auth, consents, email confirmation, legal pages, profile and theme; required before a commit |
| `pnpm test:homes` | homes, rooms, sharing and location |
| `pnpm test:dashboard` | home dashboard, device tiles and What's New |
| `pnpm test:device-details` | devices, dashboards, widgets and operations |
| `pnpm test:data-sources` | data sources and brokers |
| `pnpm test:automations` | automations |
| `pnpm test:icons` | icon catalogs and selectors |
| `pnpm test:build` | app identity and version code |
| `pnpm exec node --test tests/unit/theme.test.mjs` | one file |

Run the commands from the repository root: the suites read source files relative to it.
Add a new suite as `tests/unit/<name>.test.mjs`. Suites that render components use
`tests/unit/nativeComponentHarness.mjs`; shared data goes in `tests/unit/fixtures`.

## End-to-end tests

The [Maestro](https://docs.maestro.dev) flows drive the installed debug app against the backend and account from `.env`:

| Flow in `tests/e2e/flows` | Checks |
|---------------------------|--------|
| `start.yaml` | the app starts and shows the start screen |
| `login-validation.yaml` | sign-in field errors appear and clear |
| `login.yaml` | the account from `.env` signs in and reaches its home, or the first-home screen |
| `legal-documents.yaml` | both legal documents load; the visible part shows no Markdown source characters |
| `confirm-email-link.yaml` | the confirmation link opens its screen; an invalid code shows recovery |

> **Warning:** the flows erase the app's data on the selected device. Use a separate
> emulator, not the one you develop on.

### The full journey

`tests/e2e/journey/journey.yaml` builds a working home through the app. Its steps run in
order in one session, because each needs the data of the steps before it:

| Step | Checks |
|------|--------|
| `01-home-and-room` | creates a home and a room |
| `02-broker` | creates a data source, starts its client and waits for Connected |
| `03-subscription` | adds a topic subscription |
| `04-assign-broker` | links the data source to the home |
| `05-device` | creates a device in the room |
| `06-operations` | creates Boolean, Integer and Number operations, each with a new topic from the topic sheet; gives one of them another name, topic and a JSON path |
| `07-dashboard` | creates two dashboards, one with a long name |
| `08-widget` | shows and hides the unavailable widget types, creates a switch widget and places it on the dashboard, adds a unit to a display widget and renames the placed widget |
| `09-widget-command` | turns the widget on, then switches between the dashboards |
| `10-tile` | sets a switch tile, which shows the new value on the home screen |
| `11-presence` | sets presence; the device shows as inactive because nothing reports it; shares the home with a second account through the API, then sets and removes its access to the device |
| `12-automations` | creates Options, Text, Hex color and limited Integer operations, then an automation through the Overview, Triggers, Conditions and Results steps with a condition and a result of each value type; checks the validation messages and the saved values, adds a second trigger and removes the first, adds a result to the saved automation, deletes an operation that it uses, checks that it needs a review, and deletes it |
| `13-delete` | deletes the connected data source while the home uses it, checks that an operation has no topic, then deletes the home with its contents |

**Test data.** The backend limits each account, for example to two data sources and four
homes. Everything the journey creates is named `E2E ...`. `tests/e2e/testData.mjs` deletes
that data through the API before and after the run, also when a step fails. It deletes the
automations of an `E2E ...` home before the home, because the backend keeps them after the home
is gone. It never deletes anything else. The journey stops before it starts when the account has another home or no
free data source.

**Broker.** `tests/mqtt/docker-compose.yaml` defines a local broker, and `.env.template`
contains its values. The runner starts it when `E2E_BROKER_HOST` is `senswave-e2e-broker`,
and stops it if it was not running before. It joins the backend's Docker network
`senswave-network` and opens no port on your computer. To use another broker, change the
`E2E_BROKER_*` values. The backend accepts each broker address only once across all
accounts, so the broker of the default seed user does not work here.

### Environment variables

| Variable | Value | Needed for |
|----------|-------|------------|
| `ANDROID_HOME` | Android SDK directory | runner; optional when `adb` is on `PATH` |
| `JAVA_HOME` | JDK 17 directory | Maestro and the Android build |
| `PATH` | must include the Maestro `bin` directory | runner |
| `CMAKE_VERSION` | `4.1.2` | Android build on Windows only |

The app and the runner read the rest from `.env`, the same file you use for development:

| Variable in `.env` | Value |
|--------------------|-------|
| `EXPO_PUBLIC_ENVIRONMENT` | `Development`; the runner refuses anything else |
| `EXPO_PUBLIC_SENSWAVE__API__URL` | address of a running test backend |
| `E2E_USER_EMAIL` | account with a confirmed email and accepted consents |
| `E2E_USER_PASSWORD` | password of that account |
| `E2E_FRIEND_EMAIL`, `E2E_FRIEND_PASSWORD` | another account with a confirmed email, which gets access to the test home; full journey only |
| `E2E_BROKER_HOST`, `E2E_BROKER_PORT` | broker address as the backend sees it; full journey only |
| `E2E_BROKER_TLS` | `true` or `false`; full journey only |
| `E2E_BROKER_USERNAME`, `E2E_BROKER_PASSWORD` | broker credentials; full journey only |

Other `EXPO_PUBLIC_*` values, such as the Google client ID, reach the app as usual.
Variables set in the terminal override `.env`. A local
[Senswave backend](https://github.com/SenswaveLabs/Backend) creates the account
`user1@gmail.com` with the password `User123456!`. It has no home or data source, so it suits
both sets.

Use a test account only: Maestro writes the typed password to its logs in
`~/.maestro/tests`. Never give the `E2E_*` variables the `EXPO_PUBLIC_` prefix, because that
builds them into the app. The Google client secret belongs to the backend, not here.

### First-time setup

1. Download `maestro.zip` for
   [Maestro 2.13.0](https://github.com/mobile-dev-inc/maestro/releases/tag/cli-2.13.0),
   unpack it and add its `bin` directory to `PATH`.
2. In Android Studio, create a second emulator with an API 36 x86_64 image. The examples
   below call it `Senswave_E2E`.
3. Build the debug APK. Repeat this after native dependency or configuration changes;
   JavaScript changes need no new APK. Create `.env` from `.env.template` first if it does
   not exist.

   ```powershell
   $env:CMAKE_VERSION = "4.1.2"   # Windows only
   pnpm exec expo prebuild --platform android --no-install
   cd android
   .\gradlew.bat app:assembleDebug -PreactNativeArchitectures=x86_64
   cd ..
   ```

### Run on Windows (PowerShell)

Replace the JDK and Maestro paths with your own.

```powershell
nvm use 26.15.1
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:JAVA_HOME = "C:\path\to\jdk-17"
$env:PATH += ";C:\path\to\maestro\bin;$env:ANDROID_HOME\platform-tools"

Start-Process "$env:ANDROID_HOME\emulator\emulator.exe" "-avd Senswave_E2E -port 5570 -read-only -no-snapshot"
# Wait until the emulator shows the home screen.
adb -s emulator-5570 install -r android\app\build\outputs\apk\debug\app-debug.apk
pnpm test:e2e --device emulator-5570
```

### Run on Linux or macOS

```bash
nvm use
export ANDROID_HOME="$HOME/Android/Sdk"   # macOS: $HOME/Library/Android/sdk
export JAVA_HOME=/path/to/jdk-17
export PATH="$PATH:/path/to/maestro/bin:$ANDROID_HOME/platform-tools"

"$ANDROID_HOME/emulator/emulator" -avd Senswave_E2E -port 5570 -read-only -no-snapshot &
adb -s emulator-5570 wait-for-device
adb -s emulator-5570 install -r android/app/build/outputs/apk/debug/app-debug.apk
pnpm test:e2e --device emulator-5570
```

The runner was verified on Windows only.

`-read-only` discards every change when the emulator closes, so install the APK after each
start. To run selected flows, add their paths:

```bash
pnpm test:e2e --device emulator-5570 tests/e2e/flows/start.yaml
```

### Before each commit

The pre-commit hook runs `pnpm fix` and requires passing end-to-end tests. Enable it once
per clone and choose the test emulator:

```bash
pnpm hooks:install
git config senswave.e2eDevice emulator-5570
```

Before committing, start that emulator and install the debug APK as shown above. The
terminal or editor that runs `git commit` needs the same environment variables. The
tests take two to five minutes and use the working tree, including unstaged changes.

| When you commit | What happens |
|-----------------|--------------|
| All tests pass | The commit is created |
| A test fails, or the emulator or app is missing | The commit is blocked |
| No test emulator is configured | The commit is blocked |
| You skip the tests yourself | The code is formatted and the commit is created |

This applies to every commit, including documentation changes. You can skip the tests in
these ways:

| Scope | Command |
|-------|---------|
| One commit, flag | `git -c senswave.skipE2e=true commit` |
| One commit, variable (PowerShell) | `$env:SKIP_E2E = "1"; git commit; Remove-Item Env:SKIP_E2E` |
| One commit, variable (macOS, Linux) | `SKIP_E2E=1 git commit` |
| Every commit in this clone | `git config senswave.skipE2e true` |
| Require the tests again | `git config --unset senswave.skipE2e` |

`git commit --no-verify` skips the whole hook, including formatting.

### How it works

`tests/e2e/run.mjs` checks `.env` and the backend, starts its own Metro server on port 8082,
connects it to the device with `adb reverse`, runs the flows and stops Metro. A Metro server
on 8081 can keep running. The app calls the backend directly, so the device needs access to
the address in `.env`.

The short set only reads data and signs in; the full journey creates and deletes data. Do
not point either at production.

### Adding a flow

Create `tests/e2e/flows/<name>.yaml` and start it with `common/launch.yaml`, which opens
the app with no saved data. Put a flow that creates data in the journey, name the data
`E2E ...`, and extend `testData.mjs` if deleting the home and the data source does not
remove it. Select elements by visible text or accessibility label. Do
not use `hideKeyboard`: it presses Back and leaves the screen when the emulator uses the
computer keyboard. Tap plain text inside the form instead; the screen header does not close the keyboard. Break the checked behavior once to confirm that the
flow can fail.

### Troubleshooting

Screenshots, screen hierarchy and logs of a failed flow are in `~/.maestro/tests`.

| Symptom | Fix |
|---------|-----|
| `Pass --device <adb serial>` | Add `--device`; `adb devices` lists the serials |
| `... is not installed on ...` | Install the debug APK on that device |
| `maestro` is not recognized | Add the Maestro `bin` directory to `PATH` |
| `Set ... in .env` | Add the named variables to `.env`; see the table above |
| `The backend does not respond at ...` | Start the backend or correct `EXPO_PUBLIC_SENSWAVE__API__URL` |
| `The journey needs an account without homes` | Use a separate test account; nothing was deleted |
| `The test broker did not start` | Start Docker and the backend, which creates `senswave-network` |
| "Couldn't create this data source" | Another account uses the same broker address; use the local broker |
| `login` fails on "Review and accept" | Sign in once by hand with the test account and accept the consents |
| "Try out your stylus" covers the app | Run `adb -s <serial> shell settings put secure stylus_handwriting_enabled 0` on the test emulator |
| `adb does not respond` after an interrupted run | Run `adb -s <serial> shell am force-stop com.develite.senswave`, then `adb -s <serial> reverse --remove tcp:8082` |
| `Metro stopped before it was ready` | Stop the process that uses port 8082, then check the Metro error printed above |
| `There was a problem loading the project` on the device | Check the Metro error in the terminal |
| `ninja: ... still dirty after 100 tries` during the Android build | Set `CMAKE_VERSION=4.1.2` |
| `No implementation class specified for plugin 'expo-dev-launcher-gradle-plugin'` | Delete `build` in `node_modules/.pnpm/*/node_modules/expo-dev-launcher/expo-dev-launcher-gradle-plugin`, then build again |
