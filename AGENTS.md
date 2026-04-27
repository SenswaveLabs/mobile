# Overview

- Senswave is Smart Home platform for DIY devices 
- User defines DataSources that send the data to system sytem is responsible for parsing and storing this data
- System allows to create configuratble UI with widget and dashboards
- Operations define Device functions 
- User aggregates Devices in Homes and rooms
- Homes can be shared with different level of permissions - RBAC
- Users can create Automations in home as automatic operation to invoke when something happens

## Code

- using React Native with Expo
- using Minmal Api
- modular monolit repository 
- context are in `src/context`
- components are in `src/components`
- common components are in `src/components/common`
- main pages are in `src/app`

## Development

- always verify build at level of the `Senswave.sln`
- run `npm i` to install required packages
- `npx expo run:android` - run to build soruce code
- `npm start` <- after first build

### Development Environment Setup

- create `.env` from `.env.template` if not exists and fill values

### Development Module Conventions

#### Project Structure
- Routes in `src/app/` (Expo Router file-based), grouped in `src/app/(app)/` by feature domain
- Feature components in `src/components/<domain>/`, shared UI in `src/components/common/`
- State in `src/contexts/custom/` (feature providers) and `src/contexts/domain/` (entity providers)
- Types in `src/types/`, utilities in `src/utils/`, styles in `src/styles/`

#### Naming
- Components: PascalCase (`DeviceForm.tsx`, `Button.tsx`)
- Context providers: PascalCase + "Provider" suffix (`SessionProvider.tsx`)
- Custom hooks: camelCase (`useSession`, `useDeviceList`)
- Routes, utils, styles: camelCase (`add.tsx`, `httpClient.tsx`, `defaultStyles.tsx`)
- Type files: PascalCase (`DeviceTypes.tsx`, `HomeTypes.tsx`)

#### Components
- All functional components typed with `FC` or `FC<Props>`
- Props always typed with interfaces
- Styling via `StyleSheet.create()` + theme colors from `useTheme`
- Callbacks named `onPress`, `onSubmit`, `setValue`

#### State Management
- Context API + custom hooks only — no Redux or external state libs
- Local UI/form state via `useState`
- Refresh pattern: increment a state counter to trigger re-fetches
- API results use structured types: `Result<T>` with `isSuccess`, `data`, `errorMessage`

#### Imports
- Path alias `@/*` maps to `./src/*`
- Babel alias `@components` maps to `./src/components`

#### TypeScript
- Strict mode on; all code fully typed
- DTO pattern for API shapes (e.g., `HomeSharingDto`, `WidgetListDto`)
- Union types for variants (e.g., `OperationType`, `WidgetType`)

#### API Layer
- Use `useHttpClient()` — methods: `get`, `post`, `patch`, `put`, `delete`
- All return `HttpResponse` with `isSuccess`, `statusCode`, `response`
- Auto token refresh on 401; 15s request timeout
- No direct `fetch` calls outside of `httpClient`

#### Code Quality
- ESLint + Prettier; run before committing or after implementing changes

## Integration

### Pull Requests

- if tests fail notify
- don't merge on your own
- merge request tile examples
    - `fix: <info>` - for fixing a bug
    - `feat: <info>` - for new features
    - `chore: <info>` - for maintenance tasks

### Github Workflows

- `build.yaml` - build solution with every pull request
- `build-expo-preview.yaml` - build preview version of applicaiton
- `build-expo-production.yaml` - builds production version of application

### Production Updates

- production updates are created only manually with strict versioning