// Keymap data for the AK820 Monochrome (normal layer).
// Slot format (126 slots x 4 bytes, offset 1 + slot*4):
//   [type, mods, usage, usage2]
//   type 0: send mods (HID modifier bitmask) + usage/usage2 chord
//   type 1: vendor event, value = usage | usage2<<8 (FF00 input report 2)
// Verified live on hardware. Fn-layer encoding is still unknown (see docs).
export type KeyAction =
  | { kind: 'keys'; mods: number; usage: number; usage2: number }
  | { kind: 'vendor'; value: number }
  | { kind: 'none' }

export const SLOT_COUNT = 126


export interface FactoryKey { capId: string; slot: number; action: KeyAction }

/** Factory (identity) action per physical key, from the K102 matrix map. */
export const FACTORY_KEYS: readonly FactoryKey[] = [
  { capId: 'esc', slot: 0, action: { kind: 'keys', mods: 0, usage: 0x29, usage2: 0 } },
  { capId: 'f1', slot: 12, action: { kind: 'keys', mods: 0, usage: 0x3a, usage2: 0 } },
  { capId: 'f2', slot: 18, action: { kind: 'keys', mods: 0, usage: 0x3b, usage2: 0 } },
  { capId: 'f3', slot: 24, action: { kind: 'keys', mods: 0, usage: 0x3c, usage2: 0 } },
  { capId: 'f4', slot: 30, action: { kind: 'keys', mods: 0, usage: 0x3d, usage2: 0 } },
  { capId: 'f5', slot: 36, action: { kind: 'keys', mods: 0, usage: 0x3e, usage2: 0 } },
  { capId: 'f6', slot: 42, action: { kind: 'keys', mods: 0, usage: 0x3f, usage2: 0 } },
  { capId: 'f7', slot: 48, action: { kind: 'keys', mods: 0, usage: 0x40, usage2: 0 } },
  { capId: 'f8', slot: 54, action: { kind: 'keys', mods: 0, usage: 0x41, usage2: 0 } },
  { capId: 'f9', slot: 60, action: { kind: 'keys', mods: 0, usage: 0x42, usage2: 0 } },
  { capId: 'f10', slot: 66, action: { kind: 'keys', mods: 0, usage: 0x43, usage2: 0 } },
  { capId: 'f11', slot: 72, action: { kind: 'keys', mods: 0, usage: 0x44, usage2: 0 } },
  { capId: 'f12', slot: 78, action: { kind: 'keys', mods: 0, usage: 0x45, usage2: 0 } },
  { capId: 'supr', slot: 84, action: { kind: 'keys', mods: 0, usage: 0x4c, usage2: 0 } },
  { capId: '`', slot: 1, action: { kind: 'keys', mods: 0, usage: 0x35, usage2: 0 } },
  { capId: '1', slot: 7, action: { kind: 'keys', mods: 0, usage: 0x1e, usage2: 0 } },
  { capId: '2', slot: 13, action: { kind: 'keys', mods: 0, usage: 0x1f, usage2: 0 } },
  { capId: '3', slot: 19, action: { kind: 'keys', mods: 0, usage: 0x20, usage2: 0 } },
  { capId: '4', slot: 25, action: { kind: 'keys', mods: 0, usage: 0x21, usage2: 0 } },
  { capId: '5', slot: 31, action: { kind: 'keys', mods: 0, usage: 0x22, usage2: 0 } },
  { capId: '6', slot: 37, action: { kind: 'keys', mods: 0, usage: 0x23, usage2: 0 } },
  { capId: '7', slot: 43, action: { kind: 'keys', mods: 0, usage: 0x24, usage2: 0 } },
  { capId: '8', slot: 49, action: { kind: 'keys', mods: 0, usage: 0x25, usage2: 0 } },
  { capId: '9', slot: 55, action: { kind: 'keys', mods: 0, usage: 0x26, usage2: 0 } },
  { capId: '0', slot: 61, action: { kind: 'keys', mods: 0, usage: 0x27, usage2: 0 } },
  { capId: '-', slot: 67, action: { kind: 'keys', mods: 0, usage: 0x2d, usage2: 0 } },
  { capId: '=', slot: 73, action: { kind: 'keys', mods: 0, usage: 0x2e, usage2: 0 } },
  { capId: 'borrar', slot: 79, action: { kind: 'keys', mods: 0, usage: 0x2a, usage2: 0 } },
  { capId: 'inicio', slot: 85, action: { kind: 'keys', mods: 0, usage: 0x4a, usage2: 0 } },
  { capId: 'tab', slot: 2, action: { kind: 'keys', mods: 0, usage: 0x2b, usage2: 0 } },
  { capId: 'q', slot: 8, action: { kind: 'keys', mods: 0, usage: 0x14, usage2: 0 } },
  { capId: 'w', slot: 14, action: { kind: 'keys', mods: 0, usage: 0x1a, usage2: 0 } },
  { capId: 'e', slot: 20, action: { kind: 'keys', mods: 0, usage: 0x08, usage2: 0 } },
  { capId: 'r', slot: 26, action: { kind: 'keys', mods: 0, usage: 0x15, usage2: 0 } },
  { capId: 't', slot: 32, action: { kind: 'keys', mods: 0, usage: 0x17, usage2: 0 } },
  { capId: 'y', slot: 38, action: { kind: 'keys', mods: 0, usage: 0x1c, usage2: 0 } },
  { capId: 'u', slot: 44, action: { kind: 'keys', mods: 0, usage: 0x18, usage2: 0 } },
  { capId: 'i', slot: 50, action: { kind: 'keys', mods: 0, usage: 0x0c, usage2: 0 } },
  { capId: 'o', slot: 56, action: { kind: 'keys', mods: 0, usage: 0x12, usage2: 0 } },
  { capId: 'p', slot: 62, action: { kind: 'keys', mods: 0, usage: 0x13, usage2: 0 } },
  { capId: '[', slot: 68, action: { kind: 'keys', mods: 0, usage: 0x2f, usage2: 0 } },
  { capId: ']', slot: 74, action: { kind: 'keys', mods: 0, usage: 0x30, usage2: 0 } },
  { capId: '\\', slot: 80, action: { kind: 'keys', mods: 0, usage: 0x31, usage2: 0 } },
  { capId: 'repag', slot: 86, action: { kind: 'keys', mods: 0, usage: 0x4e, usage2: 0 } },
  { capId: 'bloqmayus', slot: 3, action: { kind: 'keys', mods: 0, usage: 0x39, usage2: 0 } },
  { capId: 'a', slot: 9, action: { kind: 'keys', mods: 0, usage: 0x04, usage2: 0 } },
  { capId: 's', slot: 15, action: { kind: 'keys', mods: 0, usage: 0x16, usage2: 0 } },
  { capId: 'd', slot: 21, action: { kind: 'keys', mods: 0, usage: 0x07, usage2: 0 } },
  { capId: 'f', slot: 27, action: { kind: 'keys', mods: 0, usage: 0x09, usage2: 0 } },
  { capId: 'g', slot: 33, action: { kind: 'keys', mods: 0, usage: 0x0a, usage2: 0 } },
  { capId: 'h', slot: 39, action: { kind: 'keys', mods: 0, usage: 0x0b, usage2: 0 } },
  { capId: 'j', slot: 45, action: { kind: 'keys', mods: 0, usage: 0x0d, usage2: 0 } },
  { capId: 'k', slot: 51, action: { kind: 'keys', mods: 0, usage: 0x0e, usage2: 0 } },
  { capId: 'l', slot: 57, action: { kind: 'keys', mods: 0, usage: 0x0f, usage2: 0 } },
  { capId: ';', slot: 63, action: { kind: 'keys', mods: 0, usage: 0x33, usage2: 0 } },
  { capId: "'", slot: 69, action: { kind: 'keys', mods: 0, usage: 0x34, usage2: 0 } },
  { capId: 'enter', slot: 81, action: { kind: 'keys', mods: 0, usage: 0x28, usage2: 0 } },
  { capId: 'avpag', slot: 87, action: { kind: 'keys', mods: 0, usage: 0x4f, usage2: 0 } },
  { capId: 'shift', slot: 4, action: { kind: 'keys', mods: 0x02, usage: 0, usage2: 0 } },
  { capId: 'z', slot: 10, action: { kind: 'keys', mods: 0, usage: 0x1d, usage2: 0 } },
  { capId: 'x', slot: 16, action: { kind: 'keys', mods: 0, usage: 0x1b, usage2: 0 } },
  { capId: 'c', slot: 22, action: { kind: 'keys', mods: 0, usage: 0x06, usage2: 0 } },
  { capId: 'v', slot: 28, action: { kind: 'keys', mods: 0, usage: 0x19, usage2: 0 } },
  { capId: 'b', slot: 34, action: { kind: 'keys', mods: 0, usage: 0x05, usage2: 0 } },
  { capId: 'n', slot: 40, action: { kind: 'keys', mods: 0, usage: 0x11, usage2: 0 } },
  { capId: 'm', slot: 46, action: { kind: 'keys', mods: 0, usage: 0x10, usage2: 0 } },
  { capId: ',', slot: 52, action: { kind: 'keys', mods: 0, usage: 0x36, usage2: 0 } },
  { capId: '.', slot: 58, action: { kind: 'keys', mods: 0, usage: 0x37, usage2: 0 } },
  { capId: '/', slot: 64, action: { kind: 'keys', mods: 0, usage: 0x38, usage2: 0 } },
  { capId: 'shift_der', slot: 70, action: { kind: 'keys', mods: 0x20, usage: 0, usage2: 0 } },
  { capId: 'arriba', slot: 94, action: { kind: 'keys', mods: 0, usage: 0x52, usage2: 0 } },
  { capId: 'ctrl', slot: 5, action: { kind: 'keys', mods: 0x01, usage: 0, usage2: 0 } },
  { capId: 'win', slot: 11, action: { kind: 'keys', mods: 0x08, usage: 0, usage2: 0 } },
  { capId: 'alt', slot: 17, action: { kind: 'keys', mods: 0x04, usage: 0, usage2: 0 } },
  { capId: 'espacio', slot: 35, action: { kind: 'keys', mods: 0, usage: 0x2c, usage2: 0 } },
  { capId: 'alt_der', slot: 53, action: { kind: 'keys', mods: 0x40, usage: 0, usage2: 0 } },
  { capId: 'fn', slot: 59, action: { kind: 'none' } },
  { capId: 'ctrl_der', slot: 83, action: { kind: 'keys', mods: 0x10, usage: 0, usage2: 0 } },
  { capId: 'izquierda', slot: 89, action: { kind: 'keys', mods: 0, usage: 0x50, usage2: 0 } },
  { capId: 'abajo', slot: 95, action: { kind: 'keys', mods: 0, usage: 0x51, usage2: 0 } },
  { capId: 'derecha', slot: 101, action: { kind: 'keys', mods: 0, usage: 0x52, usage2: 0 } },
]

