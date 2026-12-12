<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  FACTORY_LIGHTING,
  LIGHTING_MODES,
  PID,
  VID,
  modeByCode,
  type Brightness,
  type LightingSettings,
  type Speed,
} from './lib/protocol'
import { Ak820Device, describeCollections, webHidSupported, type DeviceState } from './lib/device'
import { KEY_CAPS, LAYOUT_HEIGHT, LAYOUT_WIDTH } from './lib/layout'

const STORAGE_KEY = 'ajazz-ak820-web:lighting'

type Tab = 'lighting' | 'device' | 'help'
const tab = ref<Tab>('lighting')

const device = new Ak820Device()
const state = ref<DeviceState>({ kind: 'disconnected' })
const busy = ref(false)
const status = ref('')

const settings = ref<LightingSettings>({ ...FACTORY_LIGHTING })
const currentMode = computed(() => modeByCode(settings.value.mode))

function loadCached(): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw) as Partial<LightingSettings>
    if (typeof parsed.mode === 'number') settings.value.mode = parsed.mode
    if (parsed.speed && parsed.speed >= 1 && parsed.speed <= 5) settings.value.speed = parsed.speed as Speed
    if (typeof parsed.brightness === 'number' && parsed.brightness >= 0 && parsed.brightness <= 5) {
      settings.value.brightness = parsed.brightness as Brightness
    }
  } catch {
    // corrupted cache: fall back to factory defaults
  }
}

function saveCached(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings.value))
  } catch {
    // storage unavailable: settings simply won't persist
  }
}

onMounted(() => {
  loadCached()
  state.value = webHidSupported() ? { kind: 'disconnected' } : { kind: 'unsupported' }
})

async function connect(): Promise<void> {
  if (!webHidSupported()) {
    state.value = { kind: 'unsupported' }
    return
  }
  state.value = { kind: 'connecting' }
  busy.value = true
  try {
    const dev = await device.connect()
    state.value = { kind: 'connected', device: dev }
    status.value = `Connected to ${dev.productName ?? 'AK820'} (USB ${formatId(VID)}:${formatId(PID)}).`
  } catch (err) {
    state.value = {
      kind: 'error',
      message: err instanceof Error ? err.message : 'Could not connect. Is the keyboard plugged in with a data cable?',
    }
  } finally {
    busy.value = false
  }
}

async function disconnect(): Promise<void> {
  await device.disconnect()
  state.value = { kind: 'disconnected' }
  status.value = 'Disconnected.'
}

async function apply(): Promise<void> {
  busy.value = true
  try {
    await device.sendLighting(settings.value)
    saveCached()
    status.value = `Applied: ${currentMode.value.name}, speed ${settings.value.speed}, brightness ${settings.value.brightness}.`
  } catch (err) {
    state.value = {
      kind: 'error',
      message: err instanceof Error ? err.message : 'Sending failed. Check the cable and retry.',
    }
  } finally {
    busy.value = false
  }
}

function preset(p: Partial<LightingSettings>): void {
  settings.value = { ...settings.value, ...p }
}

const collections = computed(() =>
  state.value.kind === 'connected' ? describeCollections(state.value.device) : [],
)

