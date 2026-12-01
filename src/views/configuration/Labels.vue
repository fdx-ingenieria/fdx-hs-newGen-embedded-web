<script setup lang="ts">
  import { ILabelData, ISlotUsage, LABEL_SLOTS, LabelType } from '@/commons';
  import { CloseIcon, LoadingIcon, SendIcon } from '@/components/icons';
  import { PRESETS, PresetKey, applyLabelPreset } from '@/commons/installPresets';
  import { vLongPress } from '@/composables/longPress';
  import LabelTable from '@/components/labels/LabelTable.vue';
  import { useGlobalStore } from '@/stores/global'
  import { storeToRefs } from 'pinia';
  import { Ref, computed, onMounted, onUnmounted, ref, watch } from 'vue'
  import { onBeforeRouteLeave } from 'vue-router';

  const globalStore = useGlobalStore()

  const TYPES = Object.values(LabelType)
  const availableLabels: Ref<ILabelData> = ref({ equipment: [], location: [], position: [] })
  const activeTab = ref<LabelType>(LabelType.EQUIPMENT)
  const hasUnsavedChanges = ref(false)
  const loadingData = ref(true)
  const savingData = ref(false)
  const { getAvailableLabels, getConfiguredSensors, getConfiguredAlarms } = storeToRefs(globalStore)

  watch(getAvailableLabels, () => {
    // force deep copy
    availableLabels.value = JSON.parse(JSON.stringify(globalStore.getAvailableLabels))
  })

  // Saved sensors and alarms per slot of each list; an alarm counts once per slot it watches.
  const usage = computed((): Record<LabelType, ISlotUsage[]> => {
    const out: Record<LabelType, ISlotUsage[]> = { equipment: [], location: [], position: [] }
    const bump = (type: LabelType, index: number | undefined, key: keyof ISlotUsage) => {
      if (!index) return
      const u = out[type][index] ?? (out[type][index] = { sensors: 0, alarms: 0 })
      u[key]++
    }
    getConfiguredSensors.value.forEach(s => {
      bump(LabelType.EQUIPMENT, s.config.equipment, 'sensors')
      bump(LabelType.LOCATION, s.config.location, 'sensors')
      bump(LabelType.POSITION, s.config.position, 'sensors')
    })
    getConfiguredAlarms.value.forEach(a => {
      new Set(a.fields.map(f => f.equipment)).forEach(i => bump(LabelType.EQUIPMENT, i, 'alarms'))
      new Set(a.fields.map(f => f.location)).forEach(i => bump(LabelType.LOCATION, i, 'alarms'))
    })
    return out
  })

  const usedBy = (type: LabelType, index: number): number => {
    const u = usage.value[type][index]
    return u ? u.sensors + u.alarms : 0
  }
  const usageText = (type: LabelType, index: number): string => {
    const u = usage.value[type][index]
    if (!u) return ''
    const part = (n: number, w: string) => (n ? `${n} ${w}${n === 1 ? '' : 's'}` : '')
    return [part(u.sensors, 'sensor'), part(u.alarms, 'alarm')].filter(Boolean).join(' and ')
  }

  const namedCount = (type: LabelType): number => availableLabels.value[type].filter((l, i) => i > 0 && !!l).length

  // How a sensor's place reads with the first named slot of each list.
  const preview = computed(() => TYPES.map(type => ({
    type,
    name: availableLabels.value[type].find((l, i) => i > 0 && !!l) ?? '',
  })))

  const editLabel = (type: LabelType, index: number, value: string) => {
    availableLabels.value[type][index] = value
    hasUnsavedChanges.value = JSON.stringify(globalStore.getAvailableLabels) !== JSON.stringify(availableLabels.value)
  }

  const addLabel = (type: LabelType) => {
    if (availableLabels.value[type].length - 1 >= LABEL_SLOTS[type]) return
    availableLabels.value[type].push('')
    hasUnsavedChanges.value = true
  }

  // Only the trailing slot can go: sensors and alarms store slot numbers, so removing one in the middle would shift them.
  const removeLastLabel = (type: LabelType) => {
    const list = availableLabels.value[type]
    if (list.length <= 1) return
    const index = list.length - 1
    if (usedBy(type, index) && !window.confirm(
      `Slot ${index}${list[index] ? ` (${list[index]})` : ''} is used by ${usageText(type, index)}. Remove it anyway? They will show no ${type}.`)) return
    list.pop()
    hasUnsavedChanges.value = true
  }

  const hasDuplicateLabel = (labels: string[]): boolean => {
    const noEmpty = labels.filter(label => label !== '');
    const uniqueLabels = new Set(noEmpty);

    return noEmpty.length !== uniqueLabels.size;
  };

  const hasAnyDuplicateLabel = computed((): boolean => TYPES.some(type => hasDuplicateLabel(availableLabels.value[type])))

  // Used slots left without a name; removed ones were already confirmed when removed.
  const emptiedInUse = computed(() => TYPES.flatMap(type => availableLabels.value[type]
    .map((name, index) => ({ type, index, name }))
    .filter(s => s.index > 0 && !s.name && usedBy(type, s.index))))

  const saveLabel = () => {
    if (emptiedInUse.value.length) {
      const list = emptiedInUse.value.map(s => `${s.type} slot ${s.index} (${usageText(s.type, s.index)})`).join('\n')
      if (!window.confirm(`These slots are in use and have no name:\n${list}\n\nSave anyway? Their sensors will show no name.`)) return
    }
    savingData.value = true
    globalStore.updateLabels(availableLabels.value)
      .then(() => hasUnsavedChanges.value = false)
      .finally(() => savingData.value = false)
  }

  const showPresets = ref(false)
  const loadPreset = (key: PresetKey) => {
    availableLabels.value = applyLabelPreset(availableLabels.value, key)
    hasUnsavedChanges.value = true
    showPresets.value = false
    globalStore.notify('Preset loaded: review the names and save', 'success')
  }

  const discardChanges = () => {
    availableLabels.value = JSON.parse(JSON.stringify(globalStore.getAvailableLabels))
    hasUnsavedChanges.value = false
  }

  // Phones and tablets show one list at a time as tabs; arrows, Home and End move between them.
  const onTabKey = (e: KeyboardEvent, i: number) => {
    const last = TYPES.length - 1
    const next = e.key === 'ArrowRight' ? (i === last ? 0 : i + 1)
      : e.key === 'ArrowLeft' ? (i === 0 ? last : i - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : -1
    if (next < 0) return
    e.preventDefault()
    activeTab.value = TYPES[next]
    document.getElementById(`labels-tab-${TYPES[next]}`)?.focus()
  }

  const getTabClass = (type: LabelType) => {
    if (type === activeTab.value) {
      return 'border-brand text-brand active'
    }
    return 'border-transparent text-ink-faint hover:text-ink hover:border-line'
  }

  const preventUnsaved = (e: BeforeUnloadEvent) => {
    if (!hasUnsavedChanges.value) return
    e.preventDefault()
    e.returnValue = ""
  }

  onBeforeRouteLeave((_to, _from, next) => {
    if (hasUnsavedChanges.value && !window.confirm('Leave without saving your label changes?')) {
      return
    }
    next()
  })

  onMounted(async () => {
    window.addEventListener("beforeunload", preventUnsaved)
    try {
      // Sensors before alarms (alarms resolve their sensors); both only feed the usage counts.
      await globalStore.loadLabels()
      await globalStore.loadSensors()
      await globalStore.loadAlarms()
    } catch {
      // apiFetch already showed the error.
    } finally {
      loadingData.value = false
    }
  })

  onUnmounted(() => {
    window.removeEventListener("beforeunload", preventUnsaved);
  })
</script>

<template>
  <section class="antialiased">
    <div class="mx-auto mb-6">
      <!-- Ctrl+Shift+double click (or long press) opens the hidden installation presets. -->
      <p class="mb-3 select-none text-sm text-ink-soft [-webkit-touch-callout:none]"
        v-on:dblclick.shift.ctrl="showPresets = !showPresets"
        v-long-press="() => showPresets = !showPresets">
        Names shown for each slot. Sensors and alarms store the slot number, so renaming a slot renames it everywhere.
      </p>

      <p class="mb-4 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-ink-faint" aria-label="Preview of a sensor's place">
        <span class="mr-1">A sensor reads like</span>
        <template v-for="(p, i) in preview" :key="p.type">
          <span v-if="i" class="text-ink-faint" aria-hidden="true">·</span>
          <span class="rounded-md px-2 py-0.5"
            :class="p.name ? 'bg-panel-soft font-medium text-ink ring-1 ring-line' : 'border border-dashed border-line capitalize italic'">{{ p.name || p.type }}</span>
        </template>
      </p>

      <div v-if="showPresets" class="card mb-4 p-4">
        <div class="mb-1 flex items-center justify-between gap-2">
          <h3 class="text-base font-semibold text-ink">Installation presets</h3>
          <button type="button" class="rounded-md p-1 text-ink-faint hover:text-ink" aria-label="Close presets"
            @click="showPresets = false"><CloseIcon class="h-5 w-5" /></button>
        </div>
        <p class="mb-3 text-sm text-ink-faint">Fills the three lists with the names used in the field. Nothing is saved until you press Save labels.</p>
        <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <button v-for="p in PRESETS" :key="p.key" type="button" @click="loadPreset(p.key)"
            class="rounded-lg border border-line bg-panel-soft p-3 text-left hover:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            <span class="block font-semibold text-ink">{{ p.title }}</span>
            <span class="mt-1 block text-sm text-ink-soft">{{ p.labels.equipment.join(', ') }}</span>
            <span class="block text-sm text-ink-soft">{{ p.labels.location.join(', ') }}</span>
            <span class="block text-sm text-ink-soft">{{ p.labels.position.join(', ') }}</span>
          </button>
        </div>
      </div>

      <!-- One DOM for both layouts: tabs below lg, three cards side by side from lg. -->
      <div class="max-lg:card max-lg:overflow-hidden lg:grid lg:grid-cols-3 lg:gap-4">
        <div class="flex border-b border-line px-2 text-sm font-semibold lg:hidden" role="tablist" aria-label="Label lists">
          <button v-for="(type, i) in TYPES" :key="type" :id="`labels-tab-${type}`" type="button" role="tab"
            :aria-selected="activeTab === type" :aria-controls="`labels-panel-${type}`" :tabindex="activeTab === type ? 0 : -1"
            class="flex flex-1 items-center justify-center gap-1.5 border-b-2 px-2 py-3 capitalize focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
            :class="getTabClass(type)"
            @click="activeTab = type" @keydown="onTabKey($event, i)">
            {{ type }}
            <span class="font-mono text-[11px] font-normal text-ink-faint">{{ namedCount(type) }}/{{ LABEL_SLOTS[type] }}</span>
            <span v-if="hasDuplicateLabel(availableLabels[type])" class="h-2 w-2 shrink-0 rounded-full bg-crit" title="Has duplicate names"></span>
            <span v-if="hasDuplicateLabel(availableLabels[type])" class="sr-only">, has duplicate names</span>
          </button>
        </div>
        <div v-for="type in TYPES" :key="type" :id="`labels-panel-${type}`" role="tabpanel" :aria-labelledby="`labels-tab-${type}`"
          class="lg:card lg:overflow-hidden" :class="{ 'max-lg:hidden': activeTab !== type }">
          <div class="panel-head max-lg:hidden">
            <h3 class="capitalize">{{ type }}</h3>
            <span class="font-mono text-xs text-ink-faint" :title="`${namedCount(type)} named slots, the device publishes up to ${LABEL_SLOTS[type]}`">
              {{ namedCount(type) }} named · {{ LABEL_SLOTS[type] }} max
            </span>
          </div>
          <LoadingIcon v-if="loadingData" class="w-8 h-8 animate-spin text-fdx-red fill-transparent mx-auto my-4" />
          <LabelTable v-else :availableLabels="availableLabels[type]" :labelType="type"
            :usage="usage[type]" :max="LABEL_SLOTS[type]"
            @edit="editLabel" @add="addLabel" @removeLast="removeLastLabel" />
        </div>
      </div>

      <!-- Sticks to the bottom of the view while there is something to save. -->
      <div v-if="hasUnsavedChanges"
        class="card sticky bottom-4 mt-4 flex flex-wrap items-center gap-3 border-l-4 p-3"
        :class="hasAnyDuplicateLabel ? 'border-l-crit' : emptiedInUse.length ? 'border-l-warn' : 'border-l-accent'" role="status">
        <p class="flex-1 text-sm font-medium" :class="hasAnyDuplicateLabel ? 'text-crit' : 'text-ink'">
          {{ hasAnyDuplicateLabel ? 'Fix the duplicate names before saving.'
            : emptiedInUse.length ? `You have unsaved changes; ${emptiedInUse.length} slot${emptiedInUse.length > 1 ? 's' : ''} in use will have no name.`
            : 'You have unsaved label changes.' }}
        </p>
        <button type="button" class="btn-ghost" :disabled="savingData" @click="discardChanges()">Discard</button>
        <button type="button" class="btn-primary" :disabled="savingData || hasAnyDuplicateLabel" @click="saveLabel()">
          <LoadingIcon v-if="savingData" class="h-4 w-4 animate-spin fill-transparent" />
          <SendIcon v-else class="w-4" />
          Save labels
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped></style>
