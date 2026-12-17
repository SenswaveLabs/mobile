<div align="center">

  <img src="src/assets/icon.png" alt="Senswave logo" width="96" height="96" />

  <h1>Senswave Mobile</h1>
  <p>Control and automate your DIY smart home from your phone</p>

  <div>
    <a href="https://github.com/SenswaveLabs/Release-Mobile/actions/workflows/build.yaml">
      <img src="https://github.com/SenswaveLabs/Release-Mobile/actions/workflows/build.yaml/badge.svg?branch=main" alt="Android build status" />
    </a>
    <a href="https://github.com/SenswaveLabs/Mobile">
      <img src="https://img.shields.io/github/stars/SenswaveLabs/Mobile?style=flat" alt="stars" />
    </a>
    <a href="https://github.com/SenswaveLabs/Mobile/forks">
      <img src="https://img.shields.io/github/forks/SenswaveLabs/Mobile?style=flat" alt="forks" />
    </a>
    <a href="https://github.com/SenswaveLabs/Mobile/issues">
      <img src="https://img.shields.io/github/issues/SenswaveLabs/Mobile" alt="open issues" />
    </a>
    <a href="https://play.google.com/store/apps/details?id=com.develite.senswave">
      <img src="https://img.shields.io/badge/Google%20Play-download-414141?logo=googleplay&logoColor=white" alt="Get it on Google Play" />
    </a>
  </div>
</div>

<br/>

### Built With

![React Native](https://img.shields.io/badge/React%20Native%200.88-20232A?logo=react&logoColor=61DAFB&style=flat)
![Expo](https://img.shields.io/badge/Expo%20SDK%2058-000020?logo=expo&logoColor=white&style=flat)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white&style=flat)
![NativeWind](https://img.shields.io/badge/NativeWind-06B6D4?logo=tailwindcss&logoColor=white&style=flat)
![SignalR](https://img.shields.io/badge/SignalR-512BD4?logo=dotnet&logoColor=white&style=flat)

## About the project

Senswave is an Android app for people who build their own smart home devices. It
connects to your MQTT devices through the
[Senswave backend](https://github.com/SenswaveLabs/Backend) and gives you one place to
watch and control them.

- **Your devices, your rules.** Describe any MQTT device with topics and typed operations.
- **Dashboards.** Build controls from buttons, switches, sliders, color pickers and live values.
- **Live updates.** See sensor values and device state change as they happen.
- **Automations.** Run actions when the conditions you set are met.
- **Shared homes.** Invite others and choose what they can view or manage.

## Documentation

| I want to… | Go to |
|------------|-------|
| Install the tools, start the app and run the tests | [Setup guide](docs/setup.md) |
| Learn what the product does and for whom | [Product context](PRODUCT.md) |
| Find my way around the code | [Repository and conventions](docs/agent-guide/repository.md) |
| Run or write tests | [Running tests](docs/agent-guide/tests.md) |
| Understand builds, CI, versioning and releases | [Tooling, builds and releases](docs/agent-guide/tooling.md) |
| See how the app talks to the backend | [Domain and API contracts](docs/agent-guide/api-and-data.md) |
| Design or change a screen | [Mobile UI design policy](docs/agent-guide/interface.md) |

## Contributing

Start with the [setup guide](docs/setup.md), then read [AGENTS.md](AGENTS.md) for the
project rules. Pull request titles start with `feat:`, `fix:` or `chore:`.
