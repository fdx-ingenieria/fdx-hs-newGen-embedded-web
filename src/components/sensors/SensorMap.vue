<script setup lang="ts">
  import { PropType, computed } from 'vue';
  import { ISensor, SensorQuality } from '@/commons';
  import { BellRingIcon, ClockIcon, FlagIcon } from '@/components/icons';
  import SensorSignal from './SensorSignal.vue';
  import SensorAge from './SensorAge.vue';
  import NextReading from './NextReading.vue';
  import { useGlobalStore } from '@/stores/global';

  // Read-only map of the configured sensors, laid out like Quick setup: one block per equipment, locations x positions.
  const props = defineProps({
    sensors: { type: Array as PropType<ISensor[]>, required: true },
    emptyText: { type: String, default: 'No sensors configured yet.' },
  })

  const globalStore = useGlobalStore()

  const options = (list: string[] | undefined) =>
    (list ?? []).map((label, index) => ({ label, index })).filter(o => o.index > 0 && !!o.label)
  const locations = computed(() => options(globalStore.getAvailableLabels.location))
  const positions = computed(() => options(globalStore.getAvailableLabels.position))

  const hasTemp = (s: ISensor | undefined): boolean =>
    !!s?.data && s.data.quality !== SensorQuality.OUT_OF_SERVICE && typeof s.data.temp === 'number' && !Number.isNaN(s.data.temp)

  // Spread between the hottest and coolest reading of a location (phase unbalance at a glance).
  const spread = (sensors: Array<ISensor | undefined>): string => {
    const temps = sensors.filter(hasTemp).map(s => s!.data!.temp)
    return temps.length > 1 ? (Math.max(...temps) - Math.min(...temps)).toFixed(1) : ''
  }

  // Only equipments that hold at least one sensor; sensors whose labels fall outside the grid are counted apart.
  const blocks = computed(() => {
    const locs = new Set(locations.value.map(l => l.index))
    const poss = new Set(positions.value.map(p => p.index))
    return options(globalStore.getAvailableLabels.equipment)
      .map(e => {
        const cells: Record<string, ISensor> = {}
        let outside = 0
        props.sensors.filter(s => s.config.equipment === e.index).forEach(s => {
          if (locs.has(s.config.location) && poss.has(s.config.position)) cells[`${s.config.location}-${s.config.position}`] = s
          else outside++
        })
        const list = Object.values(cells)
        const rows = locations.value.map(l => {
          const row = positions.value.map(p => ({ position: p, sensor: cells[`${l.index}-${p.index}`] as ISensor | undefined }))
          return { location: l, cells: row, spread: spread(row.map(c => c.sensor)) }
        })
        return { ...e, rows, outside, count: list.length + outside, alarmed: list.some(s => s.alarmed) }
      })
      .filter(b => b.count)
  })

  const outsideTotal = computed(() => blocks.value.reduce((n, b) => n + b.outside, 0))

  // EPC hex for display: drop leading zero padding (keep at least one char).
  const displayId = (id: string): string => id.replace(/^0+(?=.)/, '')
</script>

