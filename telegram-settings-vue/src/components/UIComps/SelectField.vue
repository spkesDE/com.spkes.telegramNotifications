<script setup lang="ts" generic="T extends string | number">
import {computed, nextTick, onUnmounted, ref} from "vue";

defineOptions({inheritAttrs: false});

const props = defineProps<{
  label: string
  options: { value: T, text: string }[]
}>();
const model = defineModel<T>();

const isOpen = ref(false);
const trigger = ref<HTMLButtonElement>();
const list = ref<HTMLDivElement>();
const position = ref({left: "0px", top: "0px", minWidth: "0px"});
const selectedText = computed(() => props.options.find(({value}) => value === model.value)?.text);

async function open() {
  isOpen.value = true;
  await nextTick();
  placeList();
  window.addEventListener("scroll", close, {once: true});
  (list.value?.querySelector<HTMLElement>("[aria-pressed=true]") ?? list.value?.querySelector("button"))?.focus({preventScroll: true});
}

/** The card cuts off its content, so the list has a fixed position. It opens upwards if there is no space below. */
function placeList() {
  if (!trigger.value || !list.value) return;
  const field = trigger.value.getBoundingClientRect();
  list.value.style.minWidth = `${field.width}px`;
  const {offsetWidth, offsetHeight} = list.value;
  const fitsBelow = field.bottom + offsetHeight + 8 <= window.innerHeight;
  position.value = {
    minWidth: `${field.width}px`,
    left: `${Math.max(8, Math.min(field.left, window.innerWidth - offsetWidth - 16))}px`,
    top: `${fitsBelow ? field.bottom : Math.max(8, field.top - offsetHeight)}px`
  };
}

onUnmounted(() => window.removeEventListener("scroll", close));

function close() {
  isOpen.value = false;
  window.removeEventListener("scroll", close);
  trigger.value?.focus({preventScroll: true});
}

function select(value: T) {
  model.value = value;
  close();
}
</script>

<template>
  <button
    ref="trigger"
    v-bind="$attrs"
    class="selectField hy-nostyle"
    aria-haspopup="dialog"
    :aria-label="`${label}: ${selectedText ?? ''}`"
    :aria-expanded="isOpen"
    @click="open"
  >
    <span>{{ selectedText }}</span>
    <i class="fa fa-chevron-down"></i>
  </button>
  <div
    v-if="isOpen"
    class="optionsBackdrop"
    @click.self="close"
    @keydown.esc.stop="close"
  >
    <div
      ref="list"
      class="options"
      :style="position"
      role="dialog"
      aria-modal="true"
      :aria-label="label"
    >
      <button
        v-for="option in options"
        :key="option.value"
        class="row hy-nostyle"
        :aria-pressed="option.value === model"
        @click="select(option.value)"
      >
        <span class="grow">{{ option.text }}</span>
        <i
          v-if="option.value === model"
          class="fa fa-check"
        ></i>
      </button>
    </div>
  </div>
</template>
