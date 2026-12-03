<script setup lang="ts">
  import { computed } from 'vue';
  import { useGlobalStore } from '@/stores/global';
  import { MenuCloseIcon, MenuOpenIcon, ThermometerIcon, TrendIcon } from '../icons';
  import ModeIndicator from './ModeIndicator.vue';
  import ThemeToggle from './ThemeToggle.vue';

  const globalStore = useGlobalStore();

  // Always a full page load of the webapp entry point; index.html because over Ethernet nginx sends "/" to the trend page.
  const HOME = `${import.meta.env.BASE_URL}index.html`
  const goHome = () => window.location.assign(HOME)

  // 'N/A' until the first reader_temp event; accept numeric strings too.
  const hasTemp = computed(() => globalStore.boardTemp !== '' && Number.isFinite(Number(globalStore.boardTemp)))
  const tempText = computed(() => (hasTemp.value ? String(globalStore.boardTemp) : '–'))
  // The number takes the throttle color; the banner under the top bar explains it.
  const tempClass = computed(() => (globalStore.thermalLevel > 1 ? 'text-crit' : globalStore.thermalLevel > 0 ? 'text-warn' : 'text-ink'))
</script>

<template>
  <nav class="fixed left-0 right-0 top-0 z-50 border-b border-line bg-panel px-3 py-2 xs:px-4 print:absolute">
    <div class="flex items-center justify-between gap-2">
      <div class="flex min-w-0 items-center">
        <button :aria-expanded="globalStore.showSideBar" aria-controls="sidebar" aria-label="Toggle navigation menu"
          @click="globalStore.showSideBar = !globalStore.showSideBar"
          class="mr-1 rounded-lg p-1.5 text-ink-soft xs:mr-2 hover:bg-panel-strong hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent print:hidden">
          <MenuOpenIcon v-if="!globalStore.showSideBar" class="w-7" />
          <MenuCloseIcon v-else class="w-7" />
        </button>
        <a :href="HOME" @click.prevent="goHome" class="flex items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          aria-label="FDX, reload the overview">
          <img src="@/assets/fdx_no_bg_logo_negro.png" class="h-8 xs:h-11 dark:hidden" alt="" />
          <img src="@/assets/fdx_no_bg_logo_blanco.png" class="hidden h-8 xs:h-11 dark:block" alt="" />
        </a>
      </div>

      <div class="flex shrink-0 items-center gap-1.5 xs:gap-2 sm:gap-3 print:hidden">
        <!-- Always visible: on narrow phones the logo shrinks instead of hiding the reader temperature. -->
        <div class="inline-flex items-center gap-1 rounded-lg border border-line bg-panel-soft px-2 py-1 xs:gap-1.5 xs:px-2.5"
          title="Reader temperature" data-test="board-temp">
          <ThermometerIcon class="h-4 w-4 text-ink-faint xs:h-5 xs:w-5" aria-hidden="true" />
          <span class="sr-only">Reader temperature</span>
          <span class="font-mono text-sm font-semibold" :class="tempClass">{{ tempText }}</span>
          <small v-if="hasTemp" class="text-ink-faint">°C</small>
        </div>
        <ModeIndicator />
        <!-- Mirrors the HS config button next to the theme toggle on the trend page. -->
        <a href="/trend/" aria-label="Trends" title="Trends"
          class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-panel-soft text-ink-soft hover:bg-panel-strong hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent print:hidden"
          data-test="trends-link">
          <TrendIcon class="h-5 w-5" aria-hidden="true" />
        </a>
        <ThemeToggle />
      </div>
    </div>
  </nav>
</template>

<style scoped></style>