export function factoryAction(capId: string): KeyAction {
  const found = FACTORY_KEYS.find((k) => k.capId === capId)
  return found ? { ...found.action } as KeyAction : { kind: 'none' }
}

export function slotOf(capId: string): number {
  return FACTORY_KEYS.find((k) => k.capId === capId)?.slot ?? -1
}

/** Build the 504-byte keymap payload (report-id excluded). */
export function buildKeymapReport(assignments: ReadonlyMap<string, KeyAction>): Uint8Array<ArrayBuffer> {
  const buf = new Uint8Array(1 + SLOT_COUNT * 4)
  const put = (slot: number, action: KeyAction) => {
    const base = 1 + slot * 4
    if (action.kind === 'keys') {
      buf[base] = 0x00
      buf[base + 1] = action.mods & 0xff
      buf[base + 2] = action.usage & 0xff
      buf[base + 3] = action.usage2 & 0xff
    } else if (action.kind === 'vendor') {
      buf[base] = 0x01
      buf[base + 1] = 0x00
      buf[base + 2] = action.value & 0xff
      buf[base + 3] = (action.value >> 8) & 0xff
    }
  }
  for (const key of FACTORY_KEYS) put(key.slot, assignments.get(key.capId) ?? key.action)
  return buf.subarray(1) as Uint8Array<ArrayBuffer>
}

