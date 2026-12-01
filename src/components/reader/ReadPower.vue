<script setup lang="ts">
  import { computed, onUnmounted, ref, watch } from 'vue';
  import { LoadingIcon, MinusIcon, PlusIcon, SendIcon } from '@/components/icons';
  import { useGlobalStore } from '@/stores/global';

  // Read power on its own: no password and applied right away, apart from the rest of the reader form.
  const emit = defineEmits<{
    applied: [cdbm: number]
    'update:dirty': [dirty: boolean]
  }>()

  const MIN_DBM = 1
  const MAX_DBM = 30
  const STEP_DBM = 0.5

  const globalStore = useGlobalStore()
  const saved = computed((): number | undefined => globalStore.getReaderConfigData.read_pwr)

  // Edited as text in dBm with one decimal; the API speaks cdBm (2500 = 25.0 dBm).
  const text = ref('')
  const touched = ref(false)
  const fmt = (dbm: number): string => dbm.toFixed(1)
  const dbm = computed((): number | null => {
    const t = text.value.trim().replace(',', '.')
    return /^\d{1,2}(\.\d)?$/.test(t) ? Number(t) : null
  })
  const cdbm = computed((): number | null => (dbm.value === null ? null : Math.round(dbm.value * 10) * 10))
  const valid = computed(() => cdbm.value !== null && cdbm.value >= MIN_DBM * 100 && cdbm.value <= MAX_DBM * 100)
  const dirty = computed(() => touched.value && saved.value !== undefined && cdbm.value !== saved.value)
  watch(dirty, d => emit('update:dirty', d))

  // Show the reader's current power until the user starts editing.
  watch(saved, v => { if (typeof v === 'number' && !touched.value) text.value = fmt(v / 100) }, { immediate: true })

  const clamp = (v: number): number => Math.min(MAX_DBM, Math.max(MIN_DBM, Math.round(v * 10) / 10))
  const current = (): number => dbm.value ?? (saved.value ?? MIN_DBM * 100) / 100
  const step = (delta: number) => {
    touched.value = true
    const next = clamp(current() + delta)
    text.value = fmt(next)
    if (next <= MIN_DBM || next >= MAX_DBM) stopHold()
  }

  // Press and hold repeats the step; keyboard activation (click with detail 0) steps once.
  let holdDelay: number | undefined
  let holdRepeat: number | undefined
  function stopHold() {
    window.clearTimeout(holdDelay)
    window.clearInterval(holdRepeat)
  }
  const startHold = (delta: number) => {
    stopHold()
    step(delta)
    // A button disabled at the limit stops getting pointer events, so listen on the window too.
    window.addEventListener('pointerup', stopHold, { once: true })
    holdDelay = window.setTimeout(() => { holdRepeat = window.setInterval(() => step(delta), 90) }, 400)
  }
  const keyStep = (e: MouseEvent, delta: number) => { if (e.detail === 0) step(delta) }
  onUnmounted(stopHold)

  const onInput = (e: Event) => {
    touched.value = true
    text.value = (e.target as HTMLInputElement).value
  }
  // Leaving the field normalizes a valid value to one decimal (5 -> 5.0).
  const onBlur = () => { if (dbm.value !== null) text.value = fmt(dbm.value) }

  const atMin = computed(() => dbm.value !== null && dbm.value <= MIN_DBM)
  const atMax = computed(() => dbm.value !== null && dbm.value >= MAX_DBM)

  const mw = computed((): string => {
    if (!valid.value || cdbm.value === null) return ''
    const value = Math.pow(10, cdbm.value / 1000)
    return value >= 10 ? value.toFixed(0) : value.toFixed(1)
  })

  const applying = ref(false)
  const apply = async () => {
    if (!valid.value || !dirty.value || cdbm.value === null) return
    const value = cdbm.value
    applying.value = true
    try {
      await globalStore.updateReadPower(value)
      touched.value = false
      text.value = fmt(value / 100)
      emit('applied', value)
      globalStore.notify(`Read power set to ${fmt(value / 100)} dBm`, 'success')
    } catch {
      /* apiFetch already notified the error */
    } finally {
      applying.value = false
    }
  }

  const revert = () => {
    touched.value = false
    if (saved.value !== undefined) text.value = fmt(saved.value / 100)
  }

  const STEP_BTN = 'inline-flex w-11 shrink-0 items-center justify-center text-ink hover:bg-panel-strong active:bg-panel-strong disabled:opacity-40 disabled:hover:bg-transparent [@media(pointer:coarse)]:w-12 touch-manipulation select-none'
