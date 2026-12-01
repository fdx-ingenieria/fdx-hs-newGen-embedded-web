<script setup lang="ts">
  import { computed, ref, watch } from 'vue';
  import { ClockIcon } from '@/components/icons';
  import { useNow } from '@/composables/clock';
  import { useGlobalStore } from '@/stores/global';

  // Countdown to the next measurement with a bar that fills over the period; hidden until the backend reports it.
  const globalStore = useGlobalStore()
  const now = useNow()

  const remainingS = computed(() => {
    const at = globalStore.getMeasureNextAt
    return at ? Math.max(0, Math.ceil(at) - now.value) : null
  })

  const progress = computed(() => {
    const period = globalStore.getMeasurePeriodS
    if (!period || remainingS.value === null) return 0
    return Math.min(1, Math.max(0, 1 - remainingS.value / period))
  })

  // Animate only forward: when a new period starts the bar snaps back to empty.
  const animate = ref(false)
  watch(progress, (now, before) => { animate.value = now >= before })

  const fmt = (s: number): string => (s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min`)
</script>

<template>
  <div v-if="remainingS !== null" class="flex min-w-0 items-center gap-2 font-mono text-xs text-ink-faint" title="Time left until the next measurement">
    <ClockIcon class="h-3.5 w-3.5 shrink-0" />
    <span class="shrink-0 whitespace-nowrap">Next reading in <span class="font-semibold text-ink-soft">{{ fmt(remainingS) }}</span></span>
    <span class="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-line-soft max-sm:w-16" role="progressbar"
      :aria-valuenow="Math.round(progress * 100)" aria-valuemin="0" aria-valuemax="100" aria-label="Measurement period elapsed">
      <span class="block h-full origin-left rounded-full bg-brand ease-linear motion-reduce:transition-none"
        :class="animate ? 'transition-transform duration-1000' : ''"
        :style="{ transform: `scaleX(${progress})` }"></span>
    </span>
  </div>
</template>
