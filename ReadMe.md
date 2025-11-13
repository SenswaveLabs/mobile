# Senswave App

Application for smarter home.

## Development

### Startup
Prequisites
- install Android Studio
- java 17

How to start
- `npm i`
- `npx expo run:android` - run only once to build soruce code
- `npm start` <- after first build

## Releases

### Versioning

Version consist of 3 main elements {major}.{minor}.{patch}:
- difference in major alawys forces update of application
- difference in minor alawys forces update of application
- difference in patch might force update appPatch > apiPatch

Environment variable to set: `EXPO_PUBLIC_MINIMAL_API_VERSION`.

Application update also can be forced from Play store.