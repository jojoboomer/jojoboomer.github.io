<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  watch,
} from "vue";
import type { Component } from "vue";
import { Briefcase, GraduationCap, Laptop } from "lucide-vue-next";
import type { ExperienceEntry, ExperienceIcon } from "../../types/experience";
import {
  buildOrbitLayout,
  type OrbitDirection,
  type OrbitEvent,
} from "./orbitLayout";

interface Props {
  items: ExperienceEntry[];
  /** Multiplier for orbit speed (2 = twice as fast). */
  speed?: number;
  /** "alternate" reverses every other ring. */
  direction?: OrbitDirection;
  /** Hide the year labels when the timeline is used without chrome. */
  showYears?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  speed: 1,
  direction: "same",
  showYears: true,
});

const iconMap: Record<ExperienceIcon, Component> = {
  briefcase: Briefcase,
  graduation: GraduationCap,
  laptop: Laptop,
};

const uid = useId();
const detailId = computed(() => `orbit-detail-${uid}`);

const layout = computed(() =>
  buildOrbitLayout(props.items, {
    speed: props.speed,
    direction: props.direction,
  }),
);
const events = computed(() => layout.value.events);
const rings = computed(() => layout.value.rings);
const total = computed(() => events.value.length);
const totalLabel = computed(() => String(total.value).padStart(2, "0"));

const rootEl = ref<HTMLElement | null>(null);
const detailEl = ref<HTMLElement | null>(null);

const initialEventIndex = Math.max(events.value.length - 1, 0);
const selectedId = ref<string | null>(
  events.value[initialEventIndex]?.id ?? null,
);
const focusedIndex = ref(initialEventIndex);
const hoveredYear = ref<string | null>(null);
const pointerPaused = ref(false);
const focusPaused = ref(false);

const selectedEvent = computed(
  () => events.value.find((event) => event.id === selectedId.value) ?? null,
);
const selectedNumber = computed(() =>
  selectedEvent.value
    ? String(selectedEvent.value.index + 1).padStart(2, "0")
    : "",
);
const activeYear = computed(() => selectedEvent.value?.year ?? null);
const highlightedYear = computed(() => hoveredYear.value ?? activeYear.value);

const viewActive = ref(false);
const inView = ref(true);
const reducedMotion = ref(false);

let viewRoot: HTMLElement | null = null;
let motionQuery: MediaQueryList | null = null;
let observer: IntersectionObserver | null = null;

const isRunning = computed(
  () =>
    viewActive.value &&
    inView.value &&
    !selectedId.value &&
    !pointerPaused.value &&
    !focusPaused.value &&
    !reducedMotion.value,
);

const eventLabel = (event: OrbitEvent) =>
  `${event.period}: ${event.role}${event.company ? ` at ${event.company}` : ""}`;

const onViewChange = (event: Event) => {
  const detail = (event as CustomEvent<{ view?: string }>).detail;
  viewActive.value = detail?.view
    ? detail.view === "orbit"
    : viewRoot?.dataset.view === "orbit";
};

const onMotionChange = (event: MediaQueryListEvent) => {
  reducedMotion.value = event.matches;
};

onMounted(() => {
  const root = rootEl.value;
  viewRoot = root?.closest<HTMLElement>("[data-experience-view-root]") ?? null;
  viewActive.value = viewRoot ? viewRoot.dataset.view === "orbit" : true;
  viewRoot?.addEventListener("experience-view", onViewChange);
  document.addEventListener("pointerdown", onDocumentPointerDown);

  motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  reducedMotion.value = motionQuery.matches;
  motionQuery.addEventListener("change", onMotionChange);

  if ("IntersectionObserver" in window && root) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) inView.value = entry.isIntersecting;
      },
      { threshold: 0.05 },
    );
    observer.observe(root);
  }
});

onBeforeUnmount(() => {
  viewRoot?.removeEventListener("experience-view", onViewChange);
  document.removeEventListener("pointerdown", onDocumentPointerDown);
  observer?.disconnect();
  motionQuery?.removeEventListener("change", onMotionChange);
});

watch(events, (list) => {
  if (
    selectedId.value &&
    !list.some((event) => event.id === selectedId.value)
  ) {
    selectedId.value = null;
  }
  focusedIndex.value = Math.min(
    focusedIndex.value,
    Math.max(list.length - 1, 0),
  );
});

const isHoverPointer = (event: PointerEvent) => event.pointerType !== "touch";

const onYearEnter = (event: PointerEvent, year: string) => {
  if (isHoverPointer(event)) hoveredYear.value = year;
};

const onYearLeave = (event: PointerEvent) => {
  if (isHoverPointer(event)) hoveredYear.value = null;
};

const onNodeEnter = (event: PointerEvent, item: OrbitEvent) => {
  if (!isHoverPointer(event)) return;
  pointerPaused.value = true;
  hoveredYear.value = item.year;
};

const onNodeLeave = (event: PointerEvent) => {
  if (!isHoverPointer(event)) return;
  pointerPaused.value = false;
  hoveredYear.value = null;
};

const onNodeFocus = (item: OrbitEvent) => {
  focusedIndex.value = item.index;
  focusPaused.value = true;
};

const onNodeBlur = () => {
  focusPaused.value = false;
};

const selectEvent = (item: OrbitEvent) => {
  focusedIndex.value = item.index;
  selectedId.value = item.id;
};

const selectYear = (year: string) => {
  const firstEvent = events.value.find((event) => event.year === year);
  if (firstEvent) selectEvent(firstEvent);
};

const focusEventNode = async (id: string) => {
  await nextTick();
  rootEl.value
    ?.querySelector<HTMLButtonElement>(`[data-orbit-event="${id}"]`)
    ?.focus();
};

const clearSelection = async (restoreFocus = true) => {
  const id = selectedId.value;
  if (!id) return;

  const index = events.value.findIndex((event) => event.id === id);
  const focusInDetail =
    detailEl.value !== null && detailEl.value.contains(document.activeElement);

  selectedId.value = null;

  if (restoreFocus && focusInDetail && index >= 0) {
    focusedIndex.value = index;
    await focusEventNode(id);
  }
};

const onDocumentPointerDown = (event: PointerEvent) => {
  if (!selectedId.value || !(event.target instanceof Element)) return;

  const target = event.target;
  const clickedControl = target.closest(
    "[data-orbit-event], [data-orbit-step], [data-orbit-year]",
  );
  const clickedDetail = detailEl.value?.contains(target) ?? false;
  const clickedViewControl = target.closest("[data-experience-view-control]");
  const clickedOutsideTimeline =
    !rootEl.value?.contains(target) && !clickedViewControl;

  if (
    clickedOutsideTimeline ||
    (!clickedControl && !clickedDetail && !clickedViewControl)
  ) {
    void clearSelection(false);
  }
};

const step = (delta: number) => {
  const list = events.value;
  if (list.length === 0) return;

  const currentIndex = selectedEvent.value?.index ?? -1;
  const base = currentIndex >= 0 ? currentIndex : 0;
  const nextIndex = (base + delta + list.length) % list.length;
  const next = list[nextIndex];

  focusedIndex.value = nextIndex;
  selectedId.value = next.id;
};

const onNodeKeydown = (event: KeyboardEvent, index: number) => {
  const list = events.value;
  if (list.length === 0) return;

  let nextIndex: number | null = null;
  switch (event.key) {
    case "ArrowRight":
    case "ArrowDown":
      nextIndex = (index + 1) % list.length;
      break;
    case "ArrowLeft":
    case "ArrowUp":
      nextIndex = (index - 1 + list.length) % list.length;
      break;
    case "Home":
      nextIndex = 0;
      break;
    case "End":
      nextIndex = list.length - 1;
      break;
    default:
      return;
  }

  event.preventDefault();
  const next = list[nextIndex];
  focusedIndex.value = nextIndex;
  void focusEventNode(next.id);
};

const onRootKeydown = (event: KeyboardEvent) => {
  if (event.key !== "Escape" || !selectedId.value) return;
  event.stopPropagation();
  void clearSelection();
};
</script>

<template>
  <div
    ref="rootEl"
    class="orbit-timeline grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,min(440px,45%))] lg:gap-10"
    role="group"
    aria-label="Experience orbit timeline"
    @keydown="onRootKeydown"
  >
    <div
      class="orbit-stage relative mx-auto aspect-square w-full max-w-[440px] select-none lg:order-2"
      :data-running="String(isRunning)"
    >
      <div
        class="orbit-glow pointer-events-none absolute inset-0"
        aria-hidden="true"
      ></div>

      <svg
        viewBox="0 0 600 600"
        class="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <g>
          <circle
            v-for="ring in rings"
            :key="ring.year"
            cx="300"
            cy="300"
            :r="ring.radius"
            pathLength="1"
            fill="none"
            stroke="currentColor"
            stroke-width="1"
            class="orbit-ring"
            :class="{
              'is-highlighted': highlightedYear === ring.year,
              'is-active': activeYear === ring.year,
            }"
            :data-year="ring.year"
            :style="`--i: ${ring.index};`"
          />
        </g>
      </svg>

      <template v-if="showYears">
        <button
          v-for="ring in rings"
          :key="ring.year"
          type="button"
          class="orbit-year absolute left-1/2 top-1/2 z-20 cursor-pointer whitespace-nowrap border-0 bg-transparent p-0 font-mono text-label font-medium uppercase tracking-[0.08em] text-black/40 dark:text-white/40"
          :class="{
            'is-highlighted': highlightedYear === ring.year,
            'is-active': activeYear === ring.year,
          }"
          :style="`--i: ${ring.index}; left: calc(50% + ${ring.labelX}%); top: calc(50% + ${ring.labelY}%);`"
          :data-orbit-year="ring.year"
          :aria-label="`Show ${ring.year} experience`"
          @click="selectYear(ring.year)"
          @pointerenter="onYearEnter($event, ring.year)"
          @pointerleave="onYearLeave($event)"
        >
          {{ ring.year }}
        </button>
      </template>

      <div
        class="orbit-hub pointer-events-none absolute left-1/2 top-1/2 z-10 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center"
        aria-hidden="true"
      >
        <span class="orbit-hub-core size-3.5 rounded-full"></span>
      </div>

      <div
        v-for="ring in rings"
        :key="ring.year"
        class="orbit-layer absolute inset-0"
        :style="`--i: ${ring.index}; --duration: ${ring.duration}s; --orbit-direction: ${ring.direction};`"
      >
        <button
          v-for="item in ring.nodes"
          :key="item.id"
          type="button"
          class="orbit-node absolute"
          :class="{
            'is-year-hover': highlightedYear === item.year,
            'is-selected': selectedId === item.id,
          }"
          :style="`left: calc(50% + ${item.dx}%); top: calc(50% + ${item.dy}%); --i: ${ring.index};`"
          :data-orbit-event="item.id"
          :data-year="item.year"
          :tabindex="focusedIndex === item.index ? 0 : -1"
          :aria-label="eventLabel(item)"
          :aria-pressed="String(selectedId === item.id)"
          :aria-controls="detailId"
          @click="selectEvent(item)"
          @focus="onNodeFocus(item)"
          @blur="onNodeBlur"
          @pointerenter="onNodeEnter($event, item)"
          @pointerleave="onNodeLeave($event)"
          @keydown="onNodeKeydown($event, item.index)"
        >
          <span
            class="orbit-node-upright"
            :style="`--duration: ${ring.duration}s; --orbit-direction: ${ring.direction};`"
          >
            <span class="orbit-node-dot">
              <component
                :is="iconMap[item.icon ?? 'briefcase']"
                class="orbit-node-icon"
                aria-hidden="true"
              />
            </span>
          </span>
        </button>
      </div>
    </div>

    <div
      :id="detailId"
      ref="detailEl"
      class="orbit-detail w-full lg:order-1 lg:pt-6"
      aria-live="polite"
    >
      <article v-if="selectedEvent" class="orbit-description">
        <div class="flex items-start justify-between gap-4">
          <div class="min-w-0">
            <p
              class="font-mono text-caption font-medium tracking-[0.06em] text-black/55 dark:text-white/55"
            >
              {{ selectedEvent.period }}
            </p>
            <h3
              class="mt-3 font-sans text-title font-medium text-black dark:text-white"
            >
              {{ selectedEvent.role }}
            </h3>
            <p
              v-if="selectedEvent.company || selectedEvent.location"
              class="mt-2 font-sans text-body text-black/50 dark:text-white/50"
            >
              {{ selectedEvent.company }}
              <span
                v-if="selectedEvent.company && selectedEvent.location"
                class="mx-1 text-black/25 dark:text-white/25"
                aria-hidden="true"
              >
                ·
              </span>
              {{ selectedEvent.location }}
            </p>
          </div>
          <span
            class="shrink-0 font-mono text-caption tabular-nums text-black/35 dark:text-white/35"
          >
            {{ selectedNumber }} / {{ totalLabel }}
          </span>
        </div>

        <div
          v-if="selectedEvent.description?.length"
          class="mt-5 space-y-3 font-sans text-body text-black/65 dark:text-white/65"
        >
          <p v-for="paragraph in selectedEvent.description" :key="paragraph">
            {{ paragraph }}
          </p>
        </div>

        <ul
          v-if="selectedEvent.stack?.length"
          class="mt-5 flex flex-wrap gap-x-3 gap-y-1"
          aria-label="Technologies"
        >
          <li
            v-for="tech in selectedEvent.stack"
            :key="tech"
            class="font-mono text-label text-black/45 dark:text-white/45"
          >
            {{ tech }}
          </li>
        </ul>

        <div v-if="total > 1" class="mt-6 flex items-center gap-5">
          <button
            type="button"
            class="orbit-step font-mono text-label font-medium uppercase tracking-[0.08em] text-black/50 hover:text-black dark:text-white/50 dark:hover:text-white"
            data-orbit-step="-1"
            @click="step(-1)"
          >
            ← Prev
          </button>
          <button
            type="button"
            class="orbit-step font-mono text-label font-medium uppercase tracking-[0.08em] text-black/50 hover:text-black dark:text-white/50 dark:hover:text-white"
            data-orbit-step="1"
            @click="step(1)"
          >
            Next →
          </button>
        </div>
      </article>

      <div v-else class="orbit-placeholder">
        <span
          class="block font-mono text-label font-medium uppercase tracking-[0.08em] text-black/40 dark:text-white/40"
        >
          Select a node
        </span>
        <p
          class="mt-3 max-w-[19rem] font-sans text-body text-black/55 dark:text-white/55"
        >
          Choose a milestone in the orbit to read its details.
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.orbit-timeline {
  --orbit-bg: #f0f0f0;
  --orbit-ring: rgba(0, 0, 0, 0.12);
  --orbit-ring-highlight: rgba(0, 0, 0, 0.55);
  --orbit-year-highlight: #000;
  --orbit-glow: rgba(0, 0, 0, 0.045);
  --orbit-node-border: rgba(0, 0, 0, 0.15);
  --orbit-node-fg: rgba(0, 0, 0, 0.58);
  --orbit-node-border-hover: rgba(0, 0, 0, 0.42);
  --orbit-node-fg-hover: #000;
  --orbit-selected-bg: #000;
  --orbit-selected-fg: #fff;
  --orbit-selected-halo: rgba(0, 0, 0, 0.08);
  --orbit-focus: #bb251a;
}

.dark .orbit-timeline {
  --orbit-bg: #0d1717;
  --orbit-ring: rgba(255, 255, 255, 0.16);
  --orbit-ring-highlight: rgba(255, 255, 255, 0.7);
  --orbit-year-highlight: #fff;
  --orbit-glow: rgba(255, 255, 255, 0.06);
  --orbit-node-border: rgba(255, 255, 255, 0.18);
  --orbit-node-fg: rgba(255, 255, 255, 0.6);
  --orbit-node-border-hover: rgba(255, 255, 255, 0.45);
  --orbit-node-fg-hover: #fff;
  --orbit-selected-bg: #fff;
  --orbit-selected-fg: #000;
  --orbit-selected-halo: rgba(255, 255, 255, 0.1);
  --orbit-focus: #fc6d63;
}

.orbit-glow {
  background: radial-gradient(
    circle at 50% 50%,
    var(--orbit-glow) 0%,
    transparent 72%
  );
}

.orbit-ring {
  color: var(--orbit-ring);
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  opacity: 0;
  animation: orbit-draw 1.1s cubic-bezier(0.2, 0.7, 0.2, 1) forwards;
  animation-delay: calc(var(--i, 0) * 0.14s + 0.05s);
  transition:
    color 0.3s ease,
    stroke-width 0.3s ease;
}
.orbit-ring.is-highlighted,
.orbit-ring.is-active {
  color: var(--orbit-ring-highlight);
  stroke-width: 1.4;
}

.orbit-year {
  transform: translate(-50%, calc(-50% - 0.55rem));
  user-select: none;
  opacity: 0;
  animation: orbit-fade-in 0.6s ease forwards;
  animation-delay: calc(var(--i, 0) * 0.14s + 0.35s);
  transition: color 0.25s ease;
}
.orbit-year.is-highlighted,
.orbit-year.is-active {
  color: var(--orbit-year-highlight);
}
.orbit-year:focus-visible {
  outline: 2px solid var(--orbit-focus);
  outline-offset: 2px;
}

.orbit-hub {
  opacity: 0;
  animation: orbit-fade-in 0.7s ease forwards;
  animation-delay: 0.45s;
}
.orbit-hub-core {
  position: relative;
  display: block;
  width: 1.15rem;
  height: 1.15rem;
  border-radius: 47% 53% 61% 39% / 45% 44% 56% 55%;
  background: radial-gradient(
    circle at 34% 28%,
    #ffffff 0%,
    #b9c3c0 31%,
    #667471 69%,
    #283532 100%
  );
  box-shadow:
    inset -2px -2px 4px rgba(0, 0, 0, 0.24),
    0 0 14px rgba(187, 37, 26, 0.16);
  animation: orbit-pulse 3.8s ease-in-out infinite;
}
.orbit-hub-core::before {
  position: absolute;
  inset: -0.45rem;
  border: 1px solid rgba(187, 37, 26, 0.16);
  border-radius: 50%;
  content: "";
  animation: orbit-pulse-ring 3.8s ease-out infinite;
}
.dark .orbit-hub-core {
  box-shadow:
    inset -2px -2px 4px rgba(0, 0, 0, 0.35),
    0 0 16px rgba(252, 109, 99, 0.18);
}
.dark .orbit-hub-core::before {
  border-color: rgba(252, 109, 99, 0.2);
}

