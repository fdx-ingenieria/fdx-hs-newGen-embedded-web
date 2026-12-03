import { IAntennaGroup, IInstallStatus, IRelayStatus, RelayKey, ILabelData, ISensor, ISensorConfig, LabelType, ISystem, ITimers, IOosHold, ISensorData, IAlarm, IAlarmData, IAlarmField, IModbusTableEntry, IReaderConfig, SensorQuality } from '@/commons'
import { defineStore } from 'pinia'
import type { PresetAlarm } from '@/commons/installPresets'
import { Ref, computed, ref } from 'vue'

export type NotificationType = 'success' | 'error' | 'warning'

export interface Notification {
  id: number
  message: string
  type: NotificationType
}

/* ---------------------------------------------------------------------------
 * Mapeos entre el formato del backend (fdx-hs-newGen, rama feat/webserver) y
 * el modelo interno del frontend.
 *
 *  - Quality: el backend manda un int 0-4; el enum SensorQuality usa strings.
 *  - Alarm type / relay: el backend manda strings ("absolute", "relay_1"); las
 *    vistas usan índices numéricos contra los arrays AlarmType / ReleFlag.
 * ------------------------------------------------------------------------- */
const QUALITY_BY_INDEX: SensorQuality[] = [
  SensorQuality.OUT_OF_SERVICE,
  SensorQuality.BAD,
  SensorQuality.REGULAR,
  SensorQuality.GOOD,
  SensorQuality.EXCELLENT,
]

const ALARM_TYPE_TO_INDEX: Record<string, number> = { absolute: 1, unbalance: 2, dispersion: 3, hysteresis: 4 }
const ALARM_INDEX_TO_TYPE: Record<number, string> = { 1: 'absolute', 2: 'unbalance', 3: 'dispersion', 4: 'hysteresis' }
const RELAY_TO_INDEX: Record<string, number> = { none: 0, relay_1: 1, relay_2: 2 }
const RELAY_INDEX_TO_STR: Record<number, string> = { 0: 'none', 1: 'relay_1', 2: 'relay_2' }

// Modbus parity: backend usa char ('N'/'O'/'E'); el front usa índice en ModbusBitParity = ['none','odd','even'].
const PARITY_CHAR_TO_INDEX: Record<string, number> = { N: 0, O: 1, E: 2 }
const PARITY_INDEX_TO_CHAR: Record<number, string> = { 0: 'N', 1: 'O', 2: 'E' }

/**
 * This Pinia store manages the global state of the application.
 * Pay close attention to the variables 'availableSensors' and 'availableAlarms',
 * which are updated in response to the 'NEW_SENSOR_DATA' and 'ALARM_DATA' events, respectively.
 * The reactivity of these variables is crucial as they reflect important changes
 * in several views of the application. Any updates to sensor data or alarm information
 * must be immediately reflected to ensure a consistent and accurate user experience
 * throughout the application.
 */
