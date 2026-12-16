# Running tests

| Type | Location | Runs on | Command |
|------|----------|---------|---------|
| Unit | `tests/unit` | Node.js test runner, no device | `pnpm test` |
| End-to-end | `tests/e2e` | Android emulator with Maestro | `pnpm test:e2e --device <adb serial>` |

New to the project? Follow the [setup guide](../setup.md) first. CI runs only the unit tests. [Validation](validation.md) lists what each unit suite covers.

## Versions

| Tool | Version | Needed for | Source of truth |
|------|---------|------------|-----------------|
| Node.js | 26.12.1 | all tests | `.nvmrc` |
| pnpm | 12.8.1 | all tests | `packageManager` in `package.json` |
| Java | 17 | Android build, Maestro | this guide and CI |
| Maestro CLI | 2.13.0 | end-to-end | this guide |
| Android emulator | API 36, x86_64 | end-to-end | this guide |
| CMake (Android SDK) | 4.1.2 | Android build on Windows | this guide |

These are the versions the tests were last run with. Update this table when they change.

## Unit tests

```bash
nvm use 26.12.1
pnpm install --frozen-lockfile
pnpm test
```

They need no `.env`, backend or emulator.

| Command | Scope |
|---------|-------|
| `pnpm test` | every `tests/unit/*.test.mjs` suite |
| `pnpm test:poc` | auth, consents, email confirmation, legal pages, profile and theme; required before a commit |
| `pnpm test:homes` | homes, rooms, sharing and location |
| `pnpm test:dashboard` | home dashboard and device tiles |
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

The [Maestro](https://docs.maestro.dev) flows drive the installed debug app:

| Flow in `tests/e2e/flows` | Checks |
|---------------------------|--------|
| `start.yaml` | the app starts and shows the start screen |
| `login-validation.yaml` | sign-in field errors appear and clear |
| `legal-documents.yaml` | both legal documents open; the terms render Markdown without source characters |
| `confirm-email-link.yaml` | the confirmation link keeps its exact user ID and code; a wrong code shows recovery |

> **Warning:** the flows erase the app's data on the selected device. Use a separate
> emulator, not the one you develop on.

### Environment variables

| Variable | Value | Needed for |
|----------|-------|------------|
| `ANDROID_HOME` | Android SDK directory | runner; optional when `adb` is on `PATH` |
| `JAVA_HOME` | JDK 17 directory | Maestro and the Android build |
| `PATH` | must include the Maestro `bin` directory | runner |
| `CMAKE_VERSION` | `4.1.2` | Android build on Windows only |

Do not edit `.env` for these tests. The runner sets `EXPO_PUBLIC_ENVIRONMENT`,
`EXPO_PUBLIC_MINIMAL_API_VERSION`, `EXPO_PUBLIC_SENSWAVE__API__URL` and the
`MAESTRO_*` variables itself.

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
nvm use 26.12.1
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

`tests/e2e/run.mjs` starts a stub API (`tests/e2e/stubApi.mjs`) on port 7079 and its own
Metro server on port 8082, connects both to the device with `adb reverse`, runs the flows
and stops everything. A Metro server on 8081 can keep running.

No backend, account or device network is needed. A pass therefore does not prove that the
real API contract still matches.

### Adding a flow

Create `tests/e2e/flows/<name>.yaml` and start it with `common/launch.yaml`, which opens
the app with no saved data. Select elements by visible text or accessibility label. Do
not use `hideKeyboard`: it presses Back and leaves the screen when the emulator uses the
computer keyboard. Tap plain text instead. Add any new API response to `stubApi.mjs`. Break the checked behavior once to confirm that the
flow can fail.

### Troubleshooting

Screenshots, screen hierarchy and logs of a failed flow are in `~/.maestro/tests`.

| Symptom | Fix |
|---------|-----|
| `Pass --device <adb serial>` | Add `--device`; `adb devices` lists the serials |
| `... is not installed on ...` | Install the debug APK on that device |
| `maestro` is not recognized | Add the Maestro `bin` directory to `PATH` |
| `EADDRINUSE` | Stop the process that uses port 7079 |
| `Metro stopped before it was ready` | Stop the process that uses port 8082, then check the Metro error printed above |
| `There was a problem loading the project` on the device | Check the Metro error in the terminal |
| `ninja: ... still dirty after 100 tries` during the Android build | Set `CMAKE_VERSION=4.1.2` |
| `No implementation class specified for plugin 'expo-dev-launcher-gradle-plugin'` | Delete `build` in `node_modules/.pnpm/expo-dev-launcher@*/node_modules/expo-dev-launcher/expo-dev-launcher-gradle-plugin`, then build again |
