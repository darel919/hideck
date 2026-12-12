# AGENTS.md — HIDeck

Guide for AI agents working on this repo. Read this before touching code or hardware protocols.

## What this is

**HIDeck** is a browser configurator for keyboards and mice (WebHID, no installs, no vendor software). It is *multi-device by design*: each supported device is a **profile** (`app/lib/profiles.ts`). The first (currently only) profile is the **Ajazz AK820 Monochrome** (wired white-light 75% keyboard, Sino Wealth `258A:013B`). Future profiles = new entry + protocol module; the shell (connect, inspector, help) must stay device-agnostic.

Live: https://darel919.github.io/hideck/ · Repo: `darel919/hideck` · Local clone: `/Users/darelisme/Documents/Development/hideck`

## Stack & commands

- Nuxt 4 (`ssr: false`, static prerender) + Vue 3 + TypeScript. Bun is the package manager — **always invoke Bun by absolute path**: `export SYSTEM_BUN="$(command -v bun)"` then `"$SYSTEM_BUN" <cmd>`. Never bare `bun` inside child scripts.
- Dev: `"$SYSTEM_BUN" run dev` · Typecheck: `"$SYSTEM_BUN" x nuxi typecheck` · Static build: `NUXT_APP_BASE_URL=/hideck/ "$SYSTEM_BUN" run generate`
- Deploy is automatic: push to `main` → GitHub Actions (`.github/workflows/pages.yml`) builds with Bun and deploys Pages. Verify with `gh run watch` + `curl -s -o /dev/null -w "%{http_code}" https://darel919.github.io/hideck/`.
- `tsconfig.json` at root just extends `.nuxt/tsconfig.json` (required for `nuxi typecheck`).

## Layout

- `app/app.vue` — whole UI (single-page, tabs: Lighting / Keys / Device / Help). Auto-apply everywhere: watchers debounce-send on change; there is deliberately **no Apply button**.
- `app/lib/profiles.ts` — device registry. `DeviceProfile = {id, name, vendor, kind: keyboard|mouse|combo, vid, pid, blurb, protocol, features}`.
- `app/lib/protocol.ts` — AK820 lighting packet (report 10) + mode table.
- `app/lib/keymap.ts` — AK820 normal-layer keymap: slot format, factory defaults per cap, `buildKeymapReport()`, HID key picker list.
- `app/lib/device.ts` — `DeviceTransport` (WebHID connect/attach, serialized writes with retry).
- `app/lib/layout.ts` — on-screen 81-key drawing coordinates (adapted from gha-projects/ak820-mac, MIT).
- `app/lib/webhid.d.ts` — minimal WebHID ambient types (lib.dom lacks them here).
- `docs/profiles/ajazz-ak820-monochrome.md` — full protocol findings. **Read before protocol work.**

## AK820 Monochrome protocol status (Sino Wealth 258A:013B)

Vendor complex: usage page `FF00`, numbered **feature** reports 5/9/10/11/12.

| Report | Status |
|---|---|
| 10 lighting (42 B) | **SOLVED.** `[1]` mode 0–21, `[3]` = 6−speed, `[4]` brightness; byte2 stored but inert; guards `[9]=0x93 [14]=0x0A` firmware-preserved. Chrome reads return len 0 → write-only + localStorage cache. |
| 9 keymap (505 B) | **SOLVED (normal layer).** 126 slots × 4 B, slot = `[type, mods, usage, usage2]`, offset `1 + slot*4`, matrix = `col*6+row` (K102). Type 0 = key/chord/modifier-only (`mods` = HID modifier bitmask). Type 1 = vendor event → FF00 input report 2. Zero slot = dead key. |
| 11 LED (127 B) | **UNSOLVED.** Page byte + per-slot values tried (modes 2/12/21, values 5/7, single + 10 Hz stream) → full-board effects, dark, or glitching/OS-LED strobe. |
| 12 (1921 B) | **UNKNOWN.** All-`0xFF` fill does not disturb typing. 120 slots × 16 B — hypothesis: per-key analog/Hall-effect config (actuation point, rapid-trigger, deadzone) and/or LED/macro store. Unexplored. |
| 5 (6 B) | **UNKNOWN.** SET rejected, GET unsupported on macOS. |

