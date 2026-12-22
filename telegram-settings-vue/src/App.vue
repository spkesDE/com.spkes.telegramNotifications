<script setup lang="ts">
import {onMounted, ref} from "vue";
import MainMenu from "./views/MainMenu.vue";
import SettingsMenu from "./views/SettingsMenu.vue";
import Loading from "./views/Loading.vue";
import QuestionMenu from "./views/QuestionMenu.vue";
import PollMenu from "./views/PollMenu.vue";
import ChecklistMenu from "./views/ChecklistMenu.vue";
import ChatMenu from "./views/ChatMenu.vue";
import DiagnosisMenu from "./views/DiagnosisMenu.vue";
import HelpMenu from "./views/HelpMenu.vue";
import {Views} from "./statics/views";
import "./App.css";

const currentView = ref(Views.Loading);

function changeView(view: Views) {
  currentView.value = view;
  window.scrollTo(0, 0);
}

onMounted(() => {
  const interval = window.setInterval(() => {
    if ((window.Homey && window.HomeyReady) || import.meta.env.DEV) {
      window.clearInterval(interval);
      changeView(Views.MainMenu);
    }
  }, 100);
});
</script>

<template>
  <MainMenu
    v-if="currentView === Views.MainMenu"
    :change-view="changeView"
  />
  <SettingsMenu
    v-else-if="currentView === Views.Settings"
    :change-view="changeView"
  />
  <QuestionMenu
    v-else-if="currentView === Views.Questions"
    :change-view="changeView"
  />
  <PollMenu
    v-else-if="currentView === Views.Polls"
    :change-view="changeView"
  />
  <ChecklistMenu
    v-else-if="currentView === Views.Checklists"
    :change-view="changeView"
  />
  <ChatMenu
    v-else-if="currentView === Views.Chats"
    :change-view="changeView"
  />
  <DiagnosisMenu
    v-else-if="currentView === Views.Diagnosis"
    :change-view="changeView"
  />
  <HelpMenu
    v-else-if="currentView === Views.Help"
    :change-view="changeView"
  />
  <Loading v-else />
</template>
