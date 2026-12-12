// Device profiles. HIDeck configures keyboards and mice through WebHID;
// each supported device is one profile entry. Adding a device means adding
// a profile here plus its protocol module — the shell (connect, inspector,
// help) stays device-agnostic.

export type DeviceKind = 'keyboard' | 'mouse' | 'combo'

/** Protocol families the shell knows how to drive today. */
export type ProtocolFamily = 'sino-013b-lighting'

export interface DeviceProfile {
  id: string
  name: string
  vendor: string
  kind: DeviceKind
  vid: number
  pid: number
  blurb: string
  protocol: ProtocolFamily
  features: {
    lighting: boolean
    keyRemap: boolean
    perKeyLed: boolean
  }
}

export const PROFILES: readonly DeviceProfile[] = [
  {
    id: 'ajazz-ak820-monochrome',
    name: 'AK820 Monochrome',
    vendor: 'Ajazz',
    kind: 'keyboard',
    vid: 0x258a,
    pid: 0x013b,
    blurb: 'Wired white-light 75% keyboard (Sino Wealth). Lighting supported; key remapping under reverse-engineering.',
    protocol: 'sino-013b-lighting',
    features: { lighting: true, keyRemap: false, perKeyLed: false },
  },
]

export function profileById(id: string): DeviceProfile {
  return PROFILES.find((p) => p.id === id) ?? PROFILES[0]!
}

export function profileForDevice(vid: number, pid: number): DeviceProfile | undefined {
  return PROFILES.find((p) => p.vid === vid && p.pid === pid)
}

export function formatUsbId(vid: number, pid: number): string {
  const hex = (n: number) => n.toString(16).toUpperCase().padStart(4, '0')
  return `${hex(vid)}:${hex(pid)}`
}
