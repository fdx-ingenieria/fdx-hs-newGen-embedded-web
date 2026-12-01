<script setup lang="ts">
  import { ISensor, LabelType, SensorQuality } from '@/commons';
  import AlarmsTable from '@/components/alarms/AlarmsTable.vue';
  import RelayPanel from '@/components/relays/RelayPanel.vue';
  import {
    AlarmIcon,
    AlertIcon,
    LoadingIcon,
    PlayIcon,
    SensorIcon,
    StopIcon,
    ThermometerHighIcon,
    ThermometerLowIcon,
    BellRingIcon,
    ViewGridIcon,
    ViewListIcon,
  } from '@/components/icons';
  import SensorTable from '@/components/sensors/SensorTable.vue';
  import SensorMap from '@/components/sensors/SensorMap.vue';
  import SensorAge from '@/components/sensors/SensorAge.vue';
  import { useGlobalStore } from '@/stores/global';
  import { storeToRefs } from 'pinia';
  import { computed, onMounted, onUnmounted, ref } from 'vue'

  const globalStore = useGlobalStore()
  const {
    getConfiguredAlarms,
    getConfiguredSensors,
    getAppModeIsSwitchgear,
    getAntennaGroups,
    getFastDetectionActive,
    getFastDetectionRemainingS,
  } = storeToRefs(globalStore)
  const loading = ref(true)
  // Alarms that can trigger: a function and at least one location (empty slots don't count).
  const alarmsInUse = computed(() => getConfiguredAlarms.value.filter(a => a.fields.length).length)
  const activeTab = ref('sensors')

  // List or map of the sensors, remembered per browser.
  const VIEW_KEY = 'overview-sensor-view'
  const readView = (): 'list' | 'map' => {
    try { return localStorage.getItem(VIEW_KEY) === 'map' ? 'map' : 'list' } catch { return 'list' }
  }
  const sensorView = ref<'list' | 'map'>(readView())
  const setSensorView = (v: 'list' | 'map') => {
    sensorView.value = v
    try { localStorage.setItem(VIEW_KEY, v) } catch { /* ignore */ }
  }
  const VIEWS = [
    { id: 'list' as const, label: 'List', icon: ViewListIcon },
    { id: 'map' as const, label: 'Map', icon: ViewGridIcon },
  ]
  const togglingFastDetection = ref(false)

  const startFastDetection = () => {
    togglingFastDetection.value = true
    globalStore.startFastDetection()
      .catch(() => {})
      .finally(() => togglingFastDetection.value = false)
  }

  const stopFastDetection = () => {
    togglingFastDetection.value = true
    globalStore.stopFastDetection()
      .catch(() => {})
      .finally(() => togglingFastDetection.value = false)
  }

  // mm:ss from the SSE-driven remaining seconds (server-driven countdown).
  const fastDetectionCountdown = computed(() => {
    const s = getFastDetectionRemainingS.value
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  })

  // Top candidates of the voting window in progress, e.g. "A4·5  B2·1".
  const votesLine = (votes: Array<{ group: string; count: number }>): string =>
    votes.slice(0, 2).map(v => `${v.group}·${v.count}`).join('  ')

  // Manual lock: commit the leading candidate right now instead of waiting for
  // the voting window. Per-antenna loading ref so only that button disables.
  const lockingAntenna = ref(0)
  const lockGroup = (antenna: number, group: string) => {
    lockingAntenna.value = antenna
    globalStore.lockAntennaGroup(antenna, group)
      .catch(() => {})
      .finally(() => lockingAntenna.value = 0)
  }

  const TABS = [
    { id: 'sensors', label: 'Sensors' },
    { id: 'alarms', label: 'Alarms' },
  ]
  // Arrow keys, Home and End move between tabs (WAI-ARIA tabs pattern, automatic activation).
  const onTabKey = (e: KeyboardEvent, i: number) => {
    const last = TABS.length - 1
    const next = e.key === 'ArrowRight' ? (i === last ? 0 : i + 1)
      : e.key === 'ArrowLeft' ? (i === 0 ? last : i - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : -1
    if (next < 0) return
    e.preventDefault()
    activeTab.value = TABS[next].id
    document.getElementById(`tab-${TABS[next].id}`)?.focus()
  }

  const getTabClass = (type: string): string => {
    if (type === activeTab.value) {
      return 'border-brand text-brand active'
    }
    return 'border-transparent text-ink-faint hover:text-ink hover:border-line'
  }

  // Min/max over every configured sensor; one that lost signal keeps its last real reading, only never-read ones are skipped.
  const temperatures = computed(() => {
    const readings: ISensor[] = getConfiguredSensors.value.filter(s =>
      !!s.data?.n_readings && typeof s.data.temp === 'number' && !Number.isNaN(s.data.temp))
    if (readings.length === 0) return { min: undefined, max: undefined }

    let min = readings[0]
    let max = readings[0]
    for (const s of readings) {
      if (s.data!.temp < min.data!.temp) min = s
      if (s.data!.temp > max.data!.temp) max = s
    }
    return { min, max }
  })

  // Where a sensor is installed, with a dash for an unlabeled slot.
  const labelOrDash = (type: LabelType, index: number | undefined): string =>
    (index && globalStore.getAvailableLabels[type]?.[index]) || '–'

  // Full class strings so Tailwind's JIT picks them up.
  const tempCards = computed(() => [
    { key: 'min', title: 'Lowest temp', icon: ThermometerLowIcon, box: 'bg-info-soft text-info', text: 'text-info', sensor: temperatures.value.min },
    { key: 'max', title: 'Highest temp', icon: ThermometerHighIcon, box: 'bg-crit-soft text-crit', text: 'text-crit', sensor: temperatures.value.max },
  ].map(c => {
    const s = c.sensor
    if (!s) return { ...c, sensor: undefined, equipment: '', spot: '', temp: '', stale: false }
    const equipment = labelOrDash(LabelType.EQUIPMENT, s.config.equipment)
    const spot = `${labelOrDash(LabelType.LOCATION, s.config.location)} · ${labelOrDash(LabelType.POSITION, s.config.position)}`
    return {
      ...c,
      sensor: s,
      equipment,
      spot,
      temp: s.data!.temp.toFixed(1),
      // Out of service: the card keeps its last valid temperature, so flag it as old.
      stale: s.data!.quality === SensorQuality.OUT_OF_SERVICE,
    }
  }))

  const alarmed = computed(() => {
    let alarms = new Map()
    let sensors =  new Map()

    getConfiguredAlarms.value.forEach(alarm => {
      if (alarm.status?.state) {
        alarms.set(alarm.id, {...alarm})
        alarm._sensors.forEach(sensor => {
          if (sensor.alarmed) {
            sensors.set(sensor.id, {...sensor})
          }
        });
      }
    });
    return { alarms, sensors }
  })

  onMounted(async () => {
    loading.value = true
    // Mode switch runs alongside: a slow reply must not keep the page empty.
    globalStore.startNormalMode().catch(() => {})
    try {
      // Labels before sensors, sensors before alarms (alarms resolve their sensors).
      await globalStore.loadLabels()
      await globalStore.loadSensors()
      await globalStore.loadAlarms()
      await globalStore.loadAntennaGroups()
    } catch {
      // apiFetch already showed the error; show whatever loaded.
    } finally {
      loading.value = false
    }
  })

  onUnmounted(() => {
    if (globalStore.getNormalModeOn) globalStore.stopNormalMode()
  })
</script>
<template>
  <div>
    <div class="grid grid-cols-2 gap-4 my-4 mt-8 max-sm:mt-4 max-sm:gap-2 xl:grid-cols-4">
      <!-- Active alarms -->
      <div class="card flex items-center gap-4 p-4 max-sm:gap-2 max-sm:p-3">
        <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl max-sm:hidden bg-crit-soft text-crit">
          <AlarmIcon class="h-8 w-8" />
        </div>
        <LoadingIcon v-if="loading" class="mx-auto h-7 w-7 animate-spin fill-transparent text-brand" />
        <div v-else class="min-w-0 flex-1">
          <h3 class="field-label mb-0">Active alarms</h3>
          <p class="flex items-baseline gap-2">
            <span class="font-mono text-3xl max-sm:text-2xl font-bold leading-none text-ink">{{ alarmed.alarms.size }}</span>
            <span class="text-xs text-ink-faint">/ {{ alarmsInUse }} in use</span>
          </p>
        </div>
        <BellRingIcon v-if="!loading && alarmed.alarms.size" class="h-6 w-6 shrink-0 text-crit" />
      </div>

      <!-- Sensors in alarm -->
      <div class="card flex items-center gap-4 p-4 max-sm:gap-2 max-sm:p-3">
        <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl max-sm:hidden bg-info-soft text-info">
          <SensorIcon class="h-8 w-8" />
        </div>
        <LoadingIcon v-if="loading" class="mx-auto h-7 w-7 animate-spin fill-transparent text-brand" />
        <div v-else class="min-w-0 flex-1">
          <h3 class="field-label mb-0">Sensors in alarm</h3>
          <p class="flex items-baseline gap-2">
            <span class="font-mono text-3xl max-sm:text-2xl font-bold leading-none text-ink">{{ alarmed.sensors.size }}</span>
            <span class="text-xs text-ink-faint">/ {{ getConfiguredSensors.length }} total</span>
          </p>
        </div>
      </div>

      <!-- Lowest / highest temp -->
      <div v-for="c in tempCards" :key="c.key" class="card flex items-center gap-4 p-4 max-sm:gap-2 max-sm:p-3">
        <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl max-sm:hidden" :class="c.box">
          <component :is="c.icon" class="h-8 w-8" />
        </div>
        <LoadingIcon v-if="loading" class="mx-auto h-7 w-7 animate-spin fill-transparent text-brand" />
        <div v-else class="min-w-0 flex-1">
          <h3 class="field-label mb-0">{{ c.title }}</h3>
          <template v-if="c.sensor">
            <p class="flex items-baseline gap-1">
              <span class="font-mono text-3xl max-sm:text-2xl font-bold leading-none" :class="c.text">{{ c.temp }}</span>
              <span class="text-sm font-semibold text-ink-faint">°C</span>
              <span class="ml-auto min-w-0 self-center truncate rounded border border-line px-1.5 font-mono text-[11px] text-ink-soft"
                :title="`Sensor ${c.sensor.EPC} (ID ${c.sensor.id})`">{{ c.sensor.EPC }}</span>
            </p>
            <!-- One line where the card is wide; equipment and location · position stacked on phones. -->
            <p class="mt-1.5 min-w-0 text-xs leading-tight text-ink-soft sm:truncate" :title="`${c.equipment} · ${c.spot}`">
              <span class="block truncate font-semibold sm:inline">{{ c.equipment }}</span><span class="hidden text-ink-faint sm:inline"> · </span><span class="block truncate sm:inline">{{ c.spot }}</span>
            </p>
            <p v-if="c.stale" class="mt-1 flex min-w-0 items-center gap-1 text-xs font-semibold text-warn"
              title="This sensor is out of service: the card shows its last valid temperature">
              <AlertIcon class="h-3.5 w-3.5 shrink-0" />
              <span class="truncate">Last read <SensorAge :timestamp="c.sensor.data!.timestamp" humanize suffix=" ago" /></span>
            </p>
          </template>
          <template v-else>
            <p class="font-mono text-3xl max-sm:text-2xl font-bold leading-none text-ink-faint">–</p>
            <p class="mt-1.5 text-xs text-ink-faint">No readings yet</p>
          </template>
        </div>
      </div>
    </div>

    <RelayPanel />

    <!-- Switchgear (Auto) only: which EPC group is currently locked per antenna.
         Irrelevant for normal installations, so it stays hidden otherwise. -->
    <div v-if="getAppModeIsSwitchgear" class="card mb-4 p-4">
      <div class="flex items-start justify-between gap-3 mb-1">
        <h2 class="text-base font-semibold">Active groups</h2>
        <!-- Fast detection: temporary aggressive timing (3 min, self-expiring on
             the backend) so groups lock in seconds during commissioning. -->
        <div v-if="getFastDetectionActive" class="flex items-center gap-2">
          <span class="font-mono text-sm font-semibold text-warn/80" title="Fast detection time remaining">{{ fastDetectionCountdown }}</span>
          <button
            class="flex items-center gap-1 rounded-md border border-line bg-panel px-3 py-1 text-sm font-semibold text-crit hover:bg-crit hover:text-white disabled:opacity-50"
            :disabled="togglingFastDetection"
            @click="stopFastDetection">
            <StopIcon class="h-4 w-4" />
            Stop
          </button>
        </div>
        <button v-else
          class="flex items-center gap-1 rounded-md border border-line bg-panel px-3 py-1 text-sm font-semibold text-ok hover:bg-ok hover:text-white disabled:opacity-50"
          :disabled="togglingFastDetection"
          title="Speed up group detection for 3 minutes (turns itself off)"
          @click="startFastDetection">
          <PlayIcon class="h-4 w-4" />
          Fast detection
        </button>
      </div>
      <p class="text-sm text-ink-soft mb-1">
        {{ getFastDetectionActive
          ? 'Fast detection running: groups lock in seconds while it lasts.'
          : 'EPC group currently locked per antenna.' }}
      </p>
      <p class="text-xs text-ink-faint mb-3">
        A tag may not appear if its EPC could not be parsed correctly.
      </p>
      <!-- 2x2 on phones, one row of 4 from sm up (flex-wrap broke into 3+1). -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div v-for="entry in getAntennaGroups" :key="entry.antenna"
          class="flex flex-col items-center justify-center min-h-16 px-3 py-2 rounded-lg border border-line bg-panel-soft">
          <span class="text-xs text-ink-faint">Antenna {{ entry.antenna }}</span>
          <span class="font-mono text-sm font-semibold" :class="entry.group ? 'text-accent/70' : 'text-ink-faint'">
            {{ entry.group || '–' }}
          </span>
          <!-- Live tally of the voting window in progress: feedback while (or
               before) a group locks, instead of a silent wait. -->
          <span v-if="entry.votes?.length" class="font-mono text-[10px] text-warn/80"
            title="Votes in the current detection window">
            {{ votesLine(entry.votes) }}
          </span>
          <!-- Manual lock of the leading candidate, shown only when it differs
               from what is locked. Plain shortcut: the next voting window can
               still override it. -->
          <button v-if="entry.votes?.length && entry.votes[0].group !== entry.group"
            class="text-xs font-semibold text-accent hover:underline disabled:opacity-50"
            :disabled="lockingAntenna === entry.antenna"
            title="Lock this group now instead of waiting for the voting window"
            @click="lockGroup(entry.antenna, entry.votes[0].group)">
            Set {{ entry.votes[0].group }}
          </button>
        </div>
      </div>
    </div>

    <div class="card mb-4 overflow-hidden">
      <div class="flex items-center justify-between gap-2 border-b border-line pr-3 text-sm font-semibold text-ink-faint">
        <div class="flex flex-wrap px-2 -mb-px" role="tablist" aria-label="Overview tables">
          <button v-for="(t, i) in TABS" :key="t.id" :id="`tab-${t.id}`" type="button" role="tab"
            :aria-selected="activeTab === t.id" :aria-controls="`panel-${t.id}`" :tabindex="activeTab === t.id ? 0 : -1"
            class="mr-2 inline-block cursor-pointer rounded-t-lg border-b-2 px-4 py-3 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
            :class="getTabClass(t.id)"
            @click="activeTab = t.id" @keydown="onTabKey($event, i)">{{ t.label }}</button>
        </div>
        <div v-if="activeTab === 'sensors'" class="flex gap-0.5 rounded-lg border border-line bg-panel-soft p-0.5" role="group" aria-label="Sensor view">
          <button v-for="v in VIEWS" :key="v.id" type="button" :aria-pressed="sensorView === v.id" :title="`${v.label} view`"
            class="flex h-8 w-8 items-center justify-center rounded-md [@media(pointer:coarse)]:h-10 [@media(pointer:coarse)]:w-10"
            :class="sensorView === v.id ? 'bg-panel text-ink shadow-sm ring-1 ring-line' : 'text-ink-faint hover:text-ink'"
            @click="setSensorView(v.id)">
            <component :is="v.icon" class="h-5 w-5" />
            <span class="sr-only">{{ v.label }} view</span>
          </button>
        </div>
      </div>
      <div id="panel-sensors" role="tabpanel" aria-labelledby="tab-sensors" v-show="activeTab === 'sensors'">
        <SensorMap v-if="sensorView === 'map'" :sensors="getConfiguredSensors"
          empty-text="No sensors configured yet. Set them up in Configuration, Sensors." />
        <SensorTable v-else :availableSensors="getConfiguredSensors" :readonly="true" :showlabels="true" :max="50"
          empty-text="No sensors configured yet. Set them up in Configuration, Sensors." />
      </div>
      <div id="panel-alarms" role="tabpanel" aria-labelledby="tab-alarms" v-show="activeTab === 'alarms'">
        <AlarmsTable :availableAlarms="getConfiguredAlarms" :readonly="true" :max="20" />
      </div>
    </div>
  </div>
</template>

<style scoped></style>
