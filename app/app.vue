<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import {
  FACTORY_LIGHTING,
  LIGHTING_MODES,
  modeByCode,
  type Brightness,
  type LightingSettings,
  type Speed,
} from './lib/protocol'
import { PROFILES, formatUsbId, profileById, type DeviceProfile } from './lib/profiles'
import {
  HID_KEY_OPTIONS,
  MOD_OPTIONS,
  actionSummary,
  buildKeymapReport,
  factoryAction,
  type KeyAction,
} from './lib/keymap'
import { DeviceTransport, describeCollections, webHidSupported, type DeviceState } from './lib/device'
import { KEY_CAPS, LAYOUT_HEIGHT, LAYOUT_WIDTH } from './lib/layout'

const LIGHTING_KEY = 'hideck:lighting'
const KEYMAP_KEY = 'hideck:keymap'

type Tab = 'lighting' | 'keys' | 'device' | 'help'
type SaveState = 'idle' | 'saving' | 'saved' | 'error'

const tab = ref<Tab>('lighting')
const selectedProfileId = ref(PROFILES[0]!.id)
const selectedProfile = computed<DeviceProfile>(() => profileById(selectedProfileId.value))

const device = new DeviceTransport()
const state = ref<DeviceState>({ kind: 'disconnected' })
const busy = ref(false)
const status = ref('')

/* ---------- lighting (auto-apply) ---------- */

const settings = ref<LightingSettings>({ ...FACTORY_LIGHTING })
const currentMode = computed(() => modeByCode(settings.value.mode))
const lightSave = ref<SaveState>('idle')
const lightSavedAt = ref('')
let lightTimer: ReturnType<typeof setTimeout> | undefined
let hasCachedLighting = false

function loadLighting(): void {
  try {
    const raw = localStorage.getItem(LIGHTING_KEY)
    if (!raw) return
    hasCachedLighting = true
    const parsed = JSON.parse(raw) as Partial<LightingSettings>
    if (typeof parsed.mode === 'number') settings.value.mode = parsed.mode
    if (parsed.speed && parsed.speed >= 1 && parsed.speed <= 5) settings.value.speed = parsed.speed as Speed
    if (typeof parsed.brightness === 'number' && parsed.brightness >= 0 && parsed.brightness <= 5) {
      settings.value.brightness = parsed.brightness as Brightness
    }
  } catch {
    // corrupted cache: factory defaults already in place
  }
}

function persistLighting(): void {
  try {
    localStorage.setItem(LIGHTING_KEY, JSON.stringify(settings.value))
    hasCachedLighting = true
  } catch {
    // storage unavailable
  }
}

async function sendLightingNow(): Promise<void> {
  if (state.value.kind !== 'connected') return
  lightSave.value = 'saving'
  try {
    await device.sendLighting(settings.value)
    persistLighting()
    lightSave.value = 'saved'
    lightSavedAt.value = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  } catch {
    lightSave.value = 'error'
  }
}

watch(settings, () => {
  clearTimeout(lightTimer)
  lightTimer = setTimeout(() => void sendLightingNow(), 180)
}, { deep: true })

function preset(p: Partial<LightingSettings>): void {
  settings.value = { ...settings.value, ...p }
}

/* ---------- keymap (auto-apply) ---------- */

const assignments = reactive<Record<string, KeyAction>>({})
const selectedCapId = ref('a')
const keySave = ref<SaveState>('idle')
const keySavedAt = ref('')
let keyTimer: ReturnType<typeof setTimeout> | undefined
let hasCachedKeymap = false
const restoreDialog = ref<HTMLDialogElement | null>(null)

function initAssignments(): void {
  for (const cap of KEY_CAPS) assignments[cap.id] = factoryAction(cap.id)
}

function loadKeymap(): void {
  initAssignments()
  try {
    const raw = localStorage.getItem(KEYMAP_KEY)
    if (!raw) return
    hasCachedKeymap = true
    const parsed = JSON.parse(raw) as Record<string, KeyAction>
    for (const [capId, action] of Object.entries(parsed)) {
      if (capId in assignments) assignments[capId] = action
    }
  } catch {
    // corrupted cache: factory defaults already in place
  }
}

