// Minimal WebHID ambient types (not yet in this project's lib.dom).
// Only the surface this app uses; interfaces merge harmlessly if lib.dom gains them.

interface HIDReportItem {
  reportId: number
  items?: unknown[]
}

interface HIDCollectionInfo {
  usage: number
  usagePage: number
  inputReports?: HIDReportItem[]
  outputReports?: HIDReportItem[]
  featureReports?: HIDReportItem[]
}

interface HIDDeviceFilter {
  vendorId?: number
  productId?: number
  usagePage?: number
  usage?: number
}

interface HIDDeviceRequestOptions {
  filters?: HIDDeviceFilter[]
}

interface HIDConnectionEvent extends Event {
  readonly device: HIDDevice
}

interface HIDDevice extends EventTarget {
  readonly opened: boolean
  readonly vendorId: number
  readonly productId: number
  readonly productName?: string
  readonly collections: readonly HIDCollectionInfo[]
  open(): Promise<void>
  close(): Promise<void>
  sendFeatureReport(reportId: number, data: BufferSource): Promise<void>
  receiveFeatureReport(reportId: number): Promise<DataView>
  addEventListener(type: 'disconnect' | 'connect', listener: (event: HIDConnectionEvent) => void): void
  addEventListener(type: string, listener: EventListener): void
}

interface HID extends EventTarget {
  getDevices(): Promise<HIDDevice[]>
  requestDevice(options?: HIDDeviceRequestOptions): Promise<HIDDevice[]>
}

interface Navigator {
  readonly hid: HID
}