export interface ModOption {
  bit: number
  label: string
}

export const MOD_OPTIONS: readonly ModOption[] = [
  { bit: 0x01, label: 'Left Ctrl' },
  { bit: 0x02, label: 'Left Shift' },
  { bit: 0x04, label: 'Left Alt' },
  { bit: 0x08, label: 'Left Cmd/Win' },
  { bit: 0x10, label: 'Right Ctrl' },
  { bit: 0x20, label: 'Right Shift' },
  { bit: 0x40, label: 'Right Alt' },
  { bit: 0x80, label: 'Right Cmd/Win' },
]

export interface HidKeyOption {
  usage: number
  label: string
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const DIGITS = '1234567890'

const NAMED_KEYS: readonly (readonly [string, number])[] = [
  ['Escape', 0x29], ['Enter', 0x28], ['Space', 0x2c], ['Tab', 0x2b], ['Backspace', 0x2a],
  ['Caps Lock', 0x39], ['` ~', 0x35], ['- _', 0x2d], ['= +', 0x2e],
  ['[ {', 0x2f], ['] }', 0x30], ['\\ |', 0x31], ['; :', 0x33], ["' \"", 0x34],
  [', <', 0x36], ['. >', 0x37], ['/ ?', 0x38],
  ['Print Screen', 0x46], ['Scroll Lock', 0x47], ['Pause', 0x48],
  ['Insert', 0x49], ['Home', 0x4a], ['Page Up', 0x4b], ['Delete', 0x4c], ['End', 0x4d], ['Page Down', 0x4e],
  ['→ Right', 0x4f], ['← Left', 0x50], ['↓ Down', 0x51], ['↑ Up', 0x52],
]

export const HID_KEY_OPTIONS: readonly HidKeyOption[] = [
  ...NAMED_KEYS.map(([label, usage]) => ({ label, usage })),
  ...[...LETTERS].map((label, i) => ({ label, usage: 0x04 + i })),
  ...[...DIGITS].map((label, i) => ({ label, usage: label === '0' ? 0x27 : 0x1e + i })),
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => ({ label: `F${n}`, usage: 0x3a + n - 1 })),
]

export function actionSummary(action: KeyAction): string {
  if (action.kind === 'none') return 'Unassigned'
  if (action.kind === 'vendor') return `Vendor event 0x${action.value.toString(16).toUpperCase()}`
  const parts: string[] = []
  for (const opt of MOD_OPTIONS) if (action.mods & opt.bit) parts.push(opt.label.replace('Left ', '').replace('Right ', 'R'))
  const keyLabel = (u: number) => HID_KEY_OPTIONS.find((k) => k.usage === u)?.label ?? `Key 0x${u.toString(16).toUpperCase()}`
  if (action.usage) parts.push(keyLabel(action.usage))
  if (action.usage2) parts.push(keyLabel(action.usage2))
  return parts.length ? parts.join('+') : 'Unassigned'
}