function persistKeymap(): void {
  try {
    localStorage.setItem(KEYMAP_KEY, JSON.stringify(assignments))
    hasCachedKeymap = true
  } catch {
    // storage unavailable
  }
}

async function sendKeymapNow(): Promise<void> {
  if (state.value.kind !== 'connected') return
  keySave.value = 'saving'
  try {
    await device.sendKeymap(buildKeymapReport(new Map(Object.entries(assignments))))
    persistKeymap()
    keySave.value = 'saved'
    keySavedAt.value = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  } catch {
    keySave.value = 'error'
  }
}

watch(assignments, () => {
  clearTimeout(keyTimer)
  keyTimer = setTimeout(() => void sendKeymapNow(), 250)
}, { deep: true })

const selectedAction = computed<KeyAction>(() => assignments[selectedCapId.value] ?? { kind: 'none' })
const selectedCap = computed(() => KEY_CAPS.find((c) => c.id === selectedCapId.value))

function setActionKind(kind: KeyAction['kind']): void {
  if (kind === 'keys') assignments[selectedCapId.value] = { kind: 'keys', mods: 0, usage: 0x04, usage2: 0 }
  else if (kind === 'vendor') assignments[selectedCapId.value] = { kind: 'vendor', value: 0xcd }
  else if (kind === 'none') assignments[selectedCapId.value] = { kind: 'none' }
  else {
    const cur = assignments[selectedCapId.value]
    assignments[selectedCapId.value] = { kind: 'keys', mods: cur?.kind === 'keys' ? cur.mods : 0x01, usage: 0, usage2: 0 }
  }
}

function toggleMod(bit: number, on: boolean): void {
  const cur = assignments[selectedCapId.value]
  if (cur?.kind !== 'keys') return
  assignments[selectedCapId.value] = { ...cur, mods: on ? cur.mods | bit : cur.mods & ~bit }
}

function setUsage(field: 'usage' | 'usage2', value: number): void {
  const cur = assignments[selectedCapId.value]
  if (cur?.kind !== 'keys') return
  assignments[selectedCapId.value] = { ...cur, [field]: value }
}

function setVendorValue(value: number): void {
  const cur = assignments[selectedCapId.value]
  if (cur?.kind !== 'vendor') return
  assignments[selectedCapId.value] = { kind: 'vendor', value: Math.max(0, Math.min(0xffff, value | 0)) }
}

function resetKey(): void {
  assignments[selectedCapId.value] = factoryAction(selectedCapId.value)
}

function restoreAllKeys(): void {
  for (const cap of KEY_CAPS) assignments[cap.id] = factoryAction(cap.id)
  restoreDialog.value?.close()
}

function isModified(capId: string): boolean {
  return JSON.stringify(assignments[capId]) !== JSON.stringify(factoryAction(capId))
}

const modifiedCount = computed(() => KEY_CAPS.filter((c) => isModified(c.id)).length)

/* ---------- connection ---------- */

async function connect(): Promise<void> {
  if (!webHidSupported()) {
    state.value = { kind: 'unsupported' }
    return
  }
  state.value = { kind: 'connecting' }
  busy.value = true
  try {
    const dev = await device.connect(selectedProfile.value.vid, selectedProfile.value.pid)
    state.value = { kind: 'connected', device: dev }
    status.value = `Connected to ${selectedProfile.value.vendor} ${selectedProfile.value.name} (USB ${formatUsbId(dev.vendorId, dev.productId)}).`
    await resync()
  } catch (err) {
    state.value = {
      kind: 'error',
      message: err instanceof Error ? err.message : 'Could not connect. Is the device plugged in with a data cable?',
    }
  } finally {
    busy.value = false
  }
}

async function resync(): Promise<void> {
  if (hasCachedLighting) await sendLightingNow()
  if (hasCachedKeymap && selectedProfile.value.features.keyRemap) await sendKeymapNow()
}

async function disconnect(): Promise<void> {
  await device.disconnect()
  state.value = { kind: 'disconnected' }
  status.value = 'Disconnected.'
}

