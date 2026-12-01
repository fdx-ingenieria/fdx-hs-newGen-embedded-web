<script setup lang="ts">
  import { ISlotUsage, LabelType } from '@/commons';
  import { AlertIcon, BellRingIcon, PlusIcon, RemoveIcon, SensorIcon } from '@/components/icons';
  import { PropType, computed } from 'vue';

  const MAX_LENGTH = 20
  // The character counter shows up only near the limit.
  const COUNTER_FROM = 15

  const props = defineProps({
    availableLabels: {
      type: Array<string>,
      required: true
    },
    labelType: {
      type: String as PropType<LabelType>,
      required: true
    },
    // Saved sensors and alarms per slot index; usage follows the slot number, not the name.
    usage: {
      type: Array as PropType<ISlotUsage[]>,
      default: () => []
    },
    max: {
      type: Number,
      required: true
    }
  })

  const emit = defineEmits<{
    edit: [type: LabelType, index: number, value: string]
    add: [type: LabelType]
    removeLast: [type: LabelType]
  }>()

  const slots = computed(() => Math.max(0, props.availableLabels.length - 1))
  const full = computed(() => slots.value >= props.max)

  // Names used by more than one slot of this list (empty slots don't count).
  const duplicates = computed(() => {
    const seen = new Set<string>()
    const dup = new Set<string>()
    props.availableLabels.forEach((label, index) => {
      if (!index || !label) return
      if (seen.has(label)) dup.add(label)
      seen.add(label)
    })
    return dup
  })

  const usageOf = (index: number): ISlotUsage => props.usage[index] ?? { sensors: 0, alarms: 0 }
  const inUse = (index: number): boolean => usageOf(index).sensors + usageOf(index).alarms > 0
  const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`
  const usageText = (index: number): string => {
    const u = usageOf(index)
    return [u.sensors ? plural(u.sensors, 'sensor') : '', u.alarms ? plural(u.alarms, 'alarm') : ''].filter(Boolean).join(' and ')
  }

  const change = (e: Event, index: number) => {
    emit('edit', props.labelType, index, (e.target as HTMLInputElement).value)
  }
</script>

<template>
  <p v-if="!slots" class="px-4 py-6 text-center text-sm text-ink-faint">
    No {{ labelType }} names yet. Add the first slot below.
  </p>
  <ul v-else class="divide-y divide-line">
    <template v-for="(item, index) in availableLabels" :key="index">
      <li v-if="index !== 0" class="px-4 py-2 max-sm:px-3">
        <div class="flex items-center gap-3 max-sm:gap-2">
          <span class="w-5 shrink-0 text-right font-mono text-sm text-ink-faint" :title="`Slot ${index}`">{{ index }}</span>
          <div class="relative min-w-0 flex-1">
            <input class="input"
              :class="[
                { '!border-crit ring-1 ring-crit/40': duplicates.has(item) },
                { '!border-warn': !item && inUse(index) },
                item.length >= COUNTER_FROM ? 'pr-12' : '',
              ]"
              type="text"
              :maxlength="MAX_LENGTH"
              :aria-label="`${labelType} slot ${index}`"
              :aria-invalid="duplicates.has(item)"
              @input="(e) => change(e, index)"
              :value="item"
              placeholder="Unused">
            <span v-if="item.length >= COUNTER_FROM" aria-live="polite"
              class="pointer-events-none absolute inset-y-0 right-3 flex items-center font-mono text-[11px]"
              :class="item.length >= MAX_LENGTH ? 'text-warn' : 'text-ink-faint'">{{ item.length }}/{{ MAX_LENGTH }}</span>
          </div>
          <!-- Fixed width so the inputs line up whether a slot is used or not. -->
          <span class="flex w-14 shrink-0 items-center justify-end gap-2 font-mono text-xs text-ink-soft"
            :title="inUse(index) ? `Used by ${usageText(index)}` : 'Not used by any sensor or alarm'">
            <template v-if="inUse(index)">
              <span v-if="usageOf(index).sensors" class="flex items-center gap-0.5"><SensorIcon class="h-3.5 w-3.5 text-ink-faint" aria-hidden="true" />{{ usageOf(index).sensors }}</span>
              <span v-if="usageOf(index).alarms" class="flex items-center gap-0.5"><BellRingIcon class="h-3.5 w-3.5 text-ink-faint" aria-hidden="true" />{{ usageOf(index).alarms }}</span>
              <span class="sr-only">Used by {{ usageText(index) }}</span>
            </template>
            <span v-else class="text-ink-faint/60">free</span>
          </span>
          <button v-if="index === availableLabels.length - 1"
            type="button"
            :aria-label="`Remove slot ${index}`"
            title="Remove this slot"
            class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-faint hover:bg-crit-soft hover:text-crit [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
            @click="emit('removeLast', labelType)">
            <RemoveIcon class="w-4" />
          </button>
          <span v-else class="w-9 shrink-0 [@media(pointer:coarse)]:w-11" aria-hidden="true"></span>
        </div>
        <p v-if="!item && inUse(index)" class="mt-1 flex items-center gap-1 pl-8 text-xs text-warn">
          <AlertIcon class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Used by {{ usageText(index) }}: they will show no name.
        </p>
      </li>
    </template>
  </ul>
  <p v-if="duplicates.size" class="px-4 pt-2 text-sm text-crit" role="alert">
    Used by more than one slot: {{ [...duplicates].map(d => `"${d}"`).join(', ') }}.
  </p>
  <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
    <button type="button" class="btn-ghost !px-3 !py-1.5 [@media(pointer:coarse)]:!py-2.5" :disabled="full"
      @click="emit('add', labelType)">
      <PlusIcon class="h-4 w-4" /> Add slot
    </button>
    <span class="font-mono text-xs" :class="full ? 'text-ink-soft' : 'text-ink-faint'"
      :title="`The device publishes up to ${max} ${labelType} names`">
      {{ full ? `Limit reached, ${slots} / ${max}` : `${slots} / ${max} slots` }}
    </span>
  </div>
</template>

<style scoped></style>
