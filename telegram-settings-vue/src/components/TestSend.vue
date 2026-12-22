<script setup lang="ts">
import {computed, onMounted, ref} from "vue";
import Homey from "../Homey";
import type {Chat} from "../types/models";
import {getJsonSetting} from "../utils/settings";
import MenuItemGroup from "./UIComps/MenuItemGroup.vue";
import SelectField from "./UIComps/SelectField.vue";

const props = defineProps<{
  path: string
  content: object
  disabled: boolean
  hint: string
}>();

const chats = ref<Chat[]>([]);
const chatOptions = computed(() => chats.value.map(({chatId, chatName}) => ({value: chatId, text: chatName})));
const chatId = ref<number>();
const state = ref<"ready" | "sending" | "sent">("ready");

onMounted(async () => {
  chats.value = await getJsonSetting<Chat[]>("chats", []);
  chatId.value = chats.value[0]?.chatId;
});

async function send() {
  state.value = "sending";
  try {
    await Homey.api("POST", props.path, {...props.content, chatId: chatId.value});
    state.value = "sent";
  } catch (error) {
    state.value = "ready";
    await Homey.alert(error instanceof Error ? error.message : String(error));
  }
}
</script>

<template>
  <MenuItemGroup
    v-if="chats.length > 0"
    :hint="hint"
  >
    <slot />
    <div class="row">
      <SelectField
        v-model="chatId"
        class="grow"
        :label="Homey.__('settings.status.chats')"
        :options="chatOptions"
        @update:model-value="state = 'ready'"
      />
      <button
        class="textButton strong hy-nostyle"
        :disabled="disabled || state === 'sending'"
        @click="send"
      >
        <i :class="`fas ${state === 'sent' ? 'fa-check' : 'fa-paper-plane'}`"></i>
        {{ Homey.__(state === "sent" ? "settings.questionMenu.testSent" : "settings.questionMenu.sendTest") }}
      </button>
    </div>
  </MenuItemGroup>
</template>
