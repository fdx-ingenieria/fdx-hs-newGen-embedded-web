<script setup lang="ts">
  import { computed } from 'vue';
  import { useNow } from '@/composables/clock';

  // Own component so the 1 s tick re-renders this label only, not the whole sensor list.
  const props = defineProps({
    timestamp: { type: Number, default: 0 },
    suffix: { type: String, default: '' },
    // Coarse units (s, min, h, d) for ages that can grow long.
    humanize: { type: Boolean, default: false },
  })

  const now = useNow()

  const text = computed(() => {
    if (!props.timestamp) return '–'
    const s = Math.max(0, now.value - props.timestamp)
    if (!props.humanize) return `${s}${props.suffix}`
    if (s < 60) return `${s} s${props.suffix}`
    if (s < 3600) return `${Math.floor(s / 60)} min${props.suffix}`
    if (s < 86400) return `${Math.floor(s / 3600)} h${props.suffix}`
    return `${Math.floor(s / 86400)} d${props.suffix}`
  })
</script>

<template>
  <span>{{ text }}</span>
</template>