const diagnostics = computed(() => {
  if (state.value.kind !== 'connected') return ''
  const d = state.value.device
  const lines = [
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

function formatId(id: number): string {
  return id.toString(16).toUpperCase().padStart(4, '0')
}

const glowOpacity = computed(() => settings.value.brightness / 5)
</script>

<template>
  <div class="app">
    <header class="topbar">
      <div class="brand">
        <h1>AK820 Monochrome</h1>
        <p class="sub">Web configurator for the Ajazz AK820 wired white-light keyboard</p>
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
          Connect keyboard
        </button>
        <button v-else type="button" :disabled="busy" @click="disconnect">Disconnect</button>
      </div>
    </header>

    <div v-if="state.kind === 'unsupported'" class="alert" role="alert">
      <strong>This browser has no WebHID.</strong>
      <p>
        The configurator talks to the keyboard through the WebHID API, available in Chrome, Edge, and other
        Chromium browsers on a secure (HTTPS) page. Safari and Firefox cannot reach the device — open this page
        in Chrome instead, with the keyboard plugged in over USB-C.
      </p>
    </div>
    <div v-else-if="state.kind === 'error'" class="alert" role="alert">
      <strong>Something went wrong.</strong>
      <p>{{ state.message }}</p>
      <button type="button" @click="state = { kind: 'disconnected' }">Dismiss</button>
    </div>

    <nav class="tabs" aria-label="Sections">
      <button type="button" :aria-current="tab === 'lighting' ? 'page' : undefined" @click="tab = 'lighting'">Lighting</button>
      <button type="button" :aria-current="tab === 'device' ? 'page' : undefined" @click="tab = 'device'">Device</button>
      <button type="button" :aria-current="tab === 'help' ? 'page' : undefined" @click="tab = 'help'">Help &amp; credits</button>
    </nav>

    <main>
      <section v-if="tab === 'lighting'" aria-labelledby="lighting-heading">
        <h2 id="lighting-heading" class="visually-hidden">Lighting</h2>

        <div class="keyboard" aria-hidden="true">
          <div
            v-for="cap in KEY_CAPS"
            :key="cap.id + cap.x + cap.y"
            class="cap"
            :style="{
              left: `${(cap.x / LAYOUT_WIDTH) * 100}%`,
              top: `${(cap.y / LAYOUT_HEIGHT) * 100}%`,
              width: `${(cap.w / LAYOUT_WIDTH) * 100}%`,
              height: `${(cap.h / LAYOUT_HEIGHT) * 100}%`,
            }"
          >
            <span :style="{ opacity: 0.35 + glowOpacity * 0.65 }">{{ cap.label }}</span>
          </div>
        </div>

        <div class="controls">
          <div class="field">
            <label for="mode">Effect</label>
            <select id="mode" v-model.number="settings.mode" aria-describedby="mode-hint">
              <option v-for="m in LIGHTING_MODES" :key="m.code" :value="m.code">{{ m.name }}</option>
            </select>
            <p id="mode-hint" class="hint">Effects 13–21 exist on this firmware but are not named yet — apply to audition them.</p>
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
          <button type="button" class="primary" :disabled="busy || state.kind !== 'connected'" @click="apply">Apply to keyboard</button>
          <button type="button" :disabled="busy" @click="preset({ mode: 1, brightness: 5 })">Steady</button>
          <button type="button" :disabled="busy" @click="preset({ mode: 2, brightness: 3, speed: 2 })">Breathe (calm)</button>
          <button type="button" :disabled="busy" @click="preset({ mode: 0 })">Off</button>
          <button type="button" :disabled="busy" @click="preset({ ...FACTORY_LIGHTING })">Factory lighting</button>
        </div>
        <p v-if="state.kind !== 'connected'" class="hint">Connect the keyboard first — settings are written to the keyboard itself and survive unplugging.</p>
        <p class="status" role="status">{{ status }}</p>
      </section>

      <section v-else-if="tab === 'device'" aria-labelledby="device-heading">
        <h2 id="device-heading">Device</h2>
        <div v-if="state.kind === 'connected'">
          <dl class="spec">
            <dt>Product</dt><dd>{{ state.device.productName ?? '(unknown)' }}</dd>
            <dt>USB ID</dt><dd>{{ formatId(state.device.vendorId) }}:{{ formatId(state.device.productId) }}</dd>
            <dt>Opened</dt><dd>{{ state.device.opened ? 'yes' : 'no' }}</dd>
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
        <p v-else>Connect the keyboard to inspect its USB/HID identity. The vendor collections used by this app are usage page <code>FF00</code> with feature reports 9, 10, 11 and 12.</p>
      </section>

      <section v-else aria-labelledby="help-heading">
        <h2 id="help-heading">Help &amp; credits</h2>
        <h3>Getting connected</h3>
        <ol>
          <li>Plug the keyboard in with a USB-C <strong>data</strong> cable (charge-only cables won't enumerate).</li>
          <li>Open this page in <strong>Chrome or Edge</strong> (WebHID isn't available in Safari/Firefox).</li>
          <li>Click <strong>Connect keyboard</strong> and choose the AK820 in the browser chooser.</li>
        </ol>
        <h3>Good to know</h3>
        <ul>
          <li>Settings are written to the keyboard's own memory — they persist after unplugging and work on any computer.</li>
          <li>This browser API cannot <em>read</em> the lighting report back on macOS, so the app remembers what it last sent (in this browser's storage). If the keyboard looks out of sync, just Apply again.</li>
          <li>Stuck? Hold <strong>Fn + Space</strong> for 4–5 seconds to factory-reset the keyboard, then Apply your settings again.</li>
          <li>Key remapping and per-key LEDs are <strong>not included yet</strong>: their report formats on this firmware are still being reverse-engineered (see the repository's protocol notes). Lighting is fully supported.</li>
        </ul>
        <h3>Credits</h3>
        <p>
          Protocol work builds on the community projects
          <a href="https://github.com/gha-projects/ak820-mac">gha-projects/ak820-mac</a> (AK820 Pro protocol),
          <a href="https://github.com/gusleig/ajazz-ak820-pro-mac">gusleig/ajazz-ak820-pro-mac</a>, and the
          <a href="https://github.com/OBSTar-debug/T-Dagger-Lighting-Control-Panel">T-Dagger Lighting Control Panel</a>
          (same Sino Wealth 258A:013B chip — its report-10 lighting format is used here), plus analysis of Ajazz's
          official AK820 wired driver. Unofficial project, not affiliated with Ajazz. Use at your own risk.
        </p>
      </section>
    </main>

    <footer>
      <p>Unofficial configurator · <a href="https://github.com/darel919/ajazz-ak820-web">source on GitHub</a> · Chromium + WebHID required</p>
    </footer>
  </div>
</template>
