<script setup lang="ts" generic="T extends string | number">
import {computed, nextTick, ref} from "vue";

const props = defineProps<{
  label: string
  options: { value: T, text: string }[]
}>();
const model = defineModel<T>();

const isOpen = ref(false);
const trigger = ref<HTMLButtonElement>();
const list = ref<HTMLDivElement>();
const selectedText = computed(() => props.options.find(({value}) => value === model.value)?.text);

async function open() {
  isOpen.value = true;
  await nextTick();
  (list.value?.querySelector<HTMLElement>("[aria-pressed=true]") ?? list.value?.querySelector("button"))?.focus();
}

function close() {
  isOpen.value = false;
  trigger.value?.focus();
}

function select(value: T) {
  model.value = value;
  close();
}
</script>

<template>
  <button
    ref="trigger"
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
    class="popupOverlay"
    @click.self="close"
    @keydown.esc.stop="close"
  >
    <div
      ref="list"
      class="options"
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
