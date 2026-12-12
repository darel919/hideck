# HIDeck

**A browser configurator for keyboards and mice.** No installs, no vendor software: pick your device, connect over USB, and settings are written straight into the hardware via [WebHID](https://developer.mozilla.org/en-US/docs/Web/API/WebHID_API) — they persist across reboots and computers.

**Live:** https://darel919.github.io/hideck/ (updated by GitHub Actions on every push to `main`)

## Supported devices

| Device | Kind | USB ID | Lighting | Key remap | Per-key LED |
|---|---|---|---|---|---|
| Ajazz **AK820 Monochrome** (wired white-light) | Keyboard | `258A:013B` | ✅ | ✅ normal layer | 🔬 in RE |

More profiles (keyboards and mice) will be added as their protocols are reverse-engineered and verified on hardware. The device inspector tab works for any WebHID device you grant, which makes it useful for scoping new profiles.

## Requirements

- **Chrome or Edge** (any Chromium browser) — Safari and Firefox have no WebHID.
- The device plugged in over USB (data cable for wired keyboards), on an HTTPS page.

## Development

```sh
bun install
bun run dev        # http://localhost:3000
bun run generate   # static output in .output/public
```

Nuxt (SSR off, static prerender) deployed to GitHub Pages via `.github/workflows/pages.yml`.

### Adding a profile

1. Add a `DeviceProfile` entry in `app/lib/profiles.ts` (`app/lib/profiles.ts`): name, kind (keyboard/mouse/combo), VID/PID, feature flags.
2. Implement its protocol module under `app/lib/` and gate transport methods by `ProtocolFamily`.
3. Verify on real hardware; document byte layouts in `docs/profiles/`.

## Protocol notes

Per-device findings live in [`docs/profiles/`](docs/profiles/). The AK820 Monochrome writeup covers its Sino Wealth feature reports (lighting and normal-layer keymap solved and hardware-verified; Fn layer, per-key LED and report-12 roles documented as open questions).

## Credits

Protocol knowledge builds on the community:

- [gha-projects/ak820-mac](https://github.com/gha-projects/ak820-mac) — AK820 Pro (Sonix) protocol research; this repo's keyboard drawing derives from its `editor/distribucion.json` (MIT).
- [gusleig/ajazz-ak820-pro-mac](https://github.com/gusleig/ajazz-ak820-pro-mac) — AK820 Pro macOS tool.
- [OBSTar-debug/T-Dagger-Lighting-Control-Panel](https://github.com/OBSTar-debug/T-Dagger-Lighting-Control-Panel) — T-Dagger Bora Lite (same Sino Wealth `258A:013B` chip) configurator; its report-`0x0A` lighting format and guard bytes are the starting point for the AK820 profile.
- Ajazz's official AK820 wired driver — analysed statically for effect/layout data.

Unofficial project, not affiliated with Ajazz, Epomaker, or Sino Wealth. Use at your own risk.

## License

MIT — see [LICENSE](LICENSE).
