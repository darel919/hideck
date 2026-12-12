# AJAZZ AK820 Monochrome — Web Configurator

Configure the **Ajazz AK820 Monochrome** (the wired, white-backlight AK820 — no screen) from your browser. No installs, no Windows software: the app talks to the keyboard over [WebHID](https://developer.mozilla.org/en-US/docs/Web/API/WebHID_API) and writes lighting settings straight into the keyboard's memory, where they persist across reboots and computers.

**Live:** https://darel919.github.io/ajazz-ak820-web/ (published by GitHub Actions on every push to `main`)

## Requirements

- **Chrome or Edge** (any Chromium browser) — Safari and Firefox have no WebHID.
- The keyboard plugged in over USB-C with a **data** cable, set to wired mode.
- USBdevice: Sino Wealth `258A:013B`, product “USB Keyboard”.

## What works today

- **Lighting**: effects 0–21 (Off, Steady, Breathing, Reactive, …), speed 1–5, brightness 0–5, written via feature report `0x0A`. Settings persist on the keyboard and are cached in the browser.
- **Device inspector**: shows the board's USB/HID identity and collections — useful for diagnostics and for porting to sibling boards.

## What doesn't (yet)

Key remapping (report `0x09`) and per-key LEDs (report `0x0B`) are **still being reverse-engineered** and intentionally not exposed: on this firmware their slot interpretation interacts with board state in ways that can freeze key output until a factory reset (hold **Fn + Space** 4–5 s). See `docs/PROTOCOL.md` for findings and open questions.

## Protocol summary (verified live on hardware)

The board is a Sino Wealth part: one keyboard collection plus a vendor usage-page `FF00` complex with numbered **feature** reports:

| Report | Size (incl. ID) | Role |
|---|---|---|
| `0x05` | 6 B | unknown (reads/writes rejected on macOS) |
| `0x09` | 505 B | keymap — 126 slots × 4 B (format: see docs) |
| `0x0A` | 42 B | **lighting** — `[1]` mode, `[3]` = 6−speed, `[4]` brightness, guards `[9]=0x93`, `[14]=0x0A` |
| `0x0B` | 127 B | per-key LED slots (page byte + slot values) |
| `0x0C` | 1921 B | unknown profile block (120 slots × 16 B?) |

Chrome on macOS returns **empty** reads for these reports (`receiveFeatureReport` → length 0) while writes work, so the app is write-only and caches state locally — same approach as the upstream Python tools (this family can't be read back).

## Development

```sh
bun install
bun run dev        # http://localhost:3000
bun run generate   # static output in .output/public
```

Nuxt (SSR off, static prerender) deployed to GitHub Pages via `.github/workflows/pages.yml`.

## Credits

This project's protocol knowledge comes from the community — thank you:

- [gha-projects/ak820-mac](https://github.com/gha-projects/ak820-mac) — AK820 Pro (Sonix) protocol research and layout data (this repo's keyboard drawing derives from its `editor/distribucion.json`, MIT).
- [gusleig/ajazz-ak820-pro-mac](https://github.com/gusleig/ajazz-ak820-pro-mac) — AK820 Pro macOS tool.
- [OBSTar-debug/T-Dagger-Lighting-Control-Panel](https://github.com/OBSTar-debug/T-Dagger-Lighting-Control-Panel) — the T-Dagger Bora Lite (same Sino Wealth `258A:013B` chip) configurator; its report-`0x0A` format, read-modify-write discipline and guard bytes were the starting point here.
- Ajazz's official AK820 wired driver (`DeviceDriver.exe`, `KB-K102.xml`) — analysed statically for effect/layout data.

Unofficial project, not affiliated with Ajazz or Epomaker. Use at your own risk.

## License

MIT — see [LICENSE](LICENSE).
