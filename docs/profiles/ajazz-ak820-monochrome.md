# AK820 Monochrome (Sino Wealth 258A:013B) — protocol notes

Reverse-engineered live against a real unit (December 2026) with native IOHID
probes, cross-checked against the T-Dagger Bora Lite configurator (same chip)
and Ajazz's official AK820 wired driver (`DeviceDriver.exe` + `KB-K102.xml`,
a sibling `1A2C:9605` firmware).

## Device

- USB `258A:013B`, product string “USB Keyboard”, manufacturer “Sino Wealth”.
- HID: keyboard collection (report 6, 120-key bitmap) + consumer/mouse, plus a
  vendor complex (usage page `FF00`, usage 1) with **feature** reports:

| Report | Data bytes | Direction observed |
|---|---|---|
| 5 | 5 | SET rejected, GET unsupported (macOS) |
| 9 | 504 | SET ok; GET always returns zeros (stub) |
| 10 | 41 | SET+GET ok natively; Chrome macOS GET returns len 0 |
| 11 | 126 | SET ok; GET unsupported |
| 12 | 1920 | SET ok (all-`0xFF` fill does not disturb typing); role unknown |

## Lighting — report 10 (SOLVED, hardware-verified)

42 bytes incl. report ID. Read-modify-write natively; in the browser the same
packet is constructed from scratch since Chrome/macOS reads return empty.

| Byte (wire, incl. ID) | Meaning |
|---|---|
| 1 | mode 0–21 (0 Off, 1 Steady, 2 Breathing, 3 Reactive, 4 Neon Stream, 5 Sweep, 6 Sine Wave, 7 Snake, 8 Waterfall, 9 Ripples, 10 Rain, 11 Windmill, 12 Game; 13–21 unnamed on this firmware) |
| 2 | profile/status byte — host-writable, lighting applies regardless of value seen (00/01/03/84) |
| 3 | `6 − speed`, speed 1–5 |
| 4 | brightness 0–5 |
| 9 | guard `0x93` |
| 14 | guard `0x0A` (Ajazz; Bora Lite uses `0x10`) — firmware preserves these itself |

Factory defaults after Fn+Space reset: mode 4, byte2 `0x01`, speed byte 3, brightness 4.
Virgin board shipped with mode 18, byte2 `0x03`, speed byte 2, brightness 2.

## Keymap — report 9 (SOLVED for the normal layer, hardware-verified)

504 data bytes = 126 slots × 4 B, slot offset `1 + matrix×4` (ID byte first),
matrix = `col×6 + row` (A=9, S=15, D=21, F=27, G=33, H=39, J=45 — K102
template agrees for the main block). The AK820's compressed nav cluster
deviates from the K102 template's `key_index`: verified live —
RCtrl=65, RShift=76, Left=83, Up=88, Down=89, Right=95, Fn=59 (K102 code `0xFF`).

Slot format `[type, mods, usage, usage2]`:

| Type | Meaning (verified by HID sniffing) |
|---|---|
| `0x00` | Normal key: send `mods` (HID modifier bitmask) + `usage`/`usage2` chord (≤2 usages). Modifier-only keys are `usage=0`. |
| `0x01` | Vendor event: `usage | usage2<<8` arrives as an FF00 input report 2 value (no system media action on macOS). |
| `0x05` | Silent in all tests so far (macro reference? unknown) |
| others | silent / unknown |

Zero slots are dead keys (not pass-through), so a valid map must program every
physical key. A full identity map in this format (from the K102 matrix) types
the whole board correctly — letters, digits, modifiers, arrows all verified by
HID capture. Fn+Space factory reset always recovers a wedged map (hardwired).

Still unknown: the Fn-layer encoding. Candidates tried and silent: Fn slot
(type) `0xFF`/`0x02`/zero with Fn-layer usage in byte 0. Fn combos (lighting
cycle, reset) are hardwired in firmware regardless of the map.

Verified matrix deviations from the K102 template: Del=78 (not 84 — the
template's F12 cell), RCtrl=65, Left=83, Up=88, Down=89, Right=95. Home/
PgUp/PgDn (app defaults 85/86/87) and RShift (70) remain unverified.

F-row caveat (Mac mode): plain F1–F12 presses emit **consumer** usages
(brightness/media/volume via report 2), hardwired in firmware — the slot
usages only apply under Fn (unverified). Remapping F-row keys therefore
has no effect on plain presses in Mac mode.

## Per-key LEDs — report 11 (UNRESOLVED)

127 bytes: `[0]=11 [1]=page`, then per-slot values at `matrix+2` (Bora Lite maps
WASD/arrows this way, value 7 = on). On the AK820, modes 2/12 with slot sets
and mode 21 (single writes and 10 Hz streaming, values 5 and 7, all-slots and
Esc/F1/A/Enter subsets) produced **no per-key pattern** — full-board effects,
dark, or rapid glitching with the OS indicator LED. Report 12 (1920 B,
120 slots × 16 B?) may hold the real LED/profile data; an all-`0xFF` fill did
not disturb typing, so its role needs targeted probing.

## Browser limits (WebHID)

- Chrome on macOS returns **empty** feature-report reads for this device
  (`receiveFeatureReport` → length 0, GET 5/9/11/12 error) — writes are the
  only direction. The app therefore caches last-sent state in `localStorage`.
- Chrome does **not** deliver physical key presses to the page via WebHID
  for this board (its keyboard collection is blocklisted; only consumer +
  FF00 feature collections are granted). Consumer/media keys and the volume
  knob **do** arrive as report-2 events. On-screen key highlighting therefore
  uses ordinary DOM `keydown`/`keyup` events (as browser testers do), which
  works whenever the page has focus.

## Recovery

Hold **Fn + Space** 4–5 seconds: factory-resets keymap and lighting. Works
after every wedged state encountered during research.
