<script setup lang="ts">
  import Breadcrumb from './components/navigation/Breadcrumb.vue';
  import NavBar from './components/navigation/NavBar.vue';
  import LeftSideBar from './components/navigation/LeftSideBar.vue';
  import ToastNotifications from './components/ToastNotifications.vue';
  import { AlertIcon } from './components/icons';
  import { computed, onMounted, onBeforeUnmount } from 'vue';
  import { useRoute } from 'vue-router';
  import { useGlobalStore } from './stores/global';

  const globalStore = useGlobalStore()
  const route = useRoute()

  // The Installation view shows its own status; every other view gets the banner.
  const showInstallBanner = computed(() => globalStore.getInstallActive && route.name !== 'Installation')

  // Thermal throttle: the measure period from the backend already includes the factor.
  const throttleFactor = computed(() => (globalStore.thermalLevel > 0 ? 2 ** globalStore.thermalLevel : 0))
  const fmtPeriod = (sec: number): string => {
    const s = Math.round(sec)
    if (s < 60) return `${s} s`
    return s % 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s / 60} min`
  }
  const throttleText = computed(() => {
    const period = globalStore.getMeasurePeriodS
    const temp = typeof globalStore.boardTemp === 'number' ? ` (${globalStore.boardTemp} °C)` : ''
    return period
      ? `Reader hot${temp}: measuring every ${fmtPeriod(period)} instead of ${fmtPeriod(period / throttleFactor.value)} to cool down.`
      : `Reader hot${temp}: measuring ${throttleFactor.value} times less often to cool down.`
  })
  async function stopInstall(): Promise<void> {
    try { await globalStore.stopInstallMode() } catch { /* apiFetch already showed the error */ }
  }

  onMounted(() => {
    globalStore.startMonitoring()
  })

  onBeforeUnmount(() => {
    globalStore.stopMonitoring()
  })
</script>

<template>
  <div class="app-grid antialiased bg-app text-ink min-h-screen min-w-[320px]">
    <NavBar />
    <LeftSideBar />
    <ToastNotifications />
    <main class="p-4 h-auto pt-20"
      :class="{'desktop:lg:ml-64': globalStore.showSideBar}">
      <Breadcrumb />
      <!-- Antenna fault: shown on every view, not just System, because it stops the
           unit measuring altogether — a toast on one screen would be missed. -->
      <div v-if="globalStore.readerFault"
        class="flex items-center p-4 mb-4 text-crit rounded-lg bg-crit-soft" role="alert">
        <AlertIcon class="flex-none w-5 mr-3" />
        <div class="ml-3 text-sm font-medium">
          {{ globalStore.readerFaultMessage }}
          Detection retries automatically.
        </div>
      </div>
      <div v-if="throttleFactor" role="status" data-test="thermal-throttle"
        class="mb-4 flex items-start gap-3 rounded-lg border px-4 py-3 text-sm text-ink"
        :class="globalStore.thermalLevel > 1 ? 'border-crit/40 bg-crit-soft' : 'border-warn/40 bg-warn-soft'">
        <AlertIcon class="mt-0.5 h-4 w-4 shrink-0" :class="globalStore.thermalLevel > 1 ? 'text-crit' : 'text-warn'" aria-hidden="true" />
        <span>{{ throttleText }}</span>
      </div>
      <div v-if="showInstallBanner" role="status"
        class="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-warn/40 bg-warn-soft px-4 py-3 text-sm text-ink">
        <span class="min-w-0 flex-1">
          <span class="font-semibold text-warn">Installation mode is on.</span>
          Measuring, alarms and Modbus are paused until it stops.
        </span>
        <span class="flex gap-2">
          <router-link :to="{ name: 'Installation' }" class="btn-ghost !px-3 !py-1.5">Open</router-link>
          <button type="button" class="btn-danger !px-3 !py-1.5" @click="stopInstall">Stop</button>
        </span>
      </div>
      <router-view v-slot="{ Component }">
        <component :is="Component" />
      </router-view>
    </main>
  </div>
</template>

<style scoped></style>
