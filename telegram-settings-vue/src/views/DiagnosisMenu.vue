<script setup lang="ts">
import {computed, onMounted, reactive, ref} from "vue";
import Homey from "../Homey";
import {Views} from "../statics/views";
import type {LogEntry} from "../types/models";
import {getJsonSetting} from "../utils/settings";
import Loading from "./Loading.vue";
import MenuWrapper from "../components/UIComps/MenuWrapper.vue";
import MenuItemGroup from "../components/UIComps/MenuItemGroup.vue";
import SwitchRow from "../components/UIComps/SwitchRow.vue";
import ConfirmPopup from "../components/UIComps/ConfirmPopup.vue";
import LogEntryRow from "../components/LogEntryRow.vue";

defineProps<{
  changeView: (view: Views) => void
}>();

// The token and the password are secret, so do not add them here.
const RAW_DATA_KEYS = [
  "bot-running", "chats", "questionList", "pollTemplates", "checklistTemplates", "customIdMessages", "polls",
  "businessConnections", "use-password",
  "useBll", "markdown", "disableWebPagePreview", "privacyCommand", "autoAddChats", "autoAddGroups", "autoAddChannels"
];

async function resetPassword() {
  await Homey.unset("password");
  await Homey.set("use-password", false);
}

async function resetEverything() {
  for (const key of [
    "chats", "questionList", "pollTemplates", "checklistTemplates", "logEntries", "customIdMessages", "polls",
    "businessConnections"
  ]) {
    await Homey.set(key, []);
  }
  // These values are the copy for a downgrade to 2.X.
  for (const key of ["users", "questions", "logs"]) {
    await Homey.unset(key);
  }
  await resetPassword();
  await Homey.set("markdown", "none");
  await Homey.set("bot-token", "");
}

const resets = [
  {name: "resetUsers", run: () => Homey.set("chats", [])},
  {name: "resetQuestions", run: () => Homey.set("questionList", [])},
  {name: "resetLogs", run: () => Homey.set("logEntries", [])},
  {name: "resetPassword", run: resetPassword},
  {name: "resetEverything", run: resetEverything}
];

const state = reactive({
  logs: [] as LogEntry[],
  rawData: "",
  showInfo: false,
  showDebug: false,
  gotData: import.meta.env.DEV
});
const selectedReset = ref<typeof resets[number]>();

const visibleLogs = computed(() => state.logs.filter(({type}) =>
  (type !== 0 || state.showInfo) && (type !== 2 || state.showDebug)
));

async function loadData() {
  state.logs = await getJsonSetting<LogEntry[]>("logEntries", []);
  const rawData: Record<string, unknown> = {};
  for (const key of RAW_DATA_KEYS) {
    rawData[key] = await getJsonSetting<unknown>(key, null);
  }
  state.rawData = JSON.stringify(rawData, null, 2);
  state.gotData = true;
}

onMounted(loadData);

function copyLogs() {
  return navigator.clipboard.writeText(JSON.stringify(state.logs))
    .catch((error) => Homey.alert(String(error)));
}

async function confirmReset() {
  await selectedReset.value?.run();
  selectedReset.value = undefined;
  await loadData();
}
</script>

<template>
  <Loading v-if="!state.gotData" />
  <MenuWrapper
    v-else
    :title="Homey.__('settings.mainMenu.diagnosis')"
    :on-back="() => changeView(Views.MainMenu)"
  >
    <template #action>
      <button
        class="textButton hy-nostyle"
        @click="copyLogs"
      >
        {{ Homey.__("settings.logMenu.copy") }}
      </button>
    </template>

    <MenuItemGroup :title="Homey.__('settings.logMenu.logs')">
      <SwitchRow
        v-model="state.showInfo"
        :title="Homey.__('settings.logMenu.showInfoLogs')"
      />
      <SwitchRow
        v-model="state.showDebug"
        :title="Homey.__('settings.logMenu.showDebugLogs')"
      />
      <div
        v-if="visibleLogs.length === 0"
        class="row"
      >
        {{ Homey.__("settings.misc.empty") }}
      </div>
      <LogEntryRow
        v-for="(entry, index) in visibleLogs"
        :key="`${entry.date}-${entry.type}-${index}`"
        :entry="entry"
      />
    </MenuItemGroup>

    <MenuItemGroup>
      <details class="content">
        <summary>{{ Homey.__("settings.debugMenu.rawData") }}</summary>
        <div class="code">{{ state.rawData }}</div>
      </details>
    </MenuItemGroup>

    <MenuItemGroup :title="Homey.__('settings.debugMenu.fuckedUpMenu')">
      <button
        v-for="reset in resets"
        :key="reset.name"
        class="row danger hy-nostyle"
        @click="selectedReset = reset"
      >
        {{ Homey.__(`settings.debugMenu.${reset.name}`) }}
      </button>
    </MenuItemGroup>

    <ConfirmPopup
      v-if="selectedReset"
      :message="Homey.__('settings.debugMenu.fuckedUpWarning', {action: Homey.__(`settings.debugMenu.${selectedReset.name}`)})"
      @confirm="confirmReset"
      @close="selectedReset = undefined"
    />
  </MenuWrapper>
</template>
