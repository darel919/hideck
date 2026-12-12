import { REPORT_KEYMAP, REPORT_LIGHTING, buildLightingReport, type LightingSettings } from './protocol'

export type DeviceState =
  | { kind: 'unsupported' }
  | { kind: 'disconnected' }
  | { kind: 'connecting' }
  | { kind: 'connected'; device: HIDDevice }
  | { kind: 'error'; message: string }

const SETTLE_MS = 30
const RETRIES = 3

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * WebHID transport for Sino Wealth 258A:013B-family devices (see profiles.ts).
 *
 * Writes only: Chrome on macOS returns empty feature-report reads for this
 * device's numbered reports (receiveFeatureReport yields len=0), while
 * sendFeatureReport works. Config state is therefore cached in localStorage
 * by the caller, mirroring the upstream Python tools (the keyboard's
 * configuration cannot be read back on this family either).
 */
export class DeviceTransport {
  private queue: Promise<void> = Promise.resolve()
  private device: HIDDevice | null = null

  get connected(): HIDDevice | null {
    return this.device
  }

  async connect(vid: number, pid: number): Promise<HIDDevice> {
    const [device] = await navigator.hid.requestDevice({
      filters: [{ vendorId: vid, productId: pid }],
    })
    if (!device) throw new Error('No device selected.')
    await device.open()
    this.device = device
    device.addEventListener('disconnect', () => {
      if (this.device === device) this.device = null
    })
    return device
  }

  /** Re-open a previously granted device without showing the picker. */
  async attach(device: HIDDevice): Promise<HIDDevice> {
    await device.open()
    this.device = device
    device.addEventListener('disconnect', () => {
      if (this.device === device) this.device = null
    })
    return device
  }

  async disconnect(): Promise<void> {
    if (this.device?.opened) await this.device.close()
    this.device = null
  }

  /** Serialize writes; retry transient "device busy" failures with backoff. */
  sendLighting(settings: LightingSettings): Promise<void> {
    return this.enqueue(REPORT_LIGHTING, buildLightingReport(settings))
  }

  sendKeymap(payload: Uint8Array<ArrayBuffer>): Promise<void> {
    return this.enqueue(REPORT_KEYMAP, payload)
  }

  private enqueue(reportId: number, payload: Uint8Array<ArrayBuffer>): Promise<void> {
    const run = async () => {
      if (!this.device) throw new Error('Device is not connected.')
      let lastError: unknown
      for (let attempt = 0; attempt < RETRIES; attempt++) {
        try {
          await this.device.sendFeatureReport(reportId, payload)
          await sleep(SETTLE_MS)
          return
        } catch (err) {
          lastError = err
          await sleep(120 * (attempt + 1))
        }
      }
      throw lastError instanceof Error ? lastError : new Error('Could not send to the device.')
    }
    const next = this.queue.then(run, run)
    this.queue = next.catch(() => undefined)
    return next
  }
}

export function webHidSupported(): boolean {
  return typeof navigator !== 'undefined' && 'hid' in navigator
}

export interface CollectionInfo {
  usagePage: number
  usage: number
  featureReportIds: number[]
  inputReportIds: number[]
}

export function describeCollections(device: HIDDevice): CollectionInfo[] {
  return device.collections.map((c) => ({
    usagePage: c.usagePage,
    usage: c.usage,
    featureReportIds: (c.featureReports ?? []).map((r) => r.reportId),
    inputReportIds: (c.inputReports ?? []).map((r) => r.reportId),
  }))
}