onMounted(async () => {
  loadLighting()
  loadKeymap()
  if (!webHidSupported()) {
    state.value = { kind: 'unsupported' }
    return
  }
  state.value = { kind: 'disconnected' }
  try {
    const granted = await navigator.hid.getDevices()
    const match = granted.find((d) => d.vendorId === selectedProfile.value.vid && d.productId === selectedProfile.value.pid)
    if (match) {
      const dev = await device.attach(match)
      state.value = { kind: 'connected', device: dev }
      status.value = `Reconnected to ${selectedProfile.value.vendor} ${selectedProfile.value.name}.`
      await resync()
    }
  } catch {
    // no previously granted device: stay disconnected
  }
})

/* ---------- device tab ---------- */

const collections = computed(() =>
  state.value.kind === 'connected' ? describeCollections(state.value.device) : [],
)

const diagnostics = computed(() => {
  if (state.value.kind !== 'connected') return ''
  const d = state.value.device
  const lines = [
    `profile: ${selectedProfile.value.id}`,
    `product: ${d.productName ?? '(unknown)'}`,
    `vendorId: 0x${d.vendorId.toString(16)} productId: 0x${d.productId.toString(16)}`,
    ...collections.value.map(
      (c) =>
        `collection usagePage=0x${c.usagePage.toString(16)} usage=0x${c.usage.toString(16)} feature=[${c.featureReportIds.join(',')}] input=[${c.inputReportIds.join(',')}]`,
    ),
  ]
  return lines.join('\n')
})

async function copyDiagnostics(): Promise<void> {
  try {
    await navigator.clipboard.writeText(diagnostics.value)
    status.value = 'Diagnostics copied.'
  } catch {
    status.value = 'Copy failed — select the text manually.'
  }
}

const kindLabel: Record<DeviceProfile['kind'], string> = {
  keyboard: 'Keyboard',
  mouse: 'Mouse',
  combo: 'Keyboard + mouse',
}

const glowOpacity = computed(() => (settings.value.mode === 0 ? 0 : settings.value.brightness / 5))

/* ---------- physical-press highlighting (DOM keyboard events) ----------
   Chrome blocklists this board's key-report collection, so WebHID never
   delivers physical presses. Like other browser testers, we instead listen
   to ordinary window keydown/keyup events (KeyboardEvent.code) whenever
   the page has focus. */
const pressedCaps = reactive(new Set<string>())

const CODE_TO_CAP: Record<string, string> = {
  Escape: 'esc',
  Backspace: 'borrar',
  Tab: 'tab',
  CapsLock: 'bloqmayus',
  Enter: 'enter',
  NumpadEnter: 'enter',
  Space: 'espacio',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  ShiftLeft: 'shift',
  ShiftRight: 'shift_der',
  ControlLeft: 'ctrl',
  ControlRight: 'ctrl_der',
  AltLeft: 'alt',
  AltRight: 'alt_der',
  MetaLeft: 'win',
  MetaRight: 'win',
  ArrowUp: 'arriba',
  ArrowDown: 'abajo',
  ArrowLeft: 'izquierda',
  ArrowRight: 'derecha',
  Home: 'inicio',
  End: 'avpag',
  PageUp: 'repag',
  PageDown: 'avpag',
  Delete: 'supr',
  Backquote: '`',
}
for (const ch of 'abcdefghijklmnopqrstuvwxyz') CODE_TO_CAP[`Key${ch.toUpperCase()}`] = ch
for (const d of '1234567890') CODE_TO_CAP[`Digit${d}`] = d
for (let n = 1; n <= 12; n++) CODE_TO_CAP[`F${n}`] = `f${n}`

// In Mac mode the F-row sends consumer usages (brightness/media/volume),
// which arrive as media key events with no F-code. Map those back to the
// F-row caps so they still highlight.
const KEY_TO_CAP: Record<string, string> = {
  BrightnessDown: 'f1',
  BrightnessUp: 'f2',
  AudioVolumeMute: 'f10',
  AudioVolumeDown: 'f11',
  AudioVolumeUp: 'f12',
  MediaPlayPause: 'f8',
  MediaTrackPrevious: 'f7',
  MediaTrackNext: 'f9',
}

function capForEvent(e: KeyboardEvent): string | undefined {
  return CODE_TO_CAP[e.code] ?? KEY_TO_CAP[e.key] ?? capForCodeKey(e.key)
}

function capForCodeKey(key: string): string | undefined {
  return /^F([1-9]|1[0-2])$/.test(key) ? key.toLowerCase() : undefined
}