export const useGlobalStore = defineStore('global', () => {
  let eventSource: EventSource | null = null
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  let monitoring = false      // intención: queremos mantener el SSE abierto
  let everConnected = false   // ya hubo al menos una conexión exitosa (para avisar al reconectar)
  const RECONNECT_DELAY_MS = 2000
  // Último timestamp (epoch del device) visto por sensor. Sirve solo para detectar
  // cuándo llega una lectura NUEVA: el reloj del device puede estar desfasado del
  // browser (sin NTP/RTC), así que no se usa su valor absoluto para medir antigüedad.
  const lastDeviceTimestamp = new Map<string, number>()
  const connected = ref(false)
  const discoveryModeOn: Ref<boolean> = ref(false)
  const normalModeOn: Ref<boolean> = ref(false)
  // Installation-type flag, orthogonal to discovery/normal: whether this unit
  // auto-registers/tracks sensor groups per antenna (switchgear cabinets).
  const appModeIsSwitchgear: Ref<boolean> = ref(false)
  const availableLabels: Ref<ILabelData> = ref({} as ILabelData)
  const availableSensors: Ref<ISensor[]> = ref([])
  const availableAlarms: Ref<IAlarm[]> = ref([])
  const systeamData: Ref<ISystem> = ref({} as ISystem)
  const timersData: Ref<ITimers> = ref({} as ITimers)
  const oosHoldData: Ref<IOosHold> = ref({} as IOosHold)
  const readerConfigData: Ref<IReaderConfig> = ref({} as IReaderConfig)
  const modbusTable: Ref<Array<IModbusTableEntry>> = ref([])
  // Switchgear (Auto) only: EPC group currently locked per antenna, plus the
  // live vote tally of the voting window in progress (sorted by count desc).
  const antennaGroups: Ref<Array<IAntennaGroup>> = ref([])
  // Switchgear (Auto) only: temporary fast-detection window (commissioning aid).
  // Server-driven: both values come from the SSE stream every ~1s, so the
  // countdown needs no local timer and can never drift from the backend.
  const fastDetectionActive: Ref<boolean> = ref(false)
  const fastDetectionRemainingS: Ref<number> = ref(0)
  // Installation mode window, pushed by the SSE stream; the stats come from GET /api/data/install.
  const installActive: Ref<boolean> = ref(false)
  const installRemainingS: Ref<number> = ref(0)
  // Next measurement tick as a client epoch (s), from the `measure` SSE event; 0 until the first event.
  const measureNextAt: Ref<number> = ref(0)
  const measurePeriodS: Ref<number> = ref(0)
  // Device clock minus client clock (s), estimated from the last tick; dates relay changes seen on page load.
  let deviceSkewS = 0
  const relays: Ref<Record<RelayKey, IRelayStatus>> = ref({
    relay_1: { state: 'unknown', since: 0 },
    relay_2: { state: 'unknown', since: 0 },
    system: { state: 'unknown', since: 0 },
  })
  const boardTemp: Ref<number | string> = ref('N/A')
  // Antennas the reader found on its last detection, straight from the reader
  // status in the SSE stream. -1 means "not known yet" (no status received, or a
  // backend that predates the field) and is deliberately NOT the same as 0: only
  // a real 0 means "probed, nothing attached", which is a fault worth showing.
  const antCount: Ref<number> = ref(-1)
  // Reader-side link state, from the same status payload. Distinct from `connected`
  // above, which tracks whether OUR event stream is alive — the browser can be
  // receiving events perfectly while the reader behind them is silent.
  const readerConnected: Ref<boolean> = ref(false)
  // Whether a backend that reports ant_count has been heard from at all. Gates the
  // fault below so an older backend, which never sends the field, cannot raise an
  // alarm it has no way to describe.
  const readerStatusSeen: Ref<boolean> = ref(false)
  // Thermal throttle: 0 normal, 1 reader rest x2, 2 x4 (absent on older backends).
  const thermalLevel: Ref<number> = ref(0)

  // Mirrors the firmware's front-panel LED predicate exactly: the unit is faulted
  // whenever it is not the case that the reader answers AND has an antenna. Note
  // this includes ant_count === -1 ("never successfully probed"), which is the most
  // common real failure — the detection threw because the reader never replied. An
  // earlier version only tested for a confirmed 0 and therefore stayed silent in
  // precisely that case.
  const readerFault = computed(
    () => readerStatusSeen.value && !(readerConnected.value && antCount.value > 0),
  )

  // What to tell the operator, narrowed to what is actually known.
  const readerFaultMessage = computed(() => {
    if (!readerConnected.value) return 'The reader is not responding. The unit is not measuring.'
    if (antCount.value === 0)
      return 'No antennas detected. The unit is not measuring — check the antenna cabling.'
    return 'Antenna state unknown: detection has not completed. The unit is not measuring.'
  })
  const firmwareVersion: Ref<string> = ref('')
  const modbusContract: Ref<number | null> = ref(null)
  const showSideBar = ref(false)
  const notifications: Ref<Notification[]> = ref([])
  let _notifId = 0

  // Toasts stay short on screen: a repeated message refreshes the one already shown instead of
  // stacking (placing several sensors in a row), success fades sooner, and at most 3 are visible.
  const TOAST_SUCCESS_MS = 2500
  const TOAST_OTHER_MS = 5000
  const TOAST_MAX_VISIBLE = 3
  const toastTimers = new Map<number, ReturnType<typeof setTimeout>>()

  function scheduleDismiss(id: number, type: NotificationType): void {
    clearTimeout(toastTimers.get(id))
    toastTimers.set(id, setTimeout(() => dismissNotification(id), type === 'success' ? TOAST_SUCCESS_MS : TOAST_OTHER_MS))
  }

  function notify(message: string, type: NotificationType = 'error'): void {
    const same = notifications.value.find(n => n.message === message && n.type === type)
    if (same) {
      scheduleDismiss(same.id, type)
      return
    }
    const id = ++_notifId
    notifications.value.push({ id, message, type })
    while (notifications.value.length > TOAST_MAX_VISIBLE) dismissNotification(notifications.value[0].id)
    scheduleDismiss(id, type)
  }

  function dismissNotification(id: number): void {
    clearTimeout(toastTimers.get(id))
    toastTimers.delete(id)
    const idx = notifications.value.findIndex(n => n.id === id)
    if (idx !== -1) notifications.value.splice(idx, 1)
  }

  // Getters
  const getFirmwareVersion = computed(() => firmwareVersion.value)
  const getModbusContract = computed(() => modbusContract.value)
  const getAvailableLabels = computed(() => availableLabels.value)
  const getAvailableSensors = computed(() => availableSensors.value)
  const getDiscoveryModeOn = computed(() => discoveryModeOn.value)
  const getNormalModeOn = computed(() => normalModeOn.value)
  const getAppModeIsSwitchgear = computed(() => appModeIsSwitchgear.value)
  const getSystemData = computed(() => systeamData.value)
  const getTimersData = computed(() => timersData.value)
  const getOosHoldData = computed(() => oosHoldData.value)
  const getReaderConfigData = computed(() => readerConfigData.value)
  const getModbusTable = computed(() => modbusTable.value)
  const getAntennaGroups = computed(() => antennaGroups.value)
  const getFastDetectionActive = computed(() => fastDetectionActive.value)
  const getFastDetectionRemainingS = computed(() => fastDetectionRemainingS.value)
  const getInstallActive = computed(() => installActive.value)
  const getInstallRemainingS = computed(() => installRemainingS.value)
  const getMeasureNextAt = computed(() => measureNextAt.value)
  const getMeasurePeriodS = computed(() => measurePeriodS.value)
  const getRelays = computed(() => relays.value)
  const getConfiguredSensors = computed(() => availableSensors.value.filter(sensor => !!sensor.config.equipment))
  const getAvailableAlarms = computed(() => availableAlarms.value)
  const getConfiguredAlarms = computed(() => availableAlarms.value.filter(alarm => !!alarm.alarm_type))

  async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
    const res = await fetch(path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
    if (!res.ok) {
      let detail = ''
      try {
        const body = await res.json()
        detail = body.error ?? body.message ?? ''
      } catch { /* body not JSON */ }
      const message = detail
        ? `[${res.status}] ${detail} — ${path}`
        : `[${res.status}] Error at ${path}`
      notify(message)
      throw new Error(message)
    }
    return res.json()
  }

  function startMonitoring(): void {
    if (monitoring) return
    monitoring = true
    openEventSource()
  }

  function openEventSource(): void {
    if (eventSource) return
    loadFirmwareVersion().catch(() => {})
    loadMode().catch(() => {})
    eventSource = new EventSource('/api/events')
    eventSource.onopen = () => {
      connected.value = true
      // Avisamos solo en una RE-conexión (tras un corte), no en la primera apertura:
      // así el usuario sabe que el servicio volvió tras reiniciarlo.
      if (everConnected) notify('Connection restored', 'success')
      everConnected = true
    }
    eventSource.onerror = () => {
      const wasConnected = connected.value
      connected.value = false
      // EventSource reports transient network interruptions through onerror while
      // remaining in CONNECTING and handling reconnection internally. Forcing a
      // reconnect in that state creates unnecessary reconnect cycles and may leave
      // configuration views disconnected. Only trigger a manual reconnect when the
      // connection has transitioned to CLOSED.
      if (eventSource?.readyState === EventSource.CLOSED) {
        // Avisamos el corte UNA sola vez (en la transición conectado→caído). Los
        // reinicios deliberados cierran el stream nosotros mismos (sin onerror), así
        // que este warning solo salta ante caídas inesperadas. "Connection restored"
        // (success) es su contraparte al reconectar.
        if (wasConnected) notify('Connection lost, trying to reconnect...', 'warning')
        scheduleReconnect()
      }
    }
    eventSource.addEventListener('sensor_data', (event) => {
      const raw: Array<{ epc_id: string; name?: string; avg_temp: number; std_dev: number; avg_rssi: number; n_readings: number; quality: number; temp_valid: boolean; timestamp: number }> = JSON.parse(event.data)
      const newestDeviceTs = raw.reduce((m, s) => Math.max(m, s.timestamp), 0)
      if (newestDeviceTs && measureNextAt.value) deviceSkewS = newestDeviceTs - (measureNextAt.value - measurePeriodS.value)
      const sensors: ISensorData[] = raw.map(s => {
        const quality = QUALITY_BY_INDEX[s.quality] ?? SensorQuality.OUT_OF_SERVICE
        const prevData = availableSensors.value.find(x => x.id === s.epc_id)?.data
        const n_readings = quality === SensorQuality.OUT_OF_SERVICE
          ? (prevData?.n_readings ?? s.n_readings)
          : s.n_readings
        // Every entry carries its cycle time, so a new reading needs a valid temperature too; age is anchored to the client clock, since the device clock may be skewed.
        const firstSight = !lastDeviceTimestamp.has(s.epc_id)
        const isNewReading = s.temp_valid && s.timestamp !== lastDeviceTimestamp.get(s.epc_id)
        if (isNewReading) lastDeviceTimestamp.set(s.epc_id, s.timestamp)
        const clientNow = Math.floor(Date.now() / 1000)
        // After a page load, date the reading from the last tick (device clock differences only) instead of "now".
        const timestamp = firstSight && isNewReading && measureNextAt.value
          ? Math.round(measureNextAt.value - measurePeriodS.value - (newestDeviceTs - s.timestamp))
          : isNewReading ? clientNow : (prevData?.timestamp ?? clientNow)
        return {
          id: s.epc_id,
          EPC: s.name ?? s.epc_id,  // decoded 4-char name from backend; hex fallback
          avg_temp: s.avg_temp,
          temp: s.avg_temp,
          std_dev: s.std_dev,
          rssi: s.avg_rssi,
          n_readings,
          quality,
          timestamp,
          elapsed_time: 0,
          config: availableSensors.value.find(x => x.id === s.epc_id)?.config ?? { equipment: 0, location: 0, position: 0 },
        }
      })
      updateSensorsData(sensors)
      connected.value = true
    })
    eventSource.addEventListener('alarm_data', (event) => {
      const raw: Array<{ slot: number; is_alarmed: boolean }> = JSON.parse(event.data)
      const alarms: IAlarmData[] = raw.map(a => ({ id: a.slot, state: a.is_alarmed, sensors: [] }))
      updateAlarmsData(alarms)
      connected.value = true
    })
    eventSource.addEventListener('antenna_groups', (event) => {
      // Switchgear (Auto) only: grupo EPC activo por antena. Pushed en cada
      // tick del SSE (~1s), así se ve solo apenas se fija el grupo, sin
      // depender de un refresh manual de la página.
      antennaGroups.value = JSON.parse(event.data)
    })
    eventSource.addEventListener('measure', (event) => {
      const data: { period_ms: number; next_in_ms: number } = JSON.parse(event.data)
      measurePeriodS.value = data.period_ms / 1000
      measureNextAt.value = Date.now() / 1000 + data.next_in_ms / 1000
    })
    eventSource.addEventListener('fast_detection', (event) => {
      const data: { active: boolean; remaining_s: number } = JSON.parse(event.data)
      fastDetectionActive.value = data.active
      fastDetectionRemainingS.value = data.remaining_s
    })
    eventSource.addEventListener('mode', (event) => {
      // Device-wide: a discovery started from another client shows here too.
      const data: { mode: 'DISCOVERY' | 'MANUAL'; app_mode: 'normal' | 'switchgear' } = JSON.parse(event.data)
      discoveryModeOn.value = data.mode === 'DISCOVERY'
      normalModeOn.value = data.mode !== 'DISCOVERY'
      appModeIsSwitchgear.value = data.app_mode === 'switchgear'
    })
    eventSource.addEventListener('install_mode', (event) => {
      const data: { active: boolean; remaining_s: number } = JSON.parse(event.data)
      installActive.value = data.active
      installRemainingS.value = data.remaining_s
    })
    eventSource.addEventListener('relays', (event) => {
      const raw: Record<RelayKey, { state: IRelayStatus['state']; changed_at: number }> = JSON.parse(event.data)
      const clientNow = Math.floor(Date.now() / 1000)
      const keys: RelayKey[] = ['relay_1', 'relay_2', 'system']
      for (const key of keys) {
        const r = raw[key]
        if (!r) continue
        const prev = relays.value[key]
        if (r.state === prev.state && (prev.since || r.state === 'unknown')) continue
        // A change seen live is dated by the client clock; on first sight, shift the device timestamp by the skew.
        const since = r.state === 'unknown' || !r.changed_at ? 0
          : prev.state !== 'unknown' ? clientNow
          : Math.min(clientNow, Math.round(r.changed_at - deviceSkewS))
        relays.value[key] = { state: r.state, since }
      }
    })
    eventSource.addEventListener('reader_temp', (event) => {
      const data = JSON.parse(event.data)
      boardTemp.value = data.temperature_c
      // Absent on older backends: keep -1 ("unknown") rather than coercing to 0, and
      // only arm the fault indication once the field has actually been seen.
      if (data.ant_count !== undefined) {
        antCount.value = data.ant_count
        readerStatusSeen.value = true
      }
      readerConnected.value = data.connected === true
      thermalLevel.value = data.thermal_level ?? 0
      connected.value = true
    })
  }

  function scheduleReconnect(): void {
    if (!monitoring || reconnectTimer) return
    eventSource?.close()
    eventSource = null
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null
      if (monitoring) openEventSource()
    }, RECONNECT_DELAY_MS)
  }

  // Reconexión ACTIVA tras reiniciar el servicio. No esperamos a que el EventSource
  // detecte la recuperación (su retry/onerror es poco fiable detrás del proxy y a veces
  // queda colgado sin volver): cerramos el stream y sondeamos /api/ping hasta que el
  // backend responda, recién ahí reabrimos el SSE. `initialDelayMs` deja pasar la ventana
  // de reinicio (el backend responde OK ~2s ANTES de caerse, ver routes_actions.cpp) para
  // no reconectar contra la instancia que está por morir.
  async function reconnectAfterRestart(initialDelayMs = 3000): Promise<void> {
    monitoring = true
    if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null }
    eventSource?.close()
    eventSource = null
    connected.value = false

    await new Promise(r => setTimeout(r, initialDelayMs))
    const deadline = Date.now() + 60_000
    while (Date.now() < deadline) {
      try {
        const res = await fetch('/api/ping', { cache: 'no-store' })
        if (res.ok) {
          // Backend de nuevo en pie: refrescamos estado y reabrimos el stream.
          await Promise.all([loadMode().catch(() => {}), loadSensors().catch(() => {})])
          openEventSource()  // onopen disparará el aviso "Connection restored"
          return
        }
      } catch { /* backend todavía caído: seguimos sondeando */ }
      await new Promise(r => setTimeout(r, 1500))
    }
    notify('Could not reconnect after restart, please reload the page (F5)', 'error')
  }

  function stopMonitoring(): void {
    monitoring = false
    if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null }
    eventSource?.close()
    eventSource = null
    connected.value = false
  }

  // Sensors watched by an alarm: same equipment+location as one of its fields (the backend's rule).
  const fieldKey = (equipment: number | undefined, location: number | undefined) => `${equipment}-${location}`
  function sensorsOf(fields: IAlarmField[]): ISensor[] {
    const keys = new Set(fields.map(f => fieldKey(f.equipment, f.location)))
    return availableSensors.value.filter(s => keys.has(fieldKey(s.config.equipment, s.config.location)))
  }

  // loadSensors() replaces the sensor objects, so alarms re-resolve theirs instead of keeping stale references.
  function relinkAlarmSensors(): void {
    availableAlarms.value.forEach(alarm => {
      alarm._sensors = sensorsOf(alarm.fields)
      alarm.sensors = alarm._sensors.map(s => s.id)
    })
  }

  function updateAlarmsData(data: IAlarmData[]) {
    // The backend reports is_alarmed per slot only: a sensor is alarmed if any active alarm watches its location.
    const activeKeys = new Set<string>()
    getConfiguredAlarms.value.forEach(alarm => {
      const status = data.find(item => item.id === alarm.id)
      alarm.status = status || undefined
      if (status?.state) alarm.fields.forEach(f => activeKeys.add(fieldKey(f.equipment, f.location)))
    })
    availableSensors.value.forEach(sensor => {
      const alarmed = activeKeys.has(fieldKey(sensor.config.equipment, sensor.config.location))
      if (sensor.alarmed !== alarmed) sensor.alarmed = alarmed
    })
  }

  function updateSensorsData(data: ISensorData[]) {
    const availableSensorsIds = availableSensors.value.map((item: ISensor) => item.id)

    data.forEach((item: ISensorData) => {
      item.avg_temp = parseFloat(item.avg_temp.toFixed(1))
      item.std_dev = parseFloat(item.std_dev.toFixed(1))
      item.rssi = Math.round(item.rssi)

      if (!availableSensorsIds.includes(item.id)) {
        addNewSensor({
          id: item.id,
          EPC: item.EPC,
          config: item.config,
          data: item,
        })
      } else {
        updateSensorData(item)
      }
    })
  }

  async function loadLabels(): Promise<void> {
    availableLabels.value = await apiFetch<ILabelData>('/api/config/labels')
  }

  async function updateLabels(data: ILabelData): Promise<void> {
    await apiFetch('/api/config/labels', { method: 'POST', body: JSON.stringify(data) })
    availableLabels.value = data
    notify('Labels saved', 'success')
  }

  function getLabelName(type: LabelType, index: number | undefined) {
    if (!getAvailableLabels.value[type]) return 'Not found'
    return index
      ? getAvailableLabels.value[type][index] || 'Not found'
      : 'Not found'
  }

  async function loadSensors(): Promise<void> {
    // Backend devuelve solo sensores configurados; los descubiertos vía SSE no existen en el backend.
    // Hacer merge para no perder los sensores sin configurar que viven solo en memoria.
    const raw = await apiFetch<Array<{ epc_id: string; name?: string; slot: number; config: ISensorConfig }>>('/api/config/sensors')
    const fromBackend = raw.map(s => ({ id: s.epc_id, EPC: s.name ?? s.epc_id, slot: s.slot, config: s.config }))
    const backendIds = new Set(fromBackend.map(s => s.id))
    const unconfigured = availableSensors.value.filter(s => !backendIds.has(s.id) && !s.config.equipment)
    availableSensors.value = [
      ...fromBackend.map(bs => {
        const existing = availableSensors.value.find(s => s.id === bs.id)
        // El slot va en el merge: un sensor descubierto por SSE y configurado después ya
        // está en la lista y entraría por esta rama sin slot.
        return existing ? { ...existing, slot: bs.slot, config: bs.config } : bs
      }),
      ...unconfigured,
    ]
    relinkAlarmSensors()
  }

  async function updateSensors(data: ISensor[]): Promise<void> {
    // No bulk POST: one request per sensor; reload even after a partial failure.
    try {
      for (const sensor of data) {
        await apiFetch('/api/config/sensors', {
          method: 'POST',
          body: JSON.stringify({ epc_id: sensor.id, config: sensor.config }),
        })
      }
      notify(data.length === 1 ? 'Sensor saved' : `${data.length} sensors saved`, 'success')
    } finally {
      await loadSensors()
    }
  }

  async function updateSensor(data: ISensor): Promise<void> {
    await apiFetch('/api/config/sensors', {
      method: 'POST',
      body: JSON.stringify({ epc_id: data.id, config: data.config }),
    })
    await loadSensors()
    notify('Sensor saved', 'success')
  }

  async function deleteSensor(id: string): Promise<void> {
    await apiFetch(`/api/config/sensors/${id}`, { method: 'DELETE' })
    await loadSensors()
    notify('Sensor deleted', 'success')
  }

  async function deleteAllSensors(): Promise<void> {
    await apiFetch('/api/config/sensors', { method: 'DELETE' })
    await loadSensors()
    notify('All configured sensors deleted', 'success')
  }

  function addNewSensor(newSensor: ISensor): void {
    availableSensors.value.push(newSensor)
  }

  function updateSensorData(sensorData: ISensorData): void {
    const idx = availableSensors.value.findIndex((sensor) => sensor.id === sensorData.id)
    if (idx === -1) return
    // Mutar in-place (no reemplazar el objeto): así las referencias compartidas
    // —p.ej. alarm._sensors, que apunta a los mismos sensores— ven el nuevo data.
    // Si se reemplaza el objeto, las tarjetas min/max temp de Overview.vue quedan stale.
    availableSensors.value[idx].data = sensorData
  }

  // Renumera los slots Modbus de todos los sensores por punto de medición (equipment,
  // location, position) y cierra los huecos. Pensado para correrse una vez después de
  // instalar: cambia la dirección Modbus de los sensores, así que la vista confirma antes.
  async function reorderSensorSlots(): Promise<number> {
    const res = await apiFetch<{ reordered: number }>('/api/config/sensors/slots/reorder', { method: 'POST' })
    await loadSensors()
    return res.reordered
  }

  async function clearUnconfiguredSensors(): Promise<void> {
    await apiFetch('/api/action/sensors/clear', { method: 'POST' })
    availableSensors.value = availableSensors.value.filter(s => !!s.config.equipment)
    await loadSensors()
    notify('Unconfigured sensors cleared', 'success')
  }

  async function loadAlarms(): Promise<void> {
    // Backend: [{ slot, config: { active, name, set_point, type(str), relay(str), field_pairs } }]
    const raw = await apiFetch<Array<{
      slot: number
      config: {
        active: boolean
        name: string
        set_point: number
        reset_point: number
        type: string
        relay: string
        field_pairs: Array<{ location: number; equipment: number }>
      }
    }>>('/api/config/alarms')

    availableAlarms.value = raw.map(a => {
      const fields = a.config.field_pairs.map(fp => ({ location: fp.location, equipment: fp.equipment }))
      const _sensors = sensorsOf(fields)
      return {
        id: a.slot,
        name: a.config.name,
        set_point: a.config.set_point,
        reset_point: a.config.reset_point,
        alarm_type: ALARM_TYPE_TO_INDEX[a.config.type] ?? 0,
        relay_flag: RELAY_TO_INDEX[a.config.relay] ?? 0,
        fields,
        sensors: _sensors.map(s => s.id),
        _sensors,
      } as IAlarm
    })
  }

  async function putAlarm(slot: number, data: IAlarm): Promise<void> {
    await apiFetch(`/api/config/alarms/${slot}`, {
      method: 'PUT',
      body: JSON.stringify({
        active: !!data.alarm_type,
        name: data.name,
        set_point: data.set_point,
        reset_point: data.reset_point,
        type: ALARM_INDEX_TO_TYPE[data.alarm_type] ?? 'unknown',
        relay: RELAY_INDEX_TO_STR[data.relay_flag] ?? 'none',
        field_pairs: data.fields.map(f => ({ location: f.location, equipment: f.equipment })),
      }),
    })
  }

  async function updateAlarm(slot: number, data: IAlarm): Promise<void> {
    await putAlarm(slot, data)
    // backend = fuente de verdad: re-leemos para reflejar lo realmente persistido
    await loadAlarms()
    notify('Alarm saved', 'success')
  }

  // Installation preset: slots 0..N-1 get the preset, every other used slot is cleared.
  async function applyAlarmPreset(alarms: PresetAlarm[]): Promise<void> {
    const leftovers = availableAlarms.value.filter(a => a.id >= alarms.length && (a.name || a.fields.length))
    try {
      for (let slot = 0; slot < alarms.length; slot++) {
        const a = alarms[slot]
        await putAlarm(slot, {
          id: slot, name: a.name, alarm_type: a.alarm_type, set_point: a.set_point, reset_point: 0, relay_flag: 0,
          fields: [{ equipment: a.equipment, location: a.location }], sensors: [], _sensors: [],
        })
      }
      for (const a of leftovers) await apiFetch(`/api/config/alarms/${a.id}`, { method: 'DELETE' })
      notify(`Preset applied: ${alarms.length} alarms`, 'success')
    } finally {
      await loadAlarms()
    }
  }

  async function resetAlarm(slot: number): Promise<void> {
    await apiFetch(`/api/config/alarms/${slot}`, { method: 'DELETE' })
    await loadAlarms()
    notify('Alarm deleted', 'success')
  }

  // No bulk endpoint: clears every slot that holds a name or locations, one request each.
  async function deleteAllAlarms(): Promise<void> {
    const slots = availableAlarms.value.filter(a => a.name || a.fields.length).map(a => a.id)
    try {
      for (const slot of slots) await apiFetch(`/api/config/alarms/${slot}`, { method: 'DELETE' })
      notify(`${slots.length} alarm(s) deleted`, 'success')
    } finally {
      await loadAlarms()  // show what the device really holds, even after a partial failure
    }
  }

  async function loadSystemData(): Promise<void> {
    const [systemRes, modbusRes] = await Promise.all([
      apiFetch<{ serial_num: string }>('/api/config/system'),
      apiFetch<{ address: number; baud_rate: number; parity: number; stop_bits: number }>('/api/config/modbus'),
    ])
    systeamData.value = {
      serial_num: Number(systemRes.serial_num),
      modbus_address: modbusRes.address,
      baud_rate: modbusRes.baud_rate,
      bit_parity: PARITY_CHAR_TO_INDEX[String.fromCharCode(modbusRes.parity)] ?? 0,
    }
  }

  // Settings de admin (solo serial / password). Devuelve serial_updated porque el
  // guardado es admin-gated: con password incorrecto el serial no se actualiza.
  // Los timers ya no viven acá (ver updateTimersData).
  async function updateSystemData(data: ISystem): Promise<{ serial_updated: boolean }> {
    const systemRes = await apiFetch<{ status: string; serial_updated: boolean }>('/api/config/system', {
      method: 'POST',
      body: JSON.stringify({
        serial_num: String(data.serial_num),
        ...(data.password ? { password: data.password } : {}),
      }),
    })
    await loadSystemData()
    return { serial_updated: systemRes.serial_updated }
  }

  // Inventory timers (/api/config/timers, admin-gated; `updated` is false on a wrong password).
  async function loadTimersData(): Promise<void> {
    const res = await apiFetch<ITimers>('/api/config/timers')
    timersData.value = {
      t_reader_on: res.t_reader_on,
      t_reader_off: res.t_reader_off,
      measure_period_s: res.measure_period_s,
    }
  }

  async function updateTimersData(data: ITimers): Promise<{ updated: boolean }> {
    const res = await apiFetch<{ status: string; updated: boolean }>('/api/config/timers', {
      method: 'POST',
      body: JSON.stringify({
        t_reader_on: data.t_reader_on,
        t_reader_off: data.t_reader_off,
        measure_period_s: data.measure_period_s,
        ...(data.password ? { password: data.password } : {}),
      }),
    })
    await loadTimersData()
    return { updated: res.updated }
  }

  // Out-of-service alarm hold (/api/config/oos_hold, no password; 400 if the timeout is below the measure period).
  async function loadOosHoldData(): Promise<void> {
    const res = await apiFetch<IOosHold>('/api/config/oos_hold')
    oosHoldData.value = { oos_hold_latched: res.oos_hold_latched ?? true, oos_hold_s: res.oos_hold_s }
  }

  async function updateOosHoldData(data: IOosHold): Promise<void> {
    await apiFetch('/api/config/oos_hold', {
      method: 'POST',
      body: JSON.stringify({ oos_hold_latched: data.oos_hold_latched, oos_hold_s: data.oos_hold_s }),
    })
    await loadOosHoldData()
  }

  // Settings de Modbus (address / baud rate / parity). No requiere modo admin.
  async function updateModbusData(data: ISystem): Promise<void> {
    await apiFetch('/api/config/modbus', {
      method: 'POST',
      body: JSON.stringify({
        address: data.modbus_address,
        baud_rate: data.baud_rate,
        parity: (PARITY_INDEX_TO_CHAR[data.bit_parity] ?? 'N').charCodeAt(0),
        stop_bits: data.bit_parity === 0 ? 2 : 1,
      }),
    })
    await loadSystemData()
  }

  async function loadReaderConfigData(): Promise<void> {
    readerConfigData.value = await apiFetch<IReaderConfig>('/api/config/reader')
  }

  async function updateReaderConfigData(data: IReaderConfig): Promise<{ advanced_updated: boolean }> {
    const result = await apiFetch<{ status: string; advanced_updated: boolean }>('/api/config/reader', { method: 'POST', body: JSON.stringify(data) })
    await loadReaderConfigData()
    // Success is notified by the view: in admin mode the save can fail
    // (advanced_updated=false on wrong password).
    return result
  }

  // Read power only (cdBm), no password; mutated in place so the views' unsaved edits of other fields survive.
  async function updateReadPower(cdbm: number): Promise<void> {
    await apiFetch('/api/config/reader/read_pwr', { method: 'POST', body: JSON.stringify({ read_pwr: cdbm }) })
    readerConfigData.value.read_pwr = cdbm
  }

  // Restores the reader configuration to factory defaults. Admin-gated: a wrong or
  // missing password returns 403, which apiFetch surfaces as a thrown error (the
  // view catches it and nothing is reloaded). On success the reset config is reloaded.
  async function resetReaderConfigToFactory(password: string): Promise<void> {
    await apiFetch('/api/action/reader/factory_reset', { method: 'POST', body: JSON.stringify({ password }) })
    await loadReaderConfigData()
  }

  async function loadModbusTable(): Promise<void> {
    modbusTable.value = await apiFetch<Array<IModbusTableEntry>>('/api/data/modbus_table')
  }

  async function loadAntennaGroups(): Promise<void> {
    antennaGroups.value = await apiFetch<Array<IAntennaGroup>>('/api/data/antenna_groups')
  }

  // DISCOVERY and MANUAL ("Normal") are the two mutually exclusive backend modes,
  // so each toggle keeps both mirror flags in sync. This avoids chaining a second
  // backend call (discovery/stop == normal_mode/start on the backend), which would
  // otherwise publish the config-updated event twice.
  async function startDiscoveryMode(): Promise<void> {
    await apiFetch('/api/action/discovery/start', { method: 'POST' })
    discoveryModeOn.value = true
    normalModeOn.value = false
  }

  async function stopDiscoveryMode(): Promise<void> {
    await apiFetch('/api/action/discovery/stop', { method: 'POST' })
    discoveryModeOn.value = false
    normalModeOn.value = true
  }

  async function startNormalMode(): Promise<void> {
    await apiFetch('/api/action/normal_mode/start', { method: 'POST' })
    normalModeOn.value = true
  }

  async function stopNormalMode(): Promise<void> {
    // El backend no expone /api/action/normal_mode/stop: MANUAL es el modo de
    // reposo y no se "apaga". Solo se actualiza el estado local.
    normalModeOn.value = false
  }

  async function startFastDetection(): Promise<void> {
    // Switchgear (Auto) only: aggressive inventory timing for 3 minutes so the
    // group voting converges in seconds. Self-expiring on the backend (never
    // persisted), so it cannot be left enabled by accident. The countdown state
    // arrives via the 'fast_detection' SSE event; we optimistically flip the
    // flag so the button reacts before the next tick.
    await apiFetch('/api/action/fast_detection/start', { method: 'POST' })
    fastDetectionActive.value = true
  }

  async function stopFastDetection(): Promise<void> {
    await apiFetch('/api/action/fast_detection/stop', { method: 'POST' })
    fastDetectionActive.value = false
    fastDetectionRemainingS.value = 0
  }

  // Installation mode: measuring, alarms and Modbus pause while it runs. Polling
  // loadInstallStats() is what keeps it alive; it ends 6 min after the last poll.
  async function startInstallMode(): Promise<void> {
    await apiFetch('/api/action/install/start', { method: 'POST' })
    installActive.value = true
  }

  async function stopInstallMode(): Promise<void> {
    await apiFetch('/api/action/install/stop', { method: 'POST' })
    installActive.value = false
    installRemainingS.value = 0
  }

  async function resetInstallStats(): Promise<void> {
    await apiFetch('/api/action/install/reset', { method: 'POST' })
  }

  async function loadInstallStats(): Promise<IInstallStatus> {
    const status = await apiFetch<IInstallStatus>('/api/data/install')
    installActive.value = status.active
    installRemainingS.value = status.remaining_s
    return status
  }

  async function lockAntennaGroup(antenna: number, group: string): Promise<void> {
    // Manually lock a group as the antenna's active group right now, instead of
    // waiting for the voting window to close. Plain shortcut: the next voting
    // window can still override it. The updated group arrives via the
    // 'antenna_groups' SSE event on the next tick.
    await apiFetch('/api/action/antenna_group/lock', {
      method: 'POST',
      body: JSON.stringify({ antenna, group }),
    })
  }

  async function loadMode(): Promise<void> {
    // Poll inicial del modo operativo para no depender del primer tick SSE (hasta 5s).
    // El backend solo tiene dos modos alcanzables: DISCOVERY y MANUAL. Lo que el front
    // llama "Normal" ES el MANUAL del backend (normal_mode/start == discovery/stop).
    // `app_mode` es un eje ortogonal (instalación normal vs. switchgear), no un tercer
    // modo: convive con DISCOVERY o MANUAL en vez de reemplazarlos.
    const data = await apiFetch<{ mode: 'DISCOVERY' | 'MANUAL'; app_mode: 'normal' | 'switchgear' }>('/api/data/mode')
    const isDiscovery = data.mode === 'DISCOVERY'
    discoveryModeOn.value = isDiscovery
    normalModeOn.value = !isDiscovery
    appModeIsSwitchgear.value = data.app_mode === 'switchgear'
  }

  async function setAppMode(switchgear: boolean, password: string): Promise<void> {
    // Backend: POST /api/action/app_mode {mode, password}. Persiste inmediatamente
    // (no hay distinción modo-en-vivo/modo-de-arranque como en discovery/normal),
    // así que no requiere un botón de guardado aparte. Admin-gated como
    // service_restart: fetch propio (no apiFetch) para distinguir el 403 de
    // password incorrecto y dar un mensaje a medida.
    const res = await fetch('/api/action/app_mode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: switchgear ? 'switchgear' : 'normal', password }),
    })
    if (res.status === 403) {
      notify('Wrong password: installation mode was not changed', 'error')
      throw new Error('unauthorized')
    }
    if (!res.ok) {
      notify(`[${res.status}] Could not change installation mode`, 'error')
      throw new Error('set app mode failed')
    }
    appModeIsSwitchgear.value = switchgear
  }

  async function restartService(password: string): Promise<void> {
    // Endpoint propio (no usa apiFetch) para distinguir el 403 de password
    // incorrecto y dar mensajes a medida. Backend: POST con body { password },
    // responde 200 {status:"ok"} y reinicia el servicio ~1s después vía systemd.
    const res = await fetch('/api/action/system/service_restart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (res.status === 403) {
      notify('Wrong password: service was not restarted', 'error')
      throw new Error('unauthorized')
    }
    if (!res.ok) {
      notify(`[${res.status}] Could not restart service`, 'error')
      throw new Error('restart failed')
    }
    // El backend responde OK y reinicia el servicio ~2s después: la conexión SSE muere.
    // Disparamos la reconexión ACTIVA (fire-and-forget) para recuperar los datos sin que
    // el usuario tenga que apretar F5. Al volver, openEventSource() dispara "Connection
    // restored". No await: la vista no debe quedar bloqueada esperando la reconexión.
    notify('Service is restarting, reconnecting automatically...', 'warning')
    void reconnectAfterRestart()
  }

  async function detectAntennas(): Promise<{ ant_count: number; ant_ports: number[] }> {
    // Dispara una detección de antenas en el reader y devuelve los puertos vivos.
    // Backend: POST /api/action/reader/detect_antennas → { ant_count, ant_ports:int[] }.
    // No requiere password (a diferencia de service_restart). Si el reader no responde,
    // el backend devuelve 503 y apiFetch ya notifica el error.
    const result = await apiFetch<{ ant_count: number; ant_ports: number[] }>(
      '/api/action/reader/detect_antennas',
      { method: 'POST' },
    )
    // Reflect the result right away instead of waiting for the next SSE tick, so the
    // banner clears (or appears) on the same click that triggered the detection.
    antCount.value = result.ant_count
    return result
  }

  async function setWifiSessionTimeout(minutes: number): Promise<void> {
    // Backend: POST /api/action/wifi/session { minutes }. Reinicia desde ahora la
    // cuenta regresiva que apaga el AP WiFi. Es de sesión: no se persiste, al
    // reiniciar el servicio wifi vuelve al default. 503 = build sin servicio wifi
    // (PC/stubs); apiFetch ya notifica el error.
    await apiFetch('/api/action/wifi/session', {
      method: 'POST',
      body: JSON.stringify({ minutes }),
    })
  }

  async function loadFirmwareVersion(): Promise<void> {
    // modbus_contract is absent on firmware older than 2.10.0.
    const data = await apiFetch<{ version: string; modbus_contract?: number }>('/api/system/version')
    firmwareVersion.value = data.version
    modbusContract.value = data.modbus_contract ?? null
  }

  // Validates a log download (password, service, range) before the native form post that
  // saves it to disk. Aborts as soon as headers arrive: only the status matters here.
  async function checkLogDownload(service: string, severity: string, rangeS: number, password: string): Promise<boolean> {
    const controller = new AbortController()
    try {
      const res = await fetch('/api/admin/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service, severity, range_s: rangeS, password }),
        signal: controller.signal,
      })
      if (res.status === 403) {
        notify('Wrong password: logs were not downloaded', 'error')
        return false
      }
      if (!res.ok) {
        notify(`[${res.status}] Could not download logs for "${service}"`, 'error')
        return false
      }
      return true
    } catch {
      notify('Could not reach the device to download logs', 'error')
      return false
    } finally {
      controller.abort()
    }
  }

  // Set the runtime (session-only) log level of a service ('fdx-hs' | 'fdx-api').
  // Not persisted: a service restart restores the level from its env/defaults.
  // Returns true on success; notifies and returns false on 403/other errors.
  async function setLogLevel(service: string, level: string, password: string, module = 'all'): Promise<boolean> {
    const res = await fetch('/api/admin/log-level', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ service, level, module, password }),
    })
    if (res.status === 403) {
      notify('Wrong password: log level was not changed', 'error')
      return false
    }
    if (!res.ok) {
      notify(`[${res.status}] Could not set log level for "${service}"`, 'error')
      return false
    }
    return true
  }

  // Live, merged tail of every service log (POST /api/admin/logs/stream). Streams
  // chunked text/plain with fetch's ReadableStream — not EventSource — so the admin
  // password travels in the body. Complete lines are handed to `onLines` as they
  // arrive; a trailing partial line is buffered until its newline shows up. The
  // stream is long-lived and ends when `signal` is aborted (the caller aborts on
  // Stop / when leaving the view), which tears down the server-side connection.
  async function streamLogTail(
    severity: string,
    password: string,
    signal: AbortSignal,
    onLines: (lines: string[]) => void,
  ): Promise<void> {
    const res = await fetch('/api/admin/logs/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ severity, password }),
      signal,
    })
    if (res.status === 403) {
      notify('Wrong password: live tail not started', 'error')
      throw new Error('unauthorized')
    }
    if (!res.ok || !res.body) {
      notify(`[${res.status}] Could not start live tail`, 'error')
      throw new Error('log tail failed')
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        // Emit only whole lines; keep the tail after the last newline for next read.
        const nl = buf.lastIndexOf('\n')
        if (nl === -1) continue
        const complete = buf.slice(0, nl)
        buf = buf.slice(nl + 1)
        onLines(complete.split('\n'))
      }
    } finally {
      reader.releaseLock()
    }
  }

  return {
    connected,
    boardTemp,
    antCount,
    readerConnected,
    thermalLevel,
    readerFault,
    readerFaultMessage,
    showSideBar,
    notifications,
    notify,
    dismissNotification,
    startMonitoring,
    stopMonitoring,
    getAvailableLabels,
    updateLabels,
    loadLabels,
    getLabelName,
    getAvailableSensors,
    loadSensors,
    updateSensor,
    updateSensors,
    deleteSensor,
    clearUnconfiguredSensors,
    reorderSensorSlots,
    getAvailableAlarms,
    getConfiguredAlarms,
    loadAlarms,
    updateAlarm,
    resetAlarm,
    getDiscoveryModeOn,
    getNormalModeOn: getNormalModeOn,
    startDiscoveryMode,
    stopDiscoveryMode,
    getAppModeIsSwitchgear,
    setAppMode,
    getSystemData,
    loadSystemData,
    updateSystemData,
    getTimersData,
    loadTimersData,
    updateTimersData,
    getOosHoldData,
    loadOosHoldData,
    updateOosHoldData,
    updateModbusData,
    getReaderConfigData,
    loadReaderConfigData,
    updateReaderConfigData,
    resetReaderConfigToFactory,
    updateReadPower,
    loadModbusTable,
    getModbusTable,
    loadAntennaGroups,
    getAntennaGroups,
    getFastDetectionActive,
    getFastDetectionRemainingS,
    startFastDetection,
    stopFastDetection,
    getInstallActive,
    getInstallRemainingS,
    getMeasureNextAt,
    getMeasurePeriodS,
    getRelays,
    startInstallMode,
    stopInstallMode,
    resetInstallStats,
    loadInstallStats,
    lockAntennaGroup,
    startNormalMode,
    stopNormalMode,
    restartService,
    detectAntennas,
    setWifiSessionTimeout,
    getConfiguredSensors,
    addNewSensor,
    updateSensorData,
    firmwareVersion,
    getFirmwareVersion,
    getModbusContract,
    loadFirmwareVersion,
    checkLogDownload,
    deleteAllSensors,
    deleteAllAlarms,
    applyAlarmPreset,
    setLogLevel,
    streamLogTail,
  }
},
{
  persist: {
    key: 'global',
    paths: ['showSideBar'],
    beforeRestore: (_ctx) => {},
    afterRestore: (_ctx) => {},
  }
})
