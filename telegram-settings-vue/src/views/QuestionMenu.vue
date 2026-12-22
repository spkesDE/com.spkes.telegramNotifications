<script setup lang="ts">
import {onMounted, ref} from "vue";
import Homey from "../Homey";
import {Views} from "../statics/views";
import {buttonClass} from "../statics/buttonStyles";
import type {QuestionModel} from "../types/models";
import {generateNanoId, getJsonSetting, setJsonSetting} from "../utils/settings";
import Loading from "./Loading.vue";
import QuestionEditor from "./QuestionEditor.vue";
import MenuWrapper from "../components/UIComps/MenuWrapper.vue";
import MenuItemGroup from "../components/UIComps/MenuItemGroup.vue";

defineProps<{
  changeView: (view: Views) => void
}>();

const MAX_CHIPS = 3;

const questions = ref<QuestionModel[]>([]);
const selected = ref<QuestionModel>();
const gotData = ref(import.meta.env.DEV);

onMounted(async () => {
  questions.value = await getJsonSetting<QuestionModel[]>("questionList", []);
  gotData.value = true;
});

function addQuestion() {
  selected.value = {
    UUID: generateNanoId(),
    question: "",
    buttons: ["", ""],
    keepButtons: false,
    checkmark: false,
    disable_notification: false,
    columns: 2
  };
}

function isNew(question: QuestionModel) {
  return !questions.value.some(({UUID}) => UUID === question.UUID);
}

async function store(changed: QuestionModel[]) {
  await setJsonSetting("questionList", changed);
  questions.value = changed;
  selected.value = undefined;
}

function saveQuestion(question: QuestionModel) {
  return store(isNew(question)
    ? [...questions.value, question]
    : questions.value.map((old) => old.UUID === question.UUID ? question : old));
}

function deleteQuestion(question: QuestionModel) {
  return store(questions.value.filter(({UUID}) => UUID !== question.UUID));
}
</script>

<template>
  <Loading v-if="!gotData" />
  <QuestionEditor
    v-else-if="selected"
    :question="selected"
    :is-new="isNew(selected)"
    @back="selected = undefined"
    @save="saveQuestion"
    @delete="deleteQuestion(selected)"
  />
  <MenuWrapper
    v-else
    :title="Homey.__('settings.questionMenu.questions')"
    :on-back="() => changeView(Views.MainMenu)"
  >
    <template #action>
      <button
        class="iconButton hy-nostyle"
        :aria-label="Homey.__('settings.questionMenu.addQuestion')"
        @click="addQuestion"
      >
        <i class="fa fa-plus"></i>
      </button>
    </template>
    <MenuItemGroup :hint="Homey.__('settings.questionMenu.flowHint')">
      <button
        v-for="question in questions"
        :key="question.UUID"
        class="row hy-nostyle"
        @click="selected = question"
      >
        <span class="grow">
          {{ question.question }}
          <span class="chips">
            <span
              v-for="(button, index) in question.buttons.slice(0, MAX_CHIPS)"
              :key="index"
              :class="`chip ${buttonClass(question.buttonStyles?.[index])}`"
            >{{ button }}</span>
            <span
              v-if="question.buttons.length > MAX_CHIPS"
              class="chip"
            >+ {{ question.buttons.length - MAX_CHIPS }}</span>
          </span>
        </span>
        <i class="fa fa-chevron-right"></i>
      </button>
      <button
        v-if="questions.length === 0"
        class="row add hy-nostyle"
        @click="addQuestion"
      >
        <i class="fa fa-plus"></i> {{ Homey.__("settings.questionMenu.addQuestion") }}
      </button>
    </MenuItemGroup>
  </MenuWrapper>
</template>
