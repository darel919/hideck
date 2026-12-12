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
| 12 | 1920 | GET unsupported; SET untested (avoid) |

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

## Keymap — report 9 (UNRESOLVED, do not ship writes)

504 data bytes = 126 slots × 4 B, slot offset `1 + matrix×4` (ID byte first),
matrix = `col×6 + row` per `KB-K102.xml` (A=9, S=15, D=21, F=27, G=33, H=39,
J=45, …).

Observed behaviour (HID-level sniffed, not just screen-typed):

- On a virgin board, slot `[05,00,00,00]` at A (9) and J (45) made those keys
  type `b` — suggesting `[usage,0,0,0]`.
- After any Fn+Space factory reset, the **same buffers freeze all key output**
  (zero HID reports), except the full round-1 buffer on a post-reset board
  emitted modifier byte `0x05` (Ctrl+Alt, no usage) for A/J presses — i.e.
  byte 0 interpreted as a modifier **bitmask** in that state.
- Zero slots act as dead keys (not pass-through); wiping the map kills typing
  until Fn+Space reset (4–5 s) restores factory.
- Changing report-10 byte2 (01↔03) did not change the outcome.

Open questions: what state flips slot byte 0 between usage and modifier-mask
interpretation? Does applying a map require a preceding report 5 or a
committing report 12? Are slots 2-byte or 6-byte records with different
stride? Next step is likely disassembling a driver that actually targets
`258A:013B`, or USB-traffic capture of the official app under Windows.

## Per-key LEDs — report 11 (UNRESOLVED)

127 bytes: `[0]=11 [1]=page`, then per-slot values at `matrix+2` (Bora Lite maps
WASD/arrows this way, value 7 = on). On the AK820, modes 2/12 with slot sets
(Set of Esc/F1/A/Enter, and all-slots-7) and mode 21 all-slots-7 produced
**no per-key pattern** (full-board effects or dark). Value scale, page
semantics, and the consuming mode are all unverified here.

## Recovery

Hold **Fn + Space** 4–5 seconds: factory-resets keymap and lighting. Works
after every wedged state encountered during research.