<template>
  <div class="border-t border-line p-4 max-sm:p-3">
    <p v-if="!blocks.length" class="py-2 text-center text-sm text-ink-faint">{{ emptyText }}</p>
    <div v-else class="mb-3 flex justify-center md:justify-end">
      <NextReading />
    </div>

    <section v-for="b in blocks" :key="b.index" class="mb-4 overflow-hidden rounded-xl border border-line last:mb-0" :aria-label="b.label">
      <header class="panel-head">
        <h3 class="flex min-w-0 items-baseline gap-2">
          <span class="truncate">{{ b.label }}</span>
          <span class="shrink-0 text-xs font-normal tracking-normal text-ink-faint">{{ b.count }} {{ b.count === 1 ? 'sensor' : 'sensors' }}</span>
        </h3>
        <span v-if="b.alarmed" class="alarm-flag"><BellRingIcon class="h-4 w-4" /> Alarm</span>
      </header>

      <!-- Narrow screens put each location on its own line so the cells keep the full width. -->
      <div class="overflow-x-auto bg-panel p-3 max-sm:p-2">
        <div class="grid gap-2 max-sm:gap-1.5 [grid-template-columns:repeat(var(--cols),minmax(6.5rem,1fr))] md:[grid-template-columns:minmax(7rem,auto)_repeat(var(--cols),minmax(11rem,1fr))]"
          :style="{ '--cols': positions.length }">
          <span class="hidden md:block"></span>
          <span v-for="p in positions" :key="`h-${p.index}`"
            class="truncate px-1 text-xs font-semibold uppercase tracking-wider text-ink-faint">{{ p.label }}</span>

          <template v-for="(r, i) in b.rows" :key="`r-${r.location.index}`">
            <span class="col-span-full flex items-center gap-2 md:col-auto md:flex-col md:items-start md:justify-center md:gap-1 md:pr-2"
              :class="i > 0 ? 'mt-1 border-t border-line-soft pt-2 md:mt-0 md:border-0 md:pt-0' : ''">
              <span class="text-sm font-semibold text-ink">{{ r.location.label }}</span>
              <span v-if="r.spread" class="rounded-full bg-panel-soft px-2 py-0.5 font-mono text-[11px] text-ink-soft ring-1 ring-line"
                title="Difference between the hottest and coolest sensor of this location">Δ {{ r.spread }} °C</span>
            </span>

            <template v-for="c in r.cells" :key="`${r.location.index}-${c.position.index}`">
              <div v-if="c.sensor"
                class="flex min-w-0 flex-col overflow-hidden rounded-lg border"
                :class="c.sensor.alarmed ? 'card-alarmed' : 'border-line bg-panel-soft'">
                <div class="flex min-w-0 flex-col gap-1.5 px-2.5 pb-2 pt-2 max-sm:gap-1 max-sm:px-2 max-sm:pb-1.5 max-sm:pt-1.5">
                  <span class="flex min-w-0 items-center gap-2">
                    <span class="truncate text-sm font-semibold text-ink" :title="c.sensor.EPC">{{ c.sensor.EPC }}</span>
                    <BellRingIcon v-if="c.sensor.alarmed" class="ml-auto h-4 w-4 shrink-0 text-crit" aria-label="Alarm" />
                  </span>
                  <template v-if="c.sensor.data">
                    <span class="flex items-baseline gap-1 font-mono leading-none" title="Average temperature">
                      <template v-if="hasTemp(c.sensor)">
                        <span class="text-2xl font-bold tracking-tight max-sm:text-xl" :class="c.sensor.alarmed ? 'text-crit' : 'text-ink'">{{ c.sensor.data.temp.toFixed(1) }}</span>
                        <span class="text-xs text-ink-faint">°C</span>
                        <span class="ml-auto text-xs text-ink-faint max-sm:hidden" title="Standard deviation">±{{ c.sensor.data.std_dev }}</span>
                      </template>
                      <span v-else class="text-2xl font-bold text-ink-faint max-sm:text-xl">–</span>
                    </span>
                    <SensorSignal :sensor-data="c.sensor.data" class="flex-wrap" />
                  </template>
                  <span v-else class="text-xs text-ink-faint">Waiting for the first reading</span>
                </div>
                <!-- Metadata strip: wraps on phones instead of hiding. -->
                <div v-if="c.sensor.data"
                  class="mt-auto flex flex-wrap items-center gap-x-3 gap-y-0.5 border-t border-line-soft bg-panel/60 px-2.5 py-1 font-mono text-[11px] text-ink-faint max-sm:gap-x-2 max-sm:px-2">
                  <span class="flex items-center text-ink-soft" :title="`${c.sensor.data.n_readings} readings in the last window`">
                    <FlagIcon class="mr-1 h-3 w-3 text-ink-faint" />{{ c.sensor.data.n_readings }}
                  </span>
                  <span class="flex items-center" title="Last update">
                    <ClockIcon class="mr-1 h-3 w-3" /><SensorAge :timestamp="c.sensor.data.timestamp" suffix=" s" />
                  </span>
                  <span class="truncate max-sm:hidden" :title="`ID ${c.sensor.id}`">{{ displayId(c.sensor.id) }}</span>
                  <span v-if="c.sensor.slot != null" class="ml-auto rounded border border-line px-1 text-ink-soft max-sm:hidden"
                    :title="`Modbus slot ${c.sensor.slot}`">slot {{ c.sensor.slot }}</span>
                </div>
              </div>
              <div v-else class="flex items-center justify-center rounded-lg border border-dashed border-line-soft text-xs text-ink-faint/70 max-sm:min-h-[4.5rem]">Empty</div>
            </template>
          </template>
        </div>
      </div>
    </section>

    <p v-if="outsideTotal" class="mt-4 text-xs text-ink-faint">
      {{ outsideTotal }} {{ outsideTotal === 1 ? 'sensor has' : 'sensors have' }} a location or position without a label and {{ outsideTotal === 1 ? 'is' : 'are' }} only in the list.
    </p>
  </div>
</template>

<style scoped></style>
