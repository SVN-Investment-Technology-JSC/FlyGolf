This is the FlyGolf golfer app, written in Flutter (decision `docs/decisions/0006-mobile-flutter.md`). It targets iOS and Android only; there is no Flutter web build.

## Flutter changes between releases: check the pinned version

The Flutter version is pinned in `.fvmrc` at the repo root. Run every command through FVM (`fvm flutter …`, `fvm dart …`). Before using a Flutter or package API you are not sure about, check the version in `pubspec.lock` and read the docs for that version (api.flutter.dev, pub.dev). Do not answer from memory.

Material widgets come from the `material_ui` package: `import 'package:material_ui/material_ui.dart';`.

## Commands

Run in `apps/mobile` unless noted.

```bash
fvm flutter pub add <package>      # add a dependency (never edit versions by hand without pub get)
fvm flutter run --dart-define=API_URL=http://127.0.0.1:8080/api/v1
fvm dart format lib test integration_test
fvm flutter analyze
fvm flutter test
pnpm mobile:gen                    # from the repo root: tokens, slang strings, API models
```

Run format, analyze and test before declaring any task done. CI (job `mobile`) also regenerates tokens, strings and API models and fails if they differ from the repo, then builds a debug APK.

Integration test against a running API (`pnpm dev` and `pnpm dev:seed` at the root):

```bash
fvm flutter test integration_test --dart-define=API_URL=http://127.0.0.1:8080/api/v1   # iOS Simulator
fvm flutter test integration_test --dart-define=API_URL=http://10.0.2.2:8080/api/v1    # Android emulator
```

## Layout

| Folder | Content |
|---|---|
| `lib/app/` | `app.dart` (MaterialApp.router), `router.dart` (go_router, session guards), `providers.dart`, `screens/` |
| `lib/auth/` | Session (`sessionProvider`, Riverpod), status (signed out, onboarding, signed in), sign-up draft |
| `lib/api/` | Dio client (Bearer, one shared refresh on 401), `ApiError`, token store, `generated/` |
| `lib/components/` | Shared UI (`ui/`: button, input, card, chip, segmented, status tag, avatar), loading/error states |
| `lib/i18n/` | `vi.json`, `en.json`, generated `strings*.g.dart`, `language.dart` |
| `lib/push/` | Firebase start-up from build-time settings (`--dart-define-from-file=firebase.json`, see `firebase.example.json`), FCM token provider. Push is off without the settings |
| `lib/theme/` | `theme.dart`, generated `tokens.g.dart` |
| `lib/profile/`, `lib/util/`, `lib/storage/` | Avatar picker and crop, phone/handicap/legal helpers, secure key-value store |

## Generated files: never edit by hand

| File | Source | Command |
|---|---|---|
| `lib/theme/tokens.g.dart` | `packages/tokens` | `pnpm tokens:dart` (root) |
| `lib/i18n/strings*.g.dart` | `lib/i18n/vi.json`, `en.json` | `fvm dart run slang` |
| `lib/api/generated/` | `docs/api/openapi.yaml` | `fvm dart run swagger_parser` |
| App icon, splash in `ios/`, `android/` | `assets/images/` | `fvm dart run flutter_launcher_icons`, `fvm dart run flutter_native_splash:create` |

`ios/` and `android/` are committed and may be edited (for example `AndroidManifest.xml`, `Info.plist`).

## Rules

- Colors, type sizes, radii and spacing come from `tokens.g.dart` through the theme. No hard-coded color values in screens.
- Icons: `ionicons` only, no emoji as icons.
- Navigation: add routes in `lib/app/router.dart`; redirects follow the session status. The `ui-kit` screen is registered only in debug builds.
- State: Riverpod (`Notifier`, `Provider`). Inject dependencies through providers so tests can override them.
- Important actions (send code, verify, save) must block repeated taps; every screen that loads data has loading, empty and error states.
- Code comments are written in English. Vietnamese belongs only in the locale files.

## Language (i18n)

See `docs/decisions/0005-i18n-vi-en.md`.

- UI text lives in `lib/i18n/vi.json` and `en.json`, keys nested by screen. Add every key to both files, then run `fvm dart run slang`.
- Translate inside `build` with `final t = context.t;`. Do not store translated strings in state or top-level constants; store the error or a code and translate when showing it.
- API errors: `messageFor(error, context: …)` and `fieldMessage(field)` in `lib/api/api_error.dart` translate by `code`.
- Default language is `vi`, not the device language. The choice is saved by `lib/i18n/language.dart`.
- `test/i18n/i18n_test.dart` checks both files have the same keys and variables, and fails on Vietnamese text in `lib/` outside the locale files (comments, generated files and `ui_kit.dart` are skipped).
