<script lang="ts">
export interface TextEntry {
  key: number
  text: string
}

let nextKey = 0;
export const createEntry = (text = ""): TextEntry => ({key: nextKey++, text});
export const filledTexts = (entries: TextEntry[]) => entries.map(({text}) => text.trim()).filter((text) => text !== "");
</script>

<script setup lang="ts">
import Homey from "../Homey";
import MenuItemGroup from "./UIComps/MenuItemGroup.vue";

defineProps<{
  title: string
  hint: string
  placeholder: string
  addText: string
  max: number
}>();

const entries = defineModel<TextEntry[]>({required: true});

// Telegram allows 100 characters for a poll option and for a task.
const MAX_LENGTH = 100;
</script>

<template>
  <MenuItemGroup
    :title="title"
    :hint="hint"
  >
    <div
      v-for="(entry, index) in entries"
      :key="entry.key"
      class="answer textEntry"
    >
      <input
        v-model="entry.text"
        class="hy-nostyle"
        type="text"
        :maxlength="MAX_LENGTH"
        :aria-label="`${placeholder} ${index + 1}`"
        :placeholder="placeholder"
      />
      <button
        class="iconButton hy-nostyle"
        :aria-label="Homey.__('settings.misc.delete')"
        @click="entries.splice(index, 1)"
      >
        <i class="fa fa-times"></i>
      </button>
    </div>
    <button
      v-if="entries.length < max"
      class="row add hy-nostyle"
      @click="entries.push(createEntry())"
    >
      <i class="fa fa-plus"></i> {{ addText }}
    </button>
  </MenuItemGroup>
</template>