function onKeyDown(e: KeyboardEvent): void {
  const cap = capForEvent(e)
  if (cap) pressedCaps.add(cap)
}

function onKeyUp(e: KeyboardEvent): void {
  const cap = capForEvent(e)
  if (cap) pressedCaps.delete(cap)
}

function onBlur(): void {
  pressedCaps.clear()
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
  window.removeEventListener('blur', onBlur)
})
</script>

<template>
  <div class="app">
    <header class="topbar">
      <div class="brand">
        <h1>HIDeck</h1>
        <p class="sub">Browser configurator for keyboards and mice — no installs, no vendor software</p>
      </div>
      <div class="connection">
        <span class="pill" :data-kind="state.kind">
          <span class="dot" />
          {{
            state.kind === 'connected'
              ? 'Connected'
              : state.kind === 'connecting'
                ? 'Connecting…'
                : state.kind === 'unsupported'
                  ? 'Unsupported browser'
                  : 'Not connected'
          }}
        </span>
        <button v-if="state.kind !== 'connected'" type="button" class="primary" :disabled="busy || state.kind === 'unsupported'" @click="connect">
          Connect device
        </button>
        <button v-else type="button" :disabled="busy" @click="disconnect">Disconnect</button>
      </div>
    </header>

    <div v-if="state.kind === 'unsupported'" class="alert" role="alert">
      <strong>This browser has no WebHID.</strong>
      <p>
        HIDeck talks to hardware through the WebHID API, available in Chrome, Edge, and other Chromium browsers
        on a secure (HTTPS) page. Safari and Firefox cannot reach the device — open this page in Chrome instead,
        with the device plugged in over USB.
      </p>
    </div>
    <div v-else-if="state.kind === 'error'" class="alert" role="alert">
      <strong>Something went wrong.</strong>
      <p>{{ state.message }}</p>
      <button type="button" @click="state = { kind: 'disconnected' }">Dismiss</button>
    </div>

    <section v-if="state.kind !== 'connected'" class="devicebar" aria-labelledby="device-heading">
      <h2 id="device-heading">Your device</h2>
      <fieldset class="profiles">
        <legend class="visually-hidden">Choose the device to configure</legend>
        <label v-for="p in PROFILES" :key="p.id" class="profile-card">
          <input v-model="selectedProfileId" type="radio" name="profile" :value="p.id" />
          <span class="profile-name">{{ p.vendor }} {{ p.name }}</span>
          <span class="profile-kind">{{ kindLabel[p.kind] }} · {{ formatUsbId(p.vid, p.pid) }}</span>
          <span class="profile-blurb">{{ p.blurb }}</span>
        </label>
      </fieldset>
      <p class="hint">More keyboards and mice will appear here as profiles land.</p>
    </section>
    <p v-else class="hint connected-line">
      {{ selectedProfile.vendor }} {{ selectedProfile.name }} · {{ kindLabel[selectedProfile.kind] }} · USB {{ formatUsbId(selectedProfile.vid, selectedProfile.pid) }}
    </p>

    <nav class="tabs" aria-label="Sections">
      <button type="button" :aria-current="tab === 'lighting' ? 'page' : undefined" @click="tab = 'lighting'">Lighting</button>
      <button type="button" :aria-current="tab === 'keys' ? 'page' : undefined" @click="tab = 'keys'">Keys</button>
      <button type="button" :aria-current="tab === 'device' ? 'page' : undefined" @click="tab = 'device'">Device</button>
      <button type="button" :aria-current="tab === 'help' ? 'page' : undefined" @click="tab = 'help'">Help &amp; credits</button>
    </nav>

    <main>
      <section v-if="tab === 'lighting'" aria-labelledby="lighting-heading">
        <h2 id="lighting-heading" class="visually-hidden">Lighting</h2>
        <p v-if="!selectedProfile.features.lighting" class="hint">Lighting isn't supported for this profile yet.</p>

        <div v-if="selectedProfile.kind !== 'mouse'" class="keyboard" aria-hidden="true">
          <div
            v-for="cap in KEY_CAPS"
            :key="cap.id"
            class="cap"
            :class="{ pressed: pressedCaps.has(cap.id) }"
            :style="{
              left: `${(cap.x / LAYOUT_WIDTH) * 100}%`,
              top: `${(cap.y / LAYOUT_HEIGHT) * 100}%`,
              width: `${(cap.w / LAYOUT_WIDTH) * 100}%`,
              height: `${(cap.h / LAYOUT_HEIGHT) * 100}%`,
            }"
          >
            <span :style="{ opacity: 0.3 + glowOpacity * 0.7 }">{{ cap.label }}</span>
          </div>
        </div>

        <template v-if="selectedProfile.features.lighting">
          <div class="controls">
            <div class="field">
              <label for="mode">Effect</label>
              <select id="mode" v-model.number="settings.mode" aria-describedby="mode-hint">
                <option v-for="m in LIGHTING_MODES" :key="m.code" :value="m.code">{{ m.name }}</option>
              </select>
              <p id="mode-hint" class="hint">Effects 13–21 exist on this firmware but are not named yet — tap to audition them.</p>
            </div>

            <div class="field">
              <label for="speed">Speed: {{ settings.speed }}</label>
              <input id="speed" v-model.number="settings.speed" type="range" min="1" max="5" step="1" :disabled="!currentMode.hasSpeed" aria-describedby="speed-hint" />
              <p id="speed-hint" class="hint">{{ currentMode.hasSpeed ? 'Animation speed, 1 (slow) to 5 (fast).' : 'Not used by this effect.' }}</p>
            </div>

            <div class="field">
              <label for="brightness">Brightness: {{ settings.brightness }}</label>
              <input id="brightness" v-model.number="settings.brightness" type="range" min="0" max="5" step="1" :disabled="!currentMode.hasBrightness" aria-describedby="brightness-hint" />
              <p id="brightness-hint" class="hint">{{ currentMode.hasBrightness ? 'Backlight level, 0 (off) to 5 (max).' : 'Not used by this effect.' }}</p>
            </div>
          </div>

          <div class="actions">
            <button type="button" @click="preset({ mode: 1, brightness: 5 })">Steady</button>
            <button type="button" @click="preset({ mode: 2, brightness: 3, speed: 2 })">Breathe (calm)</button>
            <button type="button" @click="preset({ mode: 0 })">Off</button>
            <button type="button" @click="preset({ ...FACTORY_LIGHTING })">Factory lighting</button>
          </div>

          <p class="save-state" role="status">
            <span v-if="state.kind !== 'connected'">Connect the device — changes are saved here and sent automatically once connected.</span>
            <span v-else-if="lightSave === 'saving'">Saving…</span>
            <span v-else-if="lightSave === 'saved'">Saved to device · {{ lightSavedAt }}</span>
            <span v-else-if="lightSave === 'error'" class="error-text">
              Couldn't reach the device. <button type="button" class="linklike" @click="sendLightingNow">Retry</button>
            </span>
          </p>
        </template>
      </section>

      <section v-else-if="tab === 'keys'" aria-labelledby="keys-heading">
        <h2 id="keys-heading">Key remapping</h2>
        <p v-if="!selectedProfile.features.keyRemap" class="hint">Key remapping isn't supported for this profile yet.</p>
        <template v-else>
          <p class="hint">Click a key on the board, then set what it should do. Changes apply immediately. This covers the normal layer; the Fn layer is not programmable yet (see Help).</p>

          <div class="keyboard interactive" role="group" aria-label="Keyboard keys">
            <button
              v-for="cap in KEY_CAPS"
              :key="cap.id"
              type="button"
              class="cap cap-btn"
              :class="{ selected: cap.id === selectedCapId, modified: isModified(cap.id), pressed: pressedCaps.has(cap.id) }"
              :style="{
                left: `${(cap.x / LAYOUT_WIDTH) * 100}%`,
                top: `${(cap.y / LAYOUT_HEIGHT) * 100}%`,
                width: `${(cap.w / LAYOUT_WIDTH) * 100}%`,
                height: `${(cap.h / LAYOUT_HEIGHT) * 100}%`,
              }"
              :aria-label="`${cap.label}: ${actionSummary(assignments[cap.id] ?? { kind: 'none' })}`"
              @click="selectedCapId = cap.id"
            >
              <span>{{ cap.label }}</span>
            </button>
          </div>

          <div class="editor panel">
            <h3>
              {{ selectedCap?.label }} key
              <span class="muted">— currently {{ actionSummary(selectedAction) }}</span>
            </h3>

            <div v-if="selectedCapId === 'fn'" class="field">
              <p class="hint">The Fn key itself isn't remappable: its encoding on this firmware is still being reverse-engineered. Fn combos (lighting, factory reset) are handled by the keyboard itself.</p>
            </div>
            <template v-else>
              <div class="field">
                <label for="action-kind">Action</label>
                <select id="action-kind" :value="selectedAction.kind === 'keys' && selectedAction.usage === 0 && selectedAction.usage2 === 0 ? 'modifier' : selectedAction.kind" @change="(e) => setActionKind((e.target as HTMLSelectElement).value as KeyAction['kind'])">
                  <option value="keys">Send key(s)</option>
                  <option value="modifier">Modifier only</option>
                  <option value="vendor">Vendor event (advanced)</option>
                  <option value="none">Unassigned (dead key)</option>
                </select>
              </div>

              <fieldset v-if="selectedAction.kind === 'keys'" class="mods-field">
                <legend>Modifiers</legend>
                <div class="mods-grid">
                  <label v-for="opt in MOD_OPTIONS" :key="opt.bit" class="mod-check">
                    <input type="checkbox" :checked="Boolean(selectedAction.mods & opt.bit)" @change="(e) => toggleMod(opt.bit, (e.target as HTMLInputElement).checked)" />
                    {{ opt.label }}
                  </label>
                </div>
              </fieldset>

              <div v-if="selectedAction.kind === 'keys' && selectedAction.usage !== 0 || selectedAction.kind === 'keys' && selectedAction.mods === 0" class="field-row">
                <div class="field">
                  <label for="key1">Key</label>
                  <select id="key1" :value="selectedAction.kind === 'keys' ? selectedAction.usage : 0" @change="(e) => setUsage('usage', Number((e.target as HTMLSelectElement).value))">
                    <option :value="0">— none —</option>
                    <option v-for="k in HID_KEY_OPTIONS" :key="k.usage + k.label" :value="k.usage">{{ k.label }}</option>
                  </select>
                </div>
                <div class="field">
                  <label for="key2">Second key (optional)</label>
                  <select id="key2" :value="selectedAction.kind === 'keys' ? selectedAction.usage2 : 0" @change="(e) => setUsage('usage2', Number((e.target as HTMLSelectElement).value))">
                    <option :value="0">— none —</option>
                    <option v-for="k in HID_KEY_OPTIONS" :key="k.usage + k.label" :value="k.usage">{{ k.label }}</option>
                  </select>
                </div>
              </div>

              <div v-if="selectedAction.kind === 'vendor'" class="field">
                <label for="vendor-value">Vendor event value (0–65535)</label>
                <input id="vendor-value" type="number" min="0" max="65535" :value="selectedAction.value" @change="(e) => setVendorValue(Number((e.target as HTMLInputElement).value))" />
                <p class="hint">Sends a raw vendor event to the host (report 2). Most apps ignore these; kept for completeness.</p>
              </div>

              <div class="actions">
                <button type="button" @click="resetKey">Reset this key to factory</button>
                <button type="button" :disabled="modifiedCount === 0" @click="restoreDialog?.showModal()">Restore all factory keys{{ modifiedCount ? ` (${modifiedCount} changed)` : '' }}</button>
              </div>
            </template>
          </div>

          <p class="save-state" role="status">
            <span v-if="state.kind !== 'connected'">Connect the device — remapping is saved here and sent automatically once connected.</span>
            <span v-else-if="keySave === 'saving'">Saving…</span>
            <span v-else-if="keySave === 'saved'">Saved to device · {{ keySavedAt }}</span>
            <span v-else-if="keySave === 'error'" class="error-text">
              Couldn't reach the device. <button type="button" class="linklike" @click="sendKeymapNow">Retry</button>
            </span>
          </p>
        </template>
      </section>

      <section v-else-if="tab === 'device'" aria-labelledby="device-heading">
        <h2 id="device-heading">Device</h2>
        <div v-if="state.kind === 'connected'">
          <dl class="spec">
            <dt>Profile</dt><dd>{{ selectedProfile.vendor }} {{ selectedProfile.name }}</dd>
            <dt>Kind</dt><dd>{{ kindLabel[selectedProfile.kind] }}</dd>
            <dt>USB ID</dt><dd>{{ formatUsbId(state.device.vendorId, state.device.productId) }}</dd>
            <dt>Product</dt><dd>{{ state.device.productName ?? '(unknown)' }}</dd>
          </dl>
          <h3>HID collections</h3>
          <table class="collections">
            <thead><tr><th scope="col">Usage page</th><th scope="col">Usage</th><th scope="col">Feature reports</th><th scope="col">Input reports</th></tr></thead>
            <tbody>
              <tr v-for="(c, i) in collections" :key="i">
                <td>0x{{ c.usagePage.toString(16) }}</td>
                <td>0x{{ c.usage.toString(16) }}</td>
                <td>{{ c.featureReportIds.join(', ') || '—' }}</td>
                <td>{{ c.inputReportIds.join(', ') || '—' }}</td>
              </tr>
            </tbody>
          </table>
          <button type="button" @click="copyDiagnostics">Copy diagnostics</button>
          <p class="status" role="status">{{ status }}</p>
        </div>
        <p v-else>Connect the device to inspect its USB/HID identity. For the AK820 Monochrome profile, the vendor collections are usage page <code>FF00</code> with feature reports 5, 9, 10, 11 and 12.</p>
      </section>

      <section v-else aria-labelledby="help-heading">
        <h2 id="help-heading">Help &amp; credits</h2>
        <h3>Getting connected</h3>
        <ol>
          <li>Plug the device in with a USB <strong>data</strong> cable (charge-only cables won't enumerate).</li>
          <li>Open this page in <strong>Chrome or Edge</strong> (WebHID isn't available in Safari/Firefox).</li>
          <li>Pick your device above, click <strong>Connect device</strong>, and choose it in the browser chooser. Next time, HIDeck reconnects automatically.</li>
        </ol>
        <h3>Good to know</h3>
        <ul>
          <li>Everything applies <strong>immediately</strong> — there is no Apply button. Settings are written to the device itself and persist after unplugging.</li>
          <li>Chrome on macOS can't read this keyboard family back, so HIDeck remembers what it last sent (in this browser's storage) and re-sends it on connect. If the device looks out of sync, just touch a control again.</li>
          <li>Physical presses light up the on-screen board via ordinary browser key events — click the page first so it has focus, then type. (Chrome blocklists this board's WebHID key collection, so highlighting uses DOM key events, not WebHID input reports.)</li>
          <li>Key remapping covers the <strong>normal layer</strong>. The Fn layer's encoding on the AK820 Monochrome is still being reverse-engineered, and the Fn key itself isn't remappable. Per-key LEDs are likewise still in RE (report formats documented in the repo).</li>
          <li>Stuck on the AK820 Monochrome? Hold <strong>Fn + Space</strong> for 4–5 seconds to factory-reset it (this always works, regardless of keymap), then open HIDeck and it will re-send your saved settings.</li>
        </ul>
        <h3>Credits</h3>
        <p>
          Protocol work builds on the community projects
          <a href="https://github.com/gha-projects/ak820-mac">gha-projects/ak820-mac</a> (AK820 Pro protocol),
          <a href="https://github.com/gusleig/ajazz-ak820-pro-mac">gusleig/ajazz-ak820-pro-mac</a>, and the
          <a href="https://github.com/OBSTar-debug/T-Dagger-Lighting-Control-Panel">T-Dagger Lighting Control Panel</a>
          (same Sino Wealth 258A:013B chip — its report layouts were the starting point for the AK820 profile), plus
          analysis of Ajazz's official AK820 wired driver. Unofficial project, not affiliated with Ajazz. Use at your own risk.
        </p>
      </section>
    </main>

    <dialog ref="restoreDialog" aria-labelledby="restore-title">
      <h3 id="restore-title">Restore all factory keys?</h3>
      <p>Every remapped key goes back to its factory assignment. This applies immediately.</p>
      <div class="actions dialog-actions">
        <button type="button" @click="restoreDialog?.close()">Cancel</button>
        <button type="button" class="primary" @click="restoreAllKeys">Restore factory keys</button>
      </div>
    </dialog>

    <footer>
      <p>Unofficial configurator · <a href="https://github.com/darel919/hideck">source on GitHub</a> · Chromium + WebHID required</p>
    </footer>
  </div>
</template>