.orbit-layer {
  pointer-events: none;
  transform-origin: 50% 50%;
  animation: orbit-spin var(--duration, 120s) linear infinite;
  animation-direction: var(--orbit-direction, normal);
  animation-play-state: paused;
  will-change: transform;
}

.orbit-node {
  pointer-events: auto;
  width: 2.75rem;
  height: 2.75rem;
  margin: 0;
  padding: 0;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 9999px;
  background: transparent;
  color: inherit;
  appearance: none;
  cursor: pointer;
  transform: translate(-50%, -50%);
  opacity: 0;
  animation: orbit-node-in 0.5s ease forwards;
  animation-delay: calc(var(--i, 0) * 0.14s + 0.6s);
  -webkit-tap-highlight-color: transparent;
}
.orbit-node-upright {
  display: grid;
  place-items: center;
  transform-origin: center;
  animation: orbit-counter var(--duration, 120s) linear infinite;
  animation-direction: var(--orbit-direction, normal);
  animation-play-state: paused;
}
.orbit-node-dot {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: 9999px;
  border: 1px solid var(--orbit-node-border);
  background-color: var(--orbit-bg);
  color: var(--orbit-node-fg);
  transition:
    transform 0.25s cubic-bezier(0.2, 0.7, 0.2, 1),
    border-color 0.25s ease,
    background-color 0.25s ease,
    color 0.25s ease,
    box-shadow 0.25s ease;
}
.orbit-node-icon {
  width: 0.95rem;
  height: 0.95rem;
}
.orbit-node:hover .orbit-node-dot,
.orbit-node.is-year-hover .orbit-node-dot {
  transform: scale(1.08);
  border-color: var(--orbit-node-border-hover);
  color: var(--orbit-node-fg-hover);
}
.orbit-node.is-selected {
  z-index: 5;
}
.orbit-node.is-selected .orbit-node-dot {
  background-color: var(--orbit-selected-bg);
  border-color: var(--orbit-selected-bg);
  color: var(--orbit-selected-fg);
  transform: scale(1.12);
  box-shadow: 0 0 0 5px var(--orbit-selected-halo);
}
.orbit-node:focus-visible {
  outline: none;
}
.orbit-node:focus-visible .orbit-node-dot {
  box-shadow:
    0 0 0 2px var(--orbit-bg),
    0 0 0 4px var(--orbit-focus);
}

.orbit-stage[data-running="true"] .orbit-layer,
.orbit-stage[data-running="true"] .orbit-node-upright {
  animation-play-state: running;
}

.orbit-step {
  transition:
    color 0.2s ease,
    border-color 0.2s ease;
}
.orbit-step:focus-visible {
  outline: 2px solid var(--orbit-focus);
  outline-offset: 2px;
}

@keyframes orbit-draw {
  to {
    stroke-dashoffset: 0;
    opacity: 1;
  }
}
@keyframes orbit-fade-in {
  to {
    opacity: 1;
  }
}
@keyframes orbit-node-in {
  to {
    opacity: 1;
  }
}
@keyframes orbit-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
@keyframes orbit-counter {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(-360deg);
  }
}
@keyframes orbit-pulse {
  0%,
  100% {
    transform: scale(0.94);
  }
  50% {
    transform: scale(1.08);
  }
}
@keyframes orbit-pulse-ring {
  0% {
    opacity: 0.6;
    transform: scale(0.78);
  }
  75%,
  100% {
    opacity: 0;
    transform: scale(1.18);
  }
}

@media (prefers-reduced-motion: reduce) {
  .orbit-ring,
  .orbit-year,
  .orbit-hub,
  .orbit-hub-core,
  .orbit-hub-core::before,
  .orbit-node {
    animation: none;
    opacity: 1;
  }
  .orbit-ring {
    stroke-dashoffset: 0;
  }
  .orbit-layer,
  .orbit-node-upright {
    animation: none;
  }
  .orbit-ring,
  .orbit-year,
  .orbit-node-dot,
  .orbit-step {
    transition: none;
  }
}
</style>
