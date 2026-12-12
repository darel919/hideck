// AK820 Monochrome (AJAZZ AK820 wired white-light) — Sino Wealth 258A:013B protocol.
// Reverse-engineered from the T-Dagger Bora Lite configurator (same chip/USB ID),
// the Ajazz AK820 wired official driver (DeviceDriver.exe + KB-K102.xml), and
// verified live against real hardware. See README "Protocol" for byte layouts.

export const VID = 0x258a
export const PID = 0x013b

export const REPORT_LIGHTING = 10
export const REPORT_KEYMAP = 9
export const REPORT_LED_SLOTS = 11
export const REPORT_PROFILE = 12

const LIGHTING_LEN = 41 // data bytes, report-id excluded
const GUARD_BYTE9 = 0x93
const GUARD_BYTE14 = 0x0a // Ajazz AK820 value (T-Dagger Bora Lite uses 0x10)

export type Speed = 1 | 2 | 3 | 4 | 5
export type Brightness = 0 | 1 | 2 | 3 | 4 | 5

export interface LightingSettings {
  mode: number
  speed: Speed
  brightness: Brightness
}

export interface LightingMode {
  code: number
  name: string
  hasSpeed: boolean
  hasBrightness: boolean
}

// Wire codes 0-12 verified on Sino Wealth 258A:013B hardware (names from the
// T-Dagger Bora Lite configurator, same firmware family). Codes 13-21 exist on
// the AK820 (factory default is 18) but their effect names are not yet mapped
// on this firmware — shown generically so users can audition them.
export const LIGHTING_MODES: readonly LightingMode[] = [
  { code: 0, name: 'Off', hasSpeed: false, hasBrightness: false },
  { code: 1, name: 'Steady', hasSpeed: false, hasBrightness: true },
  { code: 2, name: 'Breathing', hasSpeed: true, hasBrightness: true },
  { code: 3, name: 'Reactive', hasSpeed: true, hasBrightness: true },
  { code: 4, name: 'Neon Stream', hasSpeed: true, hasBrightness: true },
  { code: 5, name: 'Sweep', hasSpeed: true, hasBrightness: false },
  { code: 6, name: 'Sine Wave', hasSpeed: true, hasBrightness: false },
  { code: 7, name: 'Snake', hasSpeed: true, hasBrightness: false },
  { code: 8, name: 'Waterfall', hasSpeed: true, hasBrightness: false },
  { code: 9, name: 'Ripples', hasSpeed: true, hasBrightness: true },
  { code: 10, name: 'Rain', hasSpeed: true, hasBrightness: true },
  { code: 11, name: 'Windmill', hasSpeed: true, hasBrightness: true },
  { code: 12, name: 'Game Mode', hasSpeed: false, hasBrightness: true },
  ...[13, 14, 15, 16, 17, 18, 19, 20, 21].map((code): LightingMode => ({
    code,
    name: `Effect ${code}`,
    hasSpeed: true,
    hasBrightness: true,
  })),
]

export function modeByCode(code: number): LightingMode {
  return LIGHTING_MODES.find((m) => m.code === code) ?? LIGHTING_MODES[0]!
}

/**
 * Build the 41-byte lighting feature-report payload (report-id excluded).
 * Layout (wire offsets incl. report-id byte): [1]=mode [2]=profile byte
 * [3]=6-speed [4]=brightness [9]=0x93 [14]=0x0A, rest zero.
 * The firmware preserves guard bytes itself; they are sent correctly anyway.
 */
export function buildLightingReport(settings: LightingSettings): Uint8Array<ArrayBuffer> {
  const b = new Uint8Array(LIGHTING_LEN)
  b[0] = settings.mode & 0xff
  b[1] = 0x03 // profile byte; lighting fields apply regardless (verified live)
  b[2] = 6 - settings.speed
  b[3] = settings.brightness
  b[8] = GUARD_BYTE9
  b[13] = GUARD_BYTE14
  return b
}

export const FACTORY_LIGHTING: LightingSettings = { mode: 4, speed: 3, brightness: 4 }