Unknowns worth probing next, in order: (1) report 12 contents/role — test whether a structured 16 B/slot record changes per-key behaviour (e.g. actuation/RT); (2) Fn-layer encoding for report 9 (tried Fn-slot types `0xFF`/`0x02`/zero with Fn-usage in byte 0 — all silent; Fn key slot is matrix 59, code `0xFF` in K102); (3) type-5 slots (silent so far — macro reference?); (4) report 11 page/value/mode combos with slow (≤1 Hz) streaming; (5) report 5 via Chrome `receiveFeatureReport`. Nav-cluster slots are partly verified: Del=78 **verified** (sends Delete `0x4C`), RShift=76 **verified** (mods-only); Home/PgUp/PgDn (app defaults 85/86/87) are inferred from the matrix pattern, not yet individually verified. Arrows (Left 83, Up 88, Down 89, Right 95) and RCtrl (65) **are** verified — AK820 deviates from K102 `key_index` there (+6 template offset). In Mac mode, plain F1–F12 emit consumer usages (brightness/media/volume, hardwired) — slot usages only apply under Fn.

**Known user-visible quirk:** the `E` key sometimes doubles. Possibly Hall-effect rapid-trigger behaviour from the board itself (identity map = factory-equivalent and typing is otherwise clean at HID level). If investigating, start with report 12 as the analog-config store hypothesis — do not touch report 9 blindly.

## Hardware probing methodology (how findings above were made)

The research probes live **outside** this repo at `/Users/darelisme/Documents/Development/ak820-web-research/` (Swift/IOHID scripts `probe*.swift`, `sniff.swift`, binaries alongside, identity maps `identity26.bin`, cloned upstream repos, extracted official driver). Reuse them; don't rebuild from scratch.

- Native reads/writes via IOHID (`IOHIDDeviceSetReport`/`GetReport`, feature type) work on macOS for reports 9/10. Chrome WebHID: writes work, reads return empty, **no key input events at all** (keyboard collection blocklisted) — physical-press highlighting in-browser is impossible for this board.
- **Ground truth = HID sniffing**, not screen typing (focus ambiguity burned many rounds). `sniff.swift <seconds>` registers input-report callbacks on both IOHIDDevices and prints boot-report usages (byte2 = first usage, byte0 = modifiers) plus FF00 report-2 events. Validate any new probe against factory state first.
- **One variable per round, one key per round.** User observes lights/typing between rounds — pace hardware tests **one at a time**, held states, no auto-restore races. The user dislikes multi-phase scripts.
- **Recovery:** hold **Fn + Space** 4–5 s on the AK820 — hardwired factory reset (keymap + lighting), works after every wedged state found so far. Any probe that can wedge typing must be followed by offering this.
- Never ship a protocol write path that hasn't been verified on hardware in the current firmware state. Slot interpretation flipped between virgin and post-reset states during early probing (byte 0 looked like usage when virgin, modifier-mask later); trust only sniff-verified current-state behaviour, and re-verify after any Fn+Space reset.

## App behaviour invariants

- **Auto-apply, no Apply button.** Lighting/keymap changes debounce-send (180/250 ms), serialized through one queue with retry; status line shows Saving/Saved/Error+Retry. On connect (incl. silent reconnect via `navigator.hid.getDevices()`), cached state is re-sent.
- **Write-only by necessity** (Chrome/macOS reads broken): last-sent lighting + keymap assignments persist in `localStorage` (`hideck:lighting`, `hideck:keymap`) and are the UI source of truth for "current" values. The keyboard stores the real settings in flash.
- Keymap UI is normal-layer only, built from `FACTORY_KEYS` defaults; Fn cap is shown disabled with an explanatory note. Restore-all is destructive → native `<dialog>` confirmation.
- Profile picker is a native radio fieldset; all controls are labelled native inputs with `:focus-visible` styles. Keep `prefers-reduced-motion` respected. No AI-slop aesthetics: flat, monochrome, restrained.

## Working agreements

- The user tests hardware rounds on a real AK820 Monochrome plugged into this Mac (USB `258A:013B`). Coordinate rounds in chat: state the single change, what to press/observe, and the expected sniff outcome *before* running.
- Commit to `main` and push when a slice is verified (typecheck + generate clean); Pages auto-deploys. Don't force-push.
- Update `docs/profiles/ajazz-ak820-monochrome.md` + README feature table in the same commit as any protocol change.
- Upstream credit is mandatory (see README Credits): gha-projects/ak820-mac, gusleig/ajazz-ak820-pro-mac, OBSTar-debug T-Dagger panel, Ajazz official driver analysis. This project is an independent reimplementation — copies no code from them beyond the credited layout coordinates.
