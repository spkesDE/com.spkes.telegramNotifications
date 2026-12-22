<script setup lang="ts">
import {onMounted, reactive} from "vue";
import MenuItem from "../components/UIComps/MenuItem.vue";
import MenuItemGroup from "../components/UIComps/MenuItemGroup.vue";
import Loading from "./Loading.vue";
import Homey from "../Homey";
import {Views} from "../statics/views";
import type {Chat, ChecklistModel, LogEntry, PollModel, QuestionModel} from "../types/models";
import {getJsonSetting} from "../utils/settings";

defineProps<{
  changeView: (view: Views) => void
}>();

const state = reactive({
  running: false,
  username: "",
  chats: 0,
  topics: 0,
  questions: 0,
  polls: 0,
  checklists: 0,
  errors: 0,
  privacyCommand: true,
  gotData: import.meta.env.DEV
});

onMounted(async () => {
  const chats = await getJsonSetting<Chat[]>("chats", []);
  const logs = await getJsonSetting<LogEntry[]>("logEntries", []);
  state.running = (await Homey.get<boolean>("bot-running")) ?? false;
  state.username = (await Homey.get<string>("bot-username")) ?? "";
  state.chats = chats.length;
  state.topics = chats.reduce((sum, chat) => sum + (chat.topics?.length ?? 0), 0);
  state.questions = (await getJsonSetting<QuestionModel[]>("questionList", [])).length;
  state.polls = (await getJsonSetting<PollModel[]>("pollTemplates", [])).length;
  state.checklists = (await getJsonSetting<ChecklistModel[]>("checklistTemplates", [])).length;
  state.errors = logs.filter((entry) => entry.type === 1).length;
  state.privacyCommand = (await Homey.get<boolean>("privacyCommand")) ?? false;
  state.gotData = true;
});
</script>

<template>
  <Loading v-if="!state.gotData" />
  <template v-else>
    <MenuItemGroup class="status">
      <div class="row">
        <span class="statusIcon"><i class="fas fa-paper-plane"></i></span>
        <span class="grow">
          <strong>{{ Homey.__(state.running ? "settings.status.connected" : "settings.status.disconnected") }}</strong>
          <span
            v-if="state.running && state.username"
            class="sub"
          >@{{ state.username }}</span>
        </span>
        <span :class="`badge ${state.running ? 'on' : 'off'}`">
          {{ Homey.__(state.running ? "settings.status.state.on" : "settings.status.state.off") }}
        </span>
      </div>
      <button
        v-if="state.errors > 0"
        class="row danger hy-nostyle"
        @click="changeView(Views.Diagnosis)"
      >
        <i class="fas fa-exclamation-triangle"></i>
        {{ Homey.__("settings.status.errorsInLog", {count: state.errors}) }}
      </button>
      <button
        v-if="!state.privacyCommand"
        class="row danger hy-nostyle"
        @click="changeView(Views.Settings)"
      >
        <i class="fas fa-exclamation-triangle"></i>
        {{ Homey.__("settings.botSettings.privacyCommandWarning") }}
      </button>
    </MenuItemGroup>

    <MenuItemGroup>
      <MenuItem
        :title="Homey.__('settings.mainMenu.bot')"
        :sub="Homey.__('settings.mainMenu.botSub')"
        icon="fa-robot"
        color="#c96f00"
        @click="changeView(Views.Settings)"
      />
      <MenuItem
        :title="Homey.__('settings.questionMenu.questions')"
        :sub="Homey.__('settings.mainMenu.count', {count: state.questions})"
        icon="fa-comment-dots"
        color="#0a74d6"
        @click="changeView(Views.Questions)"
      />
      <MenuItem
        :title="Homey.__('settings.pollMenu.polls')"
        :sub="Homey.__('settings.mainMenu.count', {count: state.polls})"
        icon="fa-square-poll-vertical"
        color="#0f7a80"
        @click="changeView(Views.Polls)"
      />
      <MenuItem
        :title="Homey.__('settings.checklistMenu.checklists')"
        :sub="Homey.__('settings.mainMenu.count', {count: state.checklists})"
        icon="fa-list-check"
        color="#b0336b"
        @click="changeView(Views.Checklists)"
      />
      <MenuItem
        :title="Homey.__('settings.mainMenu.chats')"
        :sub="`${Homey.__('settings.status.chats')}: ${state.chats}, ${Homey.__('settings.topicsMenu.topicsMenu')}: ${state.topics}`"
        icon="fa-users"
        color="#7a3fc0"
        @click="changeView(Views.Chats)"
      />
    </MenuItemGroup>
    <MenuItemGroup>
      <MenuItem
        :title="Homey.__('settings.mainMenu.diagnosis')"
        :sub="Homey.__('settings.mainMenu.diagnosisSub')"
        icon="fa-heartbeat"
        color="#5f6063"
        @click="changeView(Views.Diagnosis)"
      />
      <MenuItem
        :title="Homey.__('settings.mainMenu.help')"
        :sub="Homey.__('settings.mainMenu.helpSub')"
        icon="fa-question"
        color="#1e7d3c"
        @click="changeView(Views.Help)"
      />
    </MenuItemGroup>
  </template>
</template>
