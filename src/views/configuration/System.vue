<script setup lang="ts">
  import { vLongPress } from '@/composables/longPress';
  import { ISystem, ITimers, IOosHold, ModbusBitParity, BaudRate, isValidInteger } from '@/commons';
  import { AlertIcon, LoadingIcon, RefreshIcon, SendIcon } from '@/components/icons';
  import { useGlobalStore } from '@/stores/global'
  import { storeToRefs } from 'pinia';
  import { Ref, computed, onMounted, onUnmounted, ref, watch } from 'vue'
  import { onBeforeRouteLeave } from 'vue-router';

  const globalStore = useGlobalStore()
  const editable: Ref<ISystem> = ref({} as ISystem)
  const editableTimers: Ref<ITimers> = ref({} as ITimers)
  const editableOosHold: Ref<IOosHold> = ref({} as IOosHold)
  const savingSystem = ref(false)
  const savingModbus = ref(false)
  const savingTimers = ref(false)
  const savingOosHold = ref(false)
  // Shared by the admin Saves and by Restart service; typed once in the Admin card.
  const adminPassword = ref('')
  const { getSystemData, getTimersData, getOosHoldData } = storeToRefs(globalStore)
  const adminMode = ref(false)
  const hasUnsavedChanges = ref(false)
  const serialUpdated: Ref<boolean | null> = ref(null)
  const timersUpdated: Ref<boolean | null> = ref(null)
  const restarting = ref(false)

  // Installation mode (normal vs. switchgear): admin-only, gated by its own
  // password field (changing it wrong could silently switch the reader's
  // processing behavior). Persists immediately on the backend, so there's no
  // separate save step — the toggle itself is the action.
  const { getAppModeIsSwitchgear } = storeToRefs(globalStore)
  const settingAppMode = ref(false)
  const appModePassword = ref('')

  const toggleAppMode = async () => {
    settingAppMode.value = true
    try {
      await globalStore.setAppMode(!getAppModeIsSwitchgear.value, appModePassword.value)
      globalStore.notify(
        `Installation mode set to ${getAppModeIsSwitchgear.value ? 'Auto' : 'Manual'}`,
        'success',
      )
      appModePassword.value = ''
    } catch {
      // El store ya notifica el error (password incorrecto u otro fallo).
    } finally {
      settingAppMode.value = false
    }
  }

  // Wi-Fi session: cuántos minutos sigue arriba el AP antes de apagarse solo.
  // Es de sesión (no se persiste): al reiniciar el equipo el servicio wifi vuelve
  // a su default de 60 min. No hay GET, así que el input arranca en ese default.
  const WIFI_SESSION_DEFAULT_MIN = 60
  const WIFI_SESSION_MIN = 1
  const WIFI_SESSION_MAX = 1440
  const wifiSessionMinutes = ref(WIFI_SESSION_DEFAULT_MIN)
  const settingWifiSession = ref(false)

  const validWifiSession = computed<boolean>(() =>
    isValidInteger(wifiSessionMinutes.value)
    && wifiSessionMinutes.value >= WIFI_SESSION_MIN
    && wifiSessionMinutes.value <= WIFI_SESSION_MAX)

  const applyWifiSession = async () => {
    settingWifiSession.value = true
    try {
      await globalStore.setWifiSessionTimeout(wifiSessionMinutes.value)
      const unit = wifiSessionMinutes.value === 1 ? 'minute' : 'minutes'
      globalStore.notify(`Wi-Fi session set to ${wifiSessionMinutes.value} ${unit}`, 'success')
    } catch {
      // El store ya notifica el error (503 sin servicio wifi, u otro fallo).
    } finally {
      settingWifiSession.value = false
    }
  }

  const restartService = async () => {
    if (!window.confirm('Are you sure? The app will disconnect for a few seconds while the service restarts.')) return
    restarting.value = true
    try {
      await globalStore.restartService(adminPassword.value)
    } catch {
      // El store ya notifica el error (password incorrecto u otro fallo).
    } finally {
      restarting.value = false
    }
  }

  watch(getSystemData, (newValue) => {
    editable.value = JSON.parse(JSON.stringify(newValue))
  }, { immediate: true })

  // Only the first load fills the form; afterwards it is reset on a successful save, so a failed one keeps the edits.
  watch(getTimersData, (newValue) => {
    if (editableTimers.value.t_reader_on === undefined)
      editableTimers.value = JSON.parse(JSON.stringify(newValue))
  }, { immediate: true })

  watch(getOosHoldData, (newValue) => {
    if (editableOosHold.value.oos_hold_latched === undefined)
      editableOosHold.value = { ...newValue }
  }, { immediate: true })

  // The password is a transient credential, so typing it must not count as an unsaved change.
  const withoutPassword = <T extends { password?: string }>(s: T): Omit<T, 'password'> => {
    const { password: _password, ...rest } = s
    return rest
  }

  const recomputeUnsaved = () => {
    const systemDirty =
      JSON.stringify(withoutPassword(editable.value)) !== JSON.stringify(withoutPassword(getSystemData.value))
    const timersDirty =
      JSON.stringify(withoutPassword(editableTimers.value)) !== JSON.stringify(withoutPassword(getTimersData.value))
    const oosHoldDirty = JSON.stringify(editableOosHold.value) !== JSON.stringify(getOosHoldData.value)
    hasUnsavedChanges.value = systemDirty || timersDirty || oosHoldDirty
  }

  watch(editable, recomputeUnsaved, { deep: true })
  watch(editableTimers, recomputeUnsaved, { deep: true })
  watch(editableOosHold, recomputeUnsaved, { deep: true })

  const saveSystem = () => {
    serialUpdated.value = null
    savingSystem.value = true
    globalStore.updateSystemData({ ...editable.value, password: adminPassword.value })
      .then(result => {
        serialUpdated.value = result.serial_updated
        if (!result.serial_updated) {
          globalStore.notify('Wrong password: serial number was not updated', 'error')
        } else {
          globalStore.notify('Serial number saved', 'success')
        }
      })
      .finally(() => savingSystem.value = false)
  }

  // A 400 from the backend constraints is notified by apiFetch.
  const saveTimers = () => {
    timersUpdated.value = null
    savingTimers.value = true
    globalStore.updateTimersData({ ...editableTimers.value, password: adminPassword.value })
      .then(result => {
        timersUpdated.value = result.updated
        if (!result.updated) {
          globalStore.notify('Wrong password: inventory timing was not saved', 'error')
        } else {
          editableTimers.value = { ...getTimersData.value }
          globalStore.notify('Inventory timing saved', 'success')
        }
      })
      .finally(() => savingTimers.value = false)
  }

  // Not admin-gated: available to every user.
  const saveOosHold = () => {
    savingOosHold.value = true
    globalStore.updateOosHoldData(editableOosHold.value)
      .then(() => {
        editableOosHold.value = { ...getOosHoldData.value }
        globalStore.notify('Out-of-service setting saved', 'success')
      })
      .catch(() => { /* apiFetch already notified the error */ })
      .finally(() => savingOosHold.value = false)
  }

  // Guardado de settings de Modbus (siempre disponible, no requiere admin).
  const saveModbus = () => {
    savingModbus.value = true
    globalStore.updateModbusData(editable.value)
      .then(() => globalStore.notify('Modbus configuration saved', 'success'))
      .finally(() => savingModbus.value = false)
  }

  const validDirModbus = (value: number): boolean => {
    if (!isValidInteger(value)) return false
    return value >= 1 && value <= 247
  }

  // El backend guarda el período en ms (rango 1000–3600000), pero lo editamos en
  // segundos para que sea más legible. Conversión ida/vuelta en este computed.
  const MIN_PERIOD_S = 1
  const MAX_PERIOD_S = 3600
  // UI ceiling for reader-on; well below the backend hard limit (10 s, tied to the
  // ZMQ socket timeout). 10 s of continuous irradiation is overkill and runs hot —
  // most tags are discovered within a second, so 5 s is already generous.
  const T_ON_MAX_MS = 5_000
  const T_OFF_MAX_MS = 60_000  // long rests keep the reader cool at hot sites
  // Lower bound (mirror of backend): t_on/t_off below this are not physically
  // meaningful and can leave the reader in a degenerate state.
  const T_READER_MIN_MS = 100
  const measurePeriodSec = computed<number>({
    get: () => editableTimers.value.measure_period_s ?? 120,
    set: (value) => { editableTimers.value.measure_period_s = Math.round(value) },
  })

  // Typing past the ceiling snaps back to T_ON_MAX_MS.
  const readerOnModel = computed<number>({
    get: () => editableTimers.value.t_reader_on,
    set: (value) => { editableTimers.value.t_reader_on = Math.min(value, T_ON_MAX_MS) },
  })

  const validMeasurePeriod = (sec: number): boolean => {
    if (!isValidInteger(sec)) return false
    return sec >= MIN_PERIOD_S && sec <= MAX_PERIOD_S
  }

  // OOS alarm hold: edited in minutes, stored in seconds (uint16 on the backend).
  const OOS_HOLD_MAX_S = 65_535
  const oosHoldMin = computed<number>({
    get: () => (editableOosHold.value.oos_hold_s ?? 1800) / 60,
    set: (value) => { editableOosHold.value.oos_hold_s = Math.round(value * 60) },
  })
  const OOS_HOLD_MODES = [
    { latched: true, label: 'Until it is back' },
    { latched: false, label: 'With a timeout' },
  ]
  const oosHoldLatched = computed<boolean>(() => editableOosHold.value.oos_hold_latched !== false)
  // Smallest whole minute that is not shorter than one measure period.
  const oosHoldMinMinutes = computed<number>(() => Math.max(1, Math.ceil((getTimersData.value.measure_period_s ?? 60) / 60)))
  // Latched mode (default) has no timeout, so the minutes field is not validated.
  const validOosHold = (sec: number): boolean =>
    oosHoldLatched.value
    || (isValidInteger(sec) && sec >= (getTimersData.value.measure_period_s ?? 1) && sec <= OOS_HOLD_MAX_S)

  // Mirror of the backend: in timeout mode the saved timeout must not be shorter than the measure period.
  const periodAboveOosTimeout = computed<boolean>(() =>
    getOosHoldData.value.oos_hold_latched === false
    && (editableTimers.value.measure_period_s ?? 0) > (getOosHoldData.value.oos_hold_s ?? Infinity))

  const validReaderOn = (ms: number): boolean => isValidInteger(ms) && ms >= T_READER_MIN_MS && ms <= T_ON_MAX_MS
  const validReaderOff = (ms: number): boolean => isValidInteger(ms) && ms >= T_READER_MIN_MS && ms <= T_OFF_MAX_MS

  // Constraint cruzada (espejo del backend): al menos un ciclo completo de inventario
  // por ventana de medición. El período está en segundos y t_on/t_off en ms.
  const measurePeriodMs = computed<number>(() => (editableTimers.value.measure_period_s ?? 0) * 1000)
  const crossConstraintOk = computed<boolean>(() =>
    measurePeriodMs.value >=
    (editableTimers.value.t_reader_on ?? 0) + (editableTimers.value.t_reader_off ?? 0))

  // Non-blocking recommendation (mirror of backend warn): a measure_period barely
  // above (t_on + t_off) risks fewer than two samples per window, producing false
  // "out of service" states. Recommend >= 1.5x (ideal 2x) the reader cycle. This is
  // a hint only — it never blocks saving.
  const readerCycleMs = computed<number>(() =>
    (editableTimers.value.t_reader_on ?? 0) + (editableTimers.value.t_reader_off ?? 0))
  const periodBelowRecommended = computed<boolean>(() =>
    crossConstraintOk.value &&
    readerCycleMs.value > 0 &&
    measurePeriodMs.value < 1.5 * readerCycleMs.value)

  const isSystemComplete = (): boolean => !!editable.value.serial_num && !!adminPassword.value

  const isTimersComplete = (): boolean => {
    const { t_reader_on, t_reader_off } = editableTimers.value
    return !!adminPassword.value
      && validReaderOn(t_reader_on)
      && validReaderOff(t_reader_off)
      && validMeasurePeriod(measurePeriodSec.value)
      && crossConstraintOk.value
      && !periodAboveOosTimeout.value
  }

  const isOosHoldComplete = (): boolean => validOosHold(editableOosHold.value.oos_hold_s)

  const isModbusComplete = (): boolean => {
    const { modbus_address, baud_rate, bit_parity } = editable.value
    return validDirModbus(modbus_address) && !!baud_rate && bit_parity !== undefined
  }

  const preventUnsaved = (e: any) => {
    if (!hasUnsavedChanges.value) return
    e.preventDefault()
    e.returnValue = ""
  }

  onBeforeRouteLeave((_to, _from, next) => {
    if (hasUnsavedChanges.value && !window.confirm('Leave without saving your system changes?')) {
      return
    }
    next()
  })

  onMounted(() => {
    window.addEventListener("beforeunload", preventUnsaved)
    globalStore.loadSystemData()
    globalStore.loadTimersData()
    globalStore.loadOosHoldData()
  })

  onUnmounted(() => {
    window.removeEventListener("beforeunload", preventUnsaved);
  })
