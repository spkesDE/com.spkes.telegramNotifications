<script setup lang="ts">
import {onMounted, ref} from "vue";
import Homey from "../Homey";
import {Views} from "../statics/views";
import type {Chat, Topic} from "../types/models";
import {getJsonSetting, setJsonSetting} from "../utils/settings";
import Loading from "./Loading.vue";
import MenuWrapper from "../components/UIComps/MenuWrapper.vue";
import MenuItemGroup from "../components/UIComps/MenuItemGroup.vue";
import ConfirmPopup from "../components/UIComps/ConfirmPopup.vue";

defineProps<{
  changeView: (view: Views) => void
}>();

const chats = ref<Chat[]>([]);
const gotData = ref(import.meta.env.DEV);
/** The chat to delete, or only its topic if there is one. */
const toDelete = ref<{ chat: Chat, topic?: Topic }>();

const typeNames = ["user", "group", "supergroup", "channel"];

onMounted(async () => {
  chats.value = await getJsonSetting<Chat[]>("chats", []);
  gotData.value = true;
});

async function confirmDelete() {
  const {chat, topic} = toDelete.value!;
  chats.value = topic === undefined
    ? chats.value.filter(({chatId}) => chatId !== chat.chatId)
    : chats.value.map((other) => other.chatId !== chat.chatId
      ? other
      : {...other, topics: other.topics?.filter(({topicId}) => topicId !== topic.topicId)});
  toDelete.value = undefined;
  await setJsonSetting("chats", chats.value);
}
</script>

<template>
  <Loading v-if="!gotData" />
  <MenuWrapper
    v-else
    :title="Homey.__('settings.mainMenu.chats')"
    :on-back="() => changeView(Views.MainMenu)"
  >
    <MenuItemGroup v-if="chats.length === 0">
      <div class="row">{{ Homey.__("settings.misc.empty") }}</div>
    </MenuItemGroup>
    <MenuItemGroup
      v-for="chat in chats"
      :key="chat.chatId"
    >
      <div class="row">
        <span class="grow">
          {{ chat.chatName }}
          <span class="sub">{{ Homey.__(`settings.userMenu.${typeNames[chat.type ?? -1] ?? "unknown"}`) }}, {{ chat.chatId }}</span>
        </span>
        <button
          class="iconButton danger hy-nostyle"
          :aria-label="Homey.__('settings.misc.delete')"
          @click="toDelete = {chat}"
        >
          <i class="fas fa-trash-alt"></i>
        </button>
      </div>
      <div
        v-for="topic in chat.topics"
        :key="topic.topicId"
        class="row topic"
      >
        <span class="grow">
          {{ topic.topicName }}
          <span class="sub">Topic, {{ topic.topicId }}</span>
        </span>
        <button
          class="iconButton danger hy-nostyle"
          :aria-label="Homey.__('settings.misc.delete')"
          @click="toDelete = {chat, topic}"
        >
          <i class="fas fa-trash-alt"></i>
        </button>
      </div>
    </MenuItemGroup>

    <ConfirmPopup
      v-if="toDelete"
      :message="Homey.__('settings.misc.confirmDelete', {name: toDelete.topic?.topicName ?? toDelete.chat.chatName})"
      @confirm="confirmDelete"
      @close="toDelete = undefined"
    />
  </MenuWrapper>
</template>
