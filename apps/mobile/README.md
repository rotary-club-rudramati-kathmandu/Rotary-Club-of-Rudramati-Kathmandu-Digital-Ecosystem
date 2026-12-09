# Rotary member app

This Expo SDK 58 app will serve club members on Android and iOS. Expo Router screens live in `src/app/`.

Follow the [root setup](../../README.md#start-here), then run `pnpm dev:mobile` from the repo root. Press `w` for a browser preview, `a` for a configured Android emulator, or `i` for an iOS simulator on macOS. For device testing, follow Expo’s [development build guide](https://docs.expo.dev/develop/development-builds/introduction/).

From the repo root:

```sh
pnpm --filter mobile exec expo install --check
pnpm --filter mobile exec expo export --platform all
```

The export checks JavaScript bundling. A native development build is needed to verify native behavior. Use `pnpm --filter mobile exec expo install <package>` when adding an Expo dependency so its version matches the SDK.