</script>

<template>
  <section class="antialiased">
    <div class="mx-auto max-w-3xl space-y-4">
      <!-- Admin card: one password for every admin Save on this page, plus Restart service -->
      <div v-if="adminMode" class="card overflow-hidden py-4 px-4 md:px-6">
        <div class="mb-3">
          <h2 class="text-base font-semibold">Admin</h2>
          <p class="text-sm text-ink-soft mt-0.5">The password unlocks the Save buttons of the System and Inventory timing cards, and Restart service.</p>
        </div>
        <div class="flex flex-wrap items-end gap-3">
          <div class="flex-1 min-w-[160px]">
            <label class="field-label !text-accent" for="admin-password">Password</label>
            <input id="admin-password" type="password" v-model="adminPassword" class="input !border-accent/40" placeholder="Admin password" autocomplete="current-password">
          </div>
          <button @click="restartService()" :disabled="restarting || !adminPassword" type="button" class="btn-danger">
            <LoadingIcon v-if="restarting" class="animate-spin fill-transparent w-4 mr-1" />
            <RefreshIcon v-else class="w-4 mr-1" />
            {{ restarting ? 'Restarting...' : 'Restart service' }}
          </button>
        </div>
      </div>

      <!-- System card: serial (read only, editable in admin mode); its title and card carry the admin gesture -->
      <div class="card overflow-hidden py-4 px-4 md:px-6 select-none"
        v-on:dblclick.shift.ctrl="adminMode = !adminMode">
        <h2 v-long-press="() => adminMode = !adminMode" class="text-base font-semibold mb-4 [-webkit-touch-callout:none]">System</h2>
        <LoadingIcon v-if="editable.baud_rate === undefined" class="w-8 h-8 animate-spin text-fdx-red fill-transparent mx-auto my-12" />
        <div v-else-if="!adminMode">
          <label class="field-label">Serial</label>
          <input class="input disabled:opacity-50"
            type="text"
            :value="editable.serial_num"
            placeholder="Serial value"
            readonly />
        </div>
        <template v-else>
          <div class="flex flex-wrap items-end gap-3">
            <div class="flex-1 min-w-[160px]">
              <label class="field-label !text-accent" for="serial-num">Serial</label>
              <input id="serial-num" class="input !border-accent/40"
                type="text"
                maxlength="8"
                v-model="editable.serial_num"
                placeholder="Serial value">
            </div>
            <button @click="saveSystem()" :disabled="savingSystem || !isSystemComplete()" type="button" class="btn-primary">
              <template v-if="savingSystem">
                <LoadingIcon class="animate-spin fill-transparent w-4 mr-1" />
                Saving...
              </template>
              <template v-else>
                <SendIcon class="w-4 mr-1" />
                Save
              </template>
            </button>
          </div>
          <p v-if="serialUpdated === false" class="mt-2 text-sm text-crit"><span class="font-semibold">Wrong password:</span> the serial number was not saved.</p>
        </template>
      </div>

      <!-- Inventory timing card (admin): reader cadence -->
      <div v-if="adminMode" class="card overflow-hidden py-4 px-4 md:px-6">
        <div class="mb-4">
          <h2 class="text-base font-semibold">Inventory timing</h2>
          <p class="text-sm text-ink-soft mt-0.5">How long the reader transmits and rests, and how often its readings become a measurement.</p>
        </div>
        <LoadingIcon v-if="editableTimers.t_reader_on === undefined" class="w-8 h-8 animate-spin text-fdx-red fill-transparent mx-auto my-12" />
        <template v-else>
          <div class="grid gap-5 mb-4">
            <!-- T reader on: slider + numeric, 0–5 000 ms -->
            <div>
              <label class="field-label !text-accent">Reader on (ms)</label>
              <div class="flex items-center gap-3">
                <input type="range" min="0" max="5000" step="100"
                  v-model.number="readerOnModel"
                  class="flex-1 accent-accent">
                <input class="input !border-accent/40 w-28"
                  type="number" min="100" max="5000" step="1"
                  v-model.number="readerOnModel">
              </div>
              <p class="mt-1 text-sm text-ink-faint">100 – 5 000 ms. Active irradiation time per inventory cycle.</p>
              <p v-show="!validReaderOn(editableTimers.t_reader_on)" class="mt-1 text-sm text-crit">Must be between 100 and 5 000 ms.</p>
            </div>

            <!-- T reader off: slider + numeric, 0–60 000 ms -->
            <div>
              <label class="field-label !text-accent">Reader off (ms)</label>
              <div class="flex items-center gap-3">
                <input type="range" min="0" max="60000" step="1000"
                  v-model.number="editableTimers.t_reader_off"
                  class="flex-1 accent-accent">
                <input class="input !border-accent/40 w-28"
                  type="number" min="100" max="60000" step="1"
                  v-model.number="editableTimers.t_reader_off">
              </div>
              <p class="mt-1 text-sm text-ink-faint">100 – 60 000 ms. Rest time between inventory cycles. Longer rests keep the reader cooler.</p>
              <p v-show="!validReaderOff(editableTimers.t_reader_off)" class="mt-1 text-sm text-crit">Must be between 100 and 60 000 ms.</p>
            </div>

            <!-- Measure period: numeric only (1 s – 1 h no escala en slider) -->
            <div>
              <label class="field-label !text-accent">Measure period (s)</label>
              <input class="input !border-accent/40"
                type="number" min="1" max="3600" step="1"
                v-model.number="measurePeriodSec"
                placeholder="Seconds between measurement windows">
              <p class="mt-1 text-sm text-ink-faint">1 – 3600 s. How often readings are drained into a measurement.</p>
              <p v-show="!validMeasurePeriod(measurePeriodSec)" class="mt-1 text-sm text-crit">Must be between 1 and 3600 seconds.</p>
            </div>

            <!-- Cross-constraint: measure_period >= t_on + t_off -->
            <div v-if="!crossConstraintOk" class="flex items-center p-4 text-warn rounded-lg bg-warn-soft" role="alert">
              <AlertIcon class="w-5 h-5 mr-3 shrink-0" />
              <p class="text-sm font-medium">Measure period must be at least <strong>Reader on + Reader off</strong> ({{ ((editableTimers.t_reader_on ?? 0) + (editableTimers.t_reader_off ?? 0)) / 1000 }} s): one full inventory cycle per measurement window.</p>
            </div>

            <!-- Non-blocking recommendation: measure_period >= 1.5x (t_on + t_off) -->
            <div v-if="periodBelowRecommended" class="flex items-center p-4 text-info rounded-lg bg-info-soft" role="note">
              <AlertIcon class="w-5 h-5 mr-3 shrink-0" />
              <p class="text-sm font-medium">For reliable readings we recommend a measure period of at least <strong>1.5×</strong> (ideally 2×) Reader on + Reader off ({{ (readerCycleMs * 1.5) / 1000 }} s). A tighter window may capture fewer than two samples and cause false "out of service" states.</p>
            </div>

            <!-- Backend constraint: in timeout mode the saved out-of-service timeout bounds the period -->
            <div v-if="periodAboveOosTimeout" class="flex items-center p-4 text-warn rounded-lg bg-warn-soft" role="alert">
              <AlertIcon class="w-5 h-5 mr-3 shrink-0" />
              <p class="text-sm font-medium">Measure period cannot be longer than the out-of-service timeout ({{ (getOosHoldData.oos_hold_s ?? 0) / 60 }} min). Raise the timeout in <strong>Out-of-service sensors</strong> first.</p>
            </div>
          </div>
          <div class="flex flex-col items-end gap-2">
            <button @click="saveTimers()" :disabled="savingTimers || !isTimersComplete()" type="button" class="btn-primary">
              <template v-if="savingTimers">
                <LoadingIcon class="animate-spin fill-transparent w-4 mr-1" />
                Saving...
              </template>
              <template v-else>
                <SendIcon class="w-4 mr-1" />
                Save
              </template>
            </button>
            <p v-if="timersUpdated === false" class="text-sm text-crit"><span class="font-semibold">Wrong password:</span> inventory timing was not saved.</p>
          </div>
        </template>
      </div>

      <!-- Out-of-service sensors card (every user): alarm hold when the sensor that triggered it stops reporting -->
      <div class="card overflow-hidden py-4 px-4 md:px-6">
        <div class="mb-4">
          <h2 class="text-base font-semibold">Out-of-service sensors</h2>
          <p class="text-sm text-ink-soft mt-0.5">What an active alarm does when the sensor that triggered it stops reporting. If every sensor of the alarm stops reporting, the alarm stays active until one comes back.</p>
        </div>
        <LoadingIcon v-if="editableOosHold.oos_hold_latched === undefined" class="w-8 h-8 animate-spin text-fdx-red fill-transparent mx-auto my-12" />
        <template v-else>
          <div class="mb-4">
            <span class="field-label" id="oos-hold-label">Keep the alarm active</span>
            <div class="grid grid-cols-2 gap-1 rounded-lg border border-line bg-panel-soft p-1" role="radiogroup" aria-labelledby="oos-hold-label">
              <button v-for="o in OOS_HOLD_MODES" :key="o.label" type="button" role="radio"
                :aria-checked="oosHoldLatched === o.latched"
                class="rounded-md py-2 text-sm font-semibold [@media(pointer:coarse)]:py-2.5"
                :class="oosHoldLatched === o.latched ? 'bg-panel text-ink shadow-sm ring-1 ring-line' : 'text-ink-faint hover:text-ink'"
                @click="editableOosHold.oos_hold_latched = o.latched">
                {{ o.label }}
              </button>
            </div>
            <div v-if="!oosHoldLatched" class="relative mt-2">
              <input class="input pr-12"
                type="number" :min="oosHoldMinMinutes" max="1092" step="1"
                v-model.number="oosHoldMin"
                aria-label="Out-of-service alarm timeout in minutes">
              <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-ink-faint">min</span>
            </div>
            <p class="mt-1 text-sm text-ink-faint">
              {{ oosHoldLatched
                ? 'The alarm stays active until that sensor reports again.'
                : 'The alarm is released after these minutes, even if that sensor has not reported again.' }}
            </p>
            <p v-show="!validOosHold(editableOosHold.oos_hold_s)" class="mt-1 text-sm text-crit">Must be between {{ oosHoldMinMinutes }} and 1092 minutes.</p>
          </div>
          <div class="flex justify-end">
            <button @click="saveOosHold()" :disabled="savingOosHold || !isOosHoldComplete()" type="button" class="btn-primary">
              <template v-if="savingOosHold">
                <LoadingIcon class="animate-spin fill-transparent w-4 mr-1" />
                Saving...
              </template>
              <template v-else>
                <SendIcon class="w-4 mr-1" />
                Save
              </template>
            </button>
          </div>
        </template>
      </div>

      <!-- Wi-Fi session card: cuánto falta para que el AP se apague solo. No requiere
           admin ni password; aplica desde ahora y no se persiste. -->
      <div class="card overflow-hidden py-4 px-4 md:px-6">
        <div class="mb-3">
          <h2 class="text-base font-semibold">Wi-Fi session</h2>
          <p class="text-sm text-ink-soft mt-0.5">
            How long the Wi-Fi access point stays up, counted from the moment you save. When it runs out
            the access point shuts down and this page becomes unreachable. Only for this session: after a
            reboot it goes back to {{ WIFI_SESSION_DEFAULT_MIN }} minutes.
          </p>
        </div>
        <div class="flex flex-wrap items-end gap-3">
          <div class="flex-1 min-w-[160px]">
            <label class="field-label">Minutes</label>
            <input type="number" v-model.number="wifiSessionMinutes" :min="WIFI_SESSION_MIN" :max="WIFI_SESSION_MAX"
              class="input">
          </div>
          <button @click="applyWifiSession()" :disabled="settingWifiSession || !validWifiSession" type="button" class="btn-primary">
            <template v-if="settingWifiSession">
              <LoadingIcon class="animate-spin fill-transparent w-4 mr-1" />
              Saving...
            </template>
            <template v-else>
              <SendIcon class="w-4 mr-1" />
              Save
            </template>
          </button>
        </div>
        <p v-show="!validWifiSession" class="mt-2 text-sm text-crit">
          Must be between {{ WIFI_SESSION_MIN }} and {{ WIFI_SESSION_MAX }} minutes.
        </p>
      </div>

      <!-- Installation mode card: solo en modo admin, con su propia password (no
           comparte la de arriba) — cambiarlo por error altera el comportamiento
           de procesamiento del reader. -->
      <div v-if="adminMode" class="card overflow-hidden py-4 px-4 md:px-6">
        <div class="mb-3">
          <h2 class="text-base font-semibold">Installation mode</h2>
          <p class="text-sm text-ink-soft mt-0.5">Switchgear cabinets auto-register sensor groups per antenna instead of relying on manually configured sensors.</p>
        </div>
        <div class="flex flex-wrap items-end gap-3">
          <div class="flex-1 min-w-[160px]">
            <label class="field-label">Password</label>
            <input type="password" v-model="appModePassword" class="input" placeholder="Admin password">
          </div>
          <button @click="toggleAppMode()" :disabled="settingAppMode || !appModePassword" type="button" class="btn-ghost">
            <LoadingIcon v-if="settingAppMode" class="animate-spin fill-transparent w-4 mr-1" />
            <RefreshIcon v-else class="w-4 mr-1" />
            Switch to {{ getAppModeIsSwitchgear ? 'Manual' : 'Auto' }}
          </button>
        </div>
        <p class="mt-3 text-sm text-ink-soft">
          Current:
          <span class="ml-1 font-semibold" :class="getAppModeIsSwitchgear ? 'text-accent/70' : 'text-ok/70'">
            {{ getAppModeIsSwitchgear ? 'Auto' : 'Manual' }}
          </span>
        </p>
      </div>

      <!-- Modbus card: settings comunes (no requieren admin) -->
      <div class="card overflow-hidden py-4 px-4 md:px-6">
        <h2 class="text-base font-semibold mb-4">Modbus</h2>
        <LoadingIcon v-if="editable.baud_rate === undefined" class="w-8 h-8 animate-spin text-fdx-red fill-transparent mx-auto my-12" />
        <template v-else>
          <div class="grid gap-4 mb-4">
            <div>
              <label class="field-label">Modbus address</label>
              <input class="input"
                type="number"
                min="1"
                max="247"
                step="1"
                v-model.number="editable.modbus_address"
                placeholder="Modbus direction value">
              <p v-show="!validDirModbus(editable.modbus_address)" class="mt-2 text-sm text-crit">Must be between 1 and 247.</p>
            </div>
            <div>
              <label class="field-label">Baud rate</label>
              <select v-model="editable.baud_rate" class="input">
                <option v-for="item in BaudRate" :value="item">{{ item }}</option>
              </select>
            </div>
            <div>
              <label class="field-label">Bit parity</label>
              <select v-model="editable.bit_parity" class="input">
                <option v-for="item, key in ModbusBitParity" :value="key">{{ item }}</option>
              </select>
              <div class="flex items-center p-4 mb-4 text-warn rounded-lg bg-warn-soft mt-2" role="alert">
                <AlertIcon class="w-5 h-5 mr-3" />
                <div class="ml-3 text-sm font-medium">
                  <p><strong>If selected without parity:</strong> The system will use 2 stop bits.</p>
                  <p><strong>If selected with parity (either one):</strong> The system will use 1 stop bit.</p>
                </div>
              </div>
            </div>
          </div>
          <div class="flex items-center justify-end gap-2">
            <button @click="saveModbus()" :disabled="savingModbus || !isModbusComplete()" type="button" class="btn-primary">
              <template v-if="savingModbus">
                <LoadingIcon class="animate-spin fill-transparent w-4 mr-1" />
                Saving...
              </template>
              <template v-else>
                <SendIcon class="w-4 mr-1" />
                Save
              </template>
            </button>
          </div>
        </template>
      </div>
    </div>
  </section>
</template>

<style scoped></style>