</script>

<template>
  <div class="card overflow-hidden py-4 px-4 md:px-6">
    <h2 class="text-base font-semibold">Read power</h2>

    <LoadingIcon v-if="saved === undefined" class="mx-auto my-6 h-7 w-7 animate-spin fill-transparent text-brand" />
    <template v-else>
      <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <!-- One joined control: minus, value, plus. -->
        <div class="flex h-11 items-stretch overflow-hidden rounded-lg border bg-panel-soft [@media(pointer:coarse)]:h-12"
          :class="valid ? 'border-line focus-within:border-accent' : 'border-crit ring-1 ring-crit/40'">
          <button type="button" :class="STEP_BTN" :disabled="applying || atMin" :aria-label="`Lower ${STEP_DBM} dBm`"
            @pointerdown.prevent="startHold(-STEP_DBM)" @pointerup="stopHold" @pointerleave="stopHold" @pointercancel="stopHold"
            @click="keyStep($event, -STEP_DBM)">
            <MinusIcon class="h-5 w-5" />
          </button>
          <label class="flex items-center gap-1.5 border-x border-line bg-panel px-3">
            <span class="sr-only">Read power in dBm</span>
            <input class="w-[4ch] bg-transparent text-right font-mono text-xl font-semibold tabular-nums text-ink outline-none"
              type="text" inputmode="decimal" maxlength="4" autocomplete="off"
              :value="text" :disabled="applying" :aria-invalid="!valid"
              @input="onInput" @blur="onBlur"
              @keydown.enter.prevent="apply()"
              @keydown.up.prevent="step(0.1)" @keydown.down.prevent="step(-0.1)">
            <span class="text-sm text-ink-faint">dBm</span>
          </label>
          <button type="button" :class="STEP_BTN" :disabled="applying || atMax" :aria-label="`Raise ${STEP_DBM} dBm`"
            @pointerdown.prevent="startHold(STEP_DBM)" @pointerup="stopHold" @pointerleave="stopHold" @pointercancel="stopHold"
            @click="keyStep($event, STEP_DBM)">
            <PlusIcon class="h-5 w-5" />
          </button>
        </div>
        <span class="font-mono text-sm text-ink-faint">
          <template v-if="mw">≈ {{ mw }} mW</template>
          <span class="ml-2 text-xs">{{ fmt(MIN_DBM) }} to {{ fmt(MAX_DBM) }} dBm</span>
        </span>
      </div>
      <p v-if="!valid" class="mt-2 text-sm text-crit">Enter a value from {{ fmt(MIN_DBM) }} to {{ fmt(MAX_DBM) }} dBm, with one decimal at most.</p>

      <p class="mt-3 text-sm text-ink-soft">
        More power reaches sensors farther away but heats the reader chip; when it gets hot the reader rests longer between reads, so values update less often.
        In a tight space a lower power can read more sensors.
      </p>

      <div v-if="dirty" class="mt-4 flex flex-wrap items-center justify-end gap-2">
        <span class="mr-auto font-mono text-xs text-ink-faint">Saved: {{ fmt((saved ?? 0) / 100) }} dBm</span>
        <button type="button" class="btn-ghost max-sm:flex-1" :disabled="applying" @click="revert()">Revert</button>
        <button type="button" class="btn-primary max-sm:flex-1" :disabled="applying || !valid" @click="apply()">
          <LoadingIcon v-if="applying" class="h-4 w-4 animate-spin fill-transparent" />
          <SendIcon v-else class="w-4" />
          Apply
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped></style>
