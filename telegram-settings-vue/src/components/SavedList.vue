<script setup lang="ts" generic="T extends { UUID: string }">
import MenuItemGroup from "./UIComps/MenuItemGroup.vue";
import MenuWrapper from "./UIComps/MenuWrapper.vue";

const MAX_CHIPS = 3;

defineProps<{
  title: string
  addText: string
  hint: string
  items: T[]
  describe: (item: T) => { name: string, chips: { text: string, className?: string }[] }
  onBack: () => void
}>();

defineEmits<{
  add: []
  select: [T]
}>();
</script>

<template>
  <MenuWrapper
    :title="title"
    :on-back="onBack"
  >
    <template #action>
      <button
        class="iconButton hy-nostyle"
        :aria-label="addText"
        @click="$emit('add')"
      >
        <i class="fa fa-plus"></i>
      </button>
    </template>
    <MenuItemGroup :hint="hint">
      <button
        v-for="item in items"
        :key="item.UUID"
        class="row hy-nostyle"
        @click="$emit('select', item)"
      >
        <span class="grow">
          {{ describe(item).name }}
          <span class="chips">
            <span
              v-for="(chip, index) in describe(item).chips.slice(0, MAX_CHIPS)"
              :key="index"
              :class="`chip ${chip.className ?? ''}`"
            >{{ chip.text }}</span>
            <span
              v-if="describe(item).chips.length > MAX_CHIPS"
              class="chip"
            >+ {{ describe(item).chips.length - MAX_CHIPS }}</span>
          </span>
        </span>
        <i class="fa fa-chevron-right"></i>
      </button>
      <button
        v-if="items.length === 0"
        class="row add hy-nostyle"
        @click="$emit('add')"
      >
        <i class="fa fa-plus"></i> {{ addText }}
      </button>
    </MenuItemGroup>
  </MenuWrapper>
</template>
