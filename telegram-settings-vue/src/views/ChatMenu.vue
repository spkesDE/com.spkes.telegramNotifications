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

const openChatId = ref<number>();

const chatTypes = [
  {name: "user", icon: "fa-user", color: "#0a74d6"},
  {name: "group", icon: "fa-users", color: "#7a3fc0"},
  {name: "supergroup", icon: "fa-users", color: "#7a3fc0"},
  {name: "channel", icon: "fa-bullhorn", color: "#c96f00"}
];
const unknownType = {name: "unknown", icon: "fa-question", color: "#5f6063"};

const getType = (chat: Chat) => chatTypes[chat.type ?? -1] ?? unknownType;

function getSummary(chat: Chat) {
  const type = Homey.__(`settings.userMenu.${getType(chat).name}`);
  const topics = chat.topics?.length ?? 0;
  return topics === 0 ? type : `${type}, ${Homey.__("settings.topicsMenu.topicsMenu")}: ${topics}`;
}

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
    <MenuItemGroup>
      <div
        v-if="chats.length === 0"
        class="row"
      >
        {{ Homey.__("settings.misc.empty") }}
      </div>
      <div
        v-for="chat in chats"
        :key="chat.chatId"
      >
        <button
          class="row hy-nostyle"
          :aria-expanded="openChatId === chat.chatId"
          @click="openChatId = openChatId === chat.chatId ? undefined : chat.chatId"
        >
          <span
            class="menuIcon"
            :style="{background: getType(chat).color}"
          >
            <i :class="`fas ${getType(chat).icon}`"></i>
          </span>
          <span class="grow">
            {{ chat.chatName }}
            <span class="sub">{{ getSummary(chat) }}</span>
          </span>
          <i :class="`fa fa-chevron-${openChatId === chat.chatId ? 'down' : 'right'}`"></i>
        </button>
        <div
          v-if="openChatId === chat.chatId"
          class="chatDetails"
        >
          <div
            v-for="topic in chat.topics"
            :key="topic.topicId"
            class="detail"
          >
            <span class="grow"># {{ topic.topicName }}</span>
            <span class="sub">{{ topic.topicId }}</span>
            <button
              class="iconButton hy-nostyle"
              :aria-label="Homey.__('settings.misc.delete')"
              @click="toDelete = {chat, topic}"
            >
              <i class="fa fa-times"></i>
            </button>
          </div>
          <div class="detail last">
            <span class="grow sub">Chat ID: {{ chat.chatId }}</span>
            <button
              class="textButton danger hy-nostyle"
              @click="toDelete = {chat}"
            >
              {{ Homey.__("settings.misc.delete") }}
            </button>
          </div>
        </div>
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
