# Setup guide

This guide takes you from an empty computer to a running app and passing tests. It covers
Windows first, because the build and tests were verified there, and notes what differs on
macOS and Linux.

1. [Install the tools](#1-install-the-tools)
2. [Configure your computer](#2-configure-your-computer)
3. [Configure the project](#3-configure-the-project)
4. [Build and start the app](#4-build-and-start-the-app)
5. [Run the unit tests](#5-run-the-unit-tests)
6. [Run the end-to-end tests](#6-run-the-end-to-end-tests)
7. [Turn on the commit hook](#7-turn-on-the-commit-hook)
8. [Fix common problems](#8-fix-common-problems)

Commands are for PowerShell and run from the repository root unless stated otherwise.

## 1. Install the tools

| Tool | Version | Where to get it |
|------|---------|-----------------|
| Git | any recent | <https://git-scm.com> |
| nvm (Node version manager) | any recent | Windows: [nvm-windows](https://github.com/coreybutler/nvm-windows), macOS/Linux: [nvm](https://github.com/nvm-sh/nvm) |
| Node.js | 26.12.1 | `nvm install 26.12.1` |
| pnpm | 12.8.1 | `npm install -g pnpm@12.8.1` |
| JDK | 17 | [Eclipse Temurin](https://adoptium.net/temurin/releases/?version=17) |
| Android Studio | any recent | <https://developer.android.com/studio> |
| Maestro | 2.13.0 | only for end-to-end tests, see [step 6](#6-run-the-end-to-end-tests) |

Install Node.js, then pnpm:

```powershell
nvm install 26.12.1
nvm use 26.12.1
npm install -g pnpm@12.8.1
```

In Android Studio, open **SDK Manager** and install the items below. Select **Show Package
Details** to see exact versions.

| Tab | Item |
|-----|------|
| SDK Platforms | Android 16 (API 36) |
| SDK Tools | Android SDK Build-Tools 36.0.0 |
| SDK Tools | NDK (Side by side) 27.1.12297006 |
| SDK Tools | CMake 4.1.2 (Windows) or 3.22.1 (macOS, Linux) |
| SDK Tools | Android Emulator and Android SDK Platform-Tools |

Then open **Device Manager** and create a phone with an API 36 image. You use it for daily
work.

## 2. Configure your computer

Set these environment variables:

| Variable | Value | Why |
|----------|-------|-----|
| `ANDROID_HOME` | Android SDK directory | The build and the tests find the SDK and emulator |
| `JAVA_HOME` | JDK 17 directory | Gradle needs Java |
| `CMAKE_VERSION` | `4.1.2` | **Windows only.** The default version fails on long paths |
| `Path` | add `platform-tools` from the SDK | Gives you the `adb` command |

On Windows, replace the JDK path and run this once. Then restart your terminal and editor.

```powershell
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
[Environment]::SetEnvironmentVariable("ANDROID_HOME", $sdk, "User")
[Environment]::SetEnvironmentVariable("JAVA_HOME", "C:\path\to\jdk-17", "User")
[Environment]::SetEnvironmentVariable("CMAKE_VERSION", "4.1.2", "User")
$path = [Environment]::GetEnvironmentVariable("Path", "User")
[Environment]::SetEnvironmentVariable("Path", "$path;$sdk\platform-tools", "User")
```

On macOS or Linux, add this to your shell profile:

```bash
export ANDROID_HOME="$HOME/Android/Sdk"   # macOS: $HOME/Library/Android/sdk
export JAVA_HOME=/path/to/jdk-17
export PATH="$PATH:$ANDROID_HOME/platform-tools"
```

Check the result in a new terminal:

```powershell
node -v         # v26.12.1
pnpm -v         # 12.8.1
java -version   # 17
adb version
```

## 3. Configure the project

Clone the repository. On Windows, choose a short path such as `C:\dev`, because native
builds create very long file names.

```powershell
git clone https://github.com/SenswaveLabs/Release-Mobile.git
cd Release-Mobile
pnpm install --frozen-lockfile
Copy-Item .env.template .env      # macOS/Linux: cp .env.template .env
```

Use pnpm only. `npm install` and `yarn` ignore the project's lockfile, security overrides
and patches.

### Backend

The app needs a running [Senswave backend](https://github.com/SenswaveLabs/Backend).
Without it you see only "Senswave is under maintenance". Start one with its
[Docker instructions](https://github.com/SenswaveLabs/Backend/blob/main/docker/README.md),
then open `http://localhost:<port>/api/version` in a browser. It should show a version
such as `{"version":"1.0.0"}`.

### The `.env` file

| Variable | What to set |
|----------|-------------|
| `EXPO_PUBLIC_ENVIRONMENT` | Keep `Development` |
| `EXPO_PUBLIC_SENSWAVE__API__URL` | Backend address as the phone sees it, see below |
| `EXPO_PUBLIC_API_GOOGLE_CLIENT_ID` | Any text. Google sign-in works only with a real OAuth client ID |
| `EXPO_PUBLIC_MINIMAL_API_VERSION` | Keep `1.0.0`. Its major and minor numbers must match the backend version |
| `EXPO_PUBLIC_CONTACT_EMAIL` | Keep the default |
| `E2E_*` | Account and MQTT broker for the [end-to-end tests](#6-run-the-end-to-end-tests) |

| Where the app runs | Backend address |
|--------------------|-----------------|
| Android emulator | `http://10.0.2.2:<port>`; `10.0.2.2` means your computer |
| Phone connected by USB | `http://localhost:<port>`, after `adb reverse tcp:<port> tcp:<port>` |

Never commit `.env`. Restart the app server with `--clear` after you change it.

## 4. Build and start the app

### First build

Create the native Android project:

```powershell
pnpm exec expo prebuild --platform android --no-install
```

On Windows, also point Gradle to the SDK and the newer CMake:

```powershell
$sdk = "$env:LOCALAPPDATA\Android\Sdk".Replace("\", "/")
Set-Content android\local.properties "sdk.dir=$sdk", "cmake.dir=$sdk/cmake/4.1.2" -Encoding ascii
```

Start the emulator from Device Manager or connect a phone with USB debugging enabled. Then
build, install and open the app:

```powershell
pnpm android
```

The first build can take several minutes. When it finishes, the app shows the start screen
with **Sign in** and **Create account**. Keep the terminal open: it runs Metro, the server
that sends your code to the app.

### Every day

The app stays installed, so you only need Metro:

```powershell
pnpm start --dev-client
```

Press `a` to open the app on Android. Saved code changes appear by themselves.

| What changed | What to run |
|--------------|-------------|
| TypeScript or styles | nothing, the app reloads |
| `.env`, Babel, Metro or Tailwind configuration | `pnpm start --dev-client --clear` |
| `pnpm-lock.yaml` after a pull | `pnpm install --frozen-lockfile`, then `pnpm android` |
| `app.json` or a native library | `pnpm exec expo prebuild --platform android --no-install`, then `pnpm android` |

## 5. Run the unit tests

They need no emulator, backend or `.env`.

```powershell
pnpm test
```

All tests should pass; the summary ends with `fail 0`. Before you open a pull request, also
run the other two checks that CI runs:

```powershell
pnpm typecheck
pnpm lint          # pnpm fix corrects most problems
```

To run one area or one file, see [Running tests](agent-guide/tests.md#unit-tests).

## 6. Run the end-to-end tests

These tests open the real app on an emulator and tap through it. They use the backend and
the test account from your `.env`, so start the [backend](#backend) first.

> **Warning:** the tests erase the app's data on the emulator they use. Create a separate
> emulator for them.

### Prepare once

Set the test account in `.env`. A local backend creates this account, which starts
empty:

```ini
E2E_USER_EMAIL=user1@gmail.com
E2E_USER_PASSWORD=User123456!
```

Use a test account, never your own: the test logs contain its password.

1. Download `maestro.zip` from the
   [Maestro 2.13.0 release](https://github.com/mobile-dev-inc/maestro/releases/tag/cli-2.13.0)
   and unpack it, for example to `C:\tools`.
2. Add its `bin` directory to `Path`, then restart your terminal and editor:

   ```powershell
   $path = [Environment]::GetEnvironmentVariable("Path", "User")
   [Environment]::SetEnvironmentVariable("Path", "$path;C:\tools\maestro\bin", "User")
   ```

3. In Device Manager, create a second phone with an API 36 image and name it `Senswave_E2E`.
4. Build the app once with `pnpm android`, as in [step 4](#4-build-and-start-the-app). This
   creates the APK file used below.

### Run

Start the test emulator:

```powershell
Start-Process "$env:ANDROID_HOME\emulator\emulator.exe" "-avd Senswave_E2E -port 5570 -read-only -no-snapshot"
```

Wait until its home screen appears, then install the app and run the tests:

```powershell
adb -s emulator-5570 install -r android\app\build\outputs\apk\debug\app-debug.apk
pnpm test:e2e --device emulator-5570
```

The run takes about two to five minutes and ends with `5/5 Flows Passed`. Screenshots and
logs of failed tests are in `.maestro\tests` in your user directory.

### Run the full set

The command above checks the start, sign-in and public screens. The full set also creates a
home, broker, device, dashboard and widget, uses them and deletes them:

```powershell
pnpm test:e2e:full --device emulator-5570
```

It needs Docker, because it starts a small MQTT broker next to your local backend. The broker
values are already in `.env.template`; copy the `E2E_BROKER_*` lines if your `.env` is older.
The test account must have no homes. The run takes about 15 minutes and ends with
`6/6 Flows Passed`. It removes its data afterwards, also when a test fails.

`pnpm android` builds only for the connected device's processor. If the APK does not
install on the test emulator, run `pnpm android` with an emulator connected instead of a
phone.

For macOS and Linux commands and more detail, see
[Running tests](agent-guide/tests.md#end-to-end-tests).

## 7. Turn on the commit hook

The hook runs each time you commit. It formats the code and requires passing end-to-end tests.
Git does not turn on hooks by itself, so do this once in every clone:

1. Turn on the hook:

   ```powershell
   pnpm hooks:install
   ```

2. Choose the emulator for the tests. Without this setting, the hook blocks every commit:

   ```powershell
   git config senswave.e2eDevice emulator-5570
   ```

   Use the test emulator from [step 6](#6-run-the-end-to-end-tests), never the one you work
   on: the tests erase the app's data.

3. Check both settings:

   ```powershell
   git config core.hooksPath          # .githooks
   git config senswave.e2eDevice      # emulator-5570
   ```

Before you commit, start the backend and the test emulator and install the APK, as in
[step 6](#run). Then commit as usual. The tests add two to five minutes.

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

If you commit from an editor, restart it after you change environment variables. Otherwise
the hook may not find `maestro` or `adb`.

## 8. Fix common problems

| What you see | What to do |
|--------------|------------|
| "Senswave is under maintenance" | Check that the backend runs, and that the address and minimum version in `.env` are correct. Restart with `pnpm start --dev-client --clear` |
| `ninja: ... still dirty after 100 tries` or `ninja: error: mkdir` | Set `CMAKE_VERSION` to `4.1.2`, restart the terminal and build again |
| `No implementation class specified for plugin 'expo-dev-launcher-gradle-plugin'` | Run the command below, then `pnpm android` |
| `SDK location not found` | Set `ANDROID_HOME` and restart the terminal |
| `adb` or `maestro` is not recognized | Add its directory to `Path` and restart the terminal |
| The app cannot connect to Metro | Check that `pnpm start --dev-client` is running. For a USB phone, run `adb reverse tcp:8081 tcp:8081` |
| `... is not installed on emulator-5570` | Install the APK on the test emulator again; `-read-only` discards it when the emulator closes |

Remove stale build files of the `expo-dev-launcher` plugin:

```powershell
Get-Item "node_modules\.pnpm\expo-dev-launcher@*\node_modules\expo-dev-launcher\expo-dev-launcher-gradle-plugin\build" | Remove-Item -Recurse -Force
```
