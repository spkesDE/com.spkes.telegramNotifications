<script setup lang="ts">
import Homey from "../Homey";
import {Views} from "../statics/views";
import {buttonClass} from "../statics/buttonStyles";
import type {QuestionModel} from "../types/models";
import {useSavedList} from "../utils/savedList";
import {generateNanoId} from "../utils/settings";
import Loading from "./Loading.vue";
import QuestionEditor from "./QuestionEditor.vue";
import SavedList from "../components/SavedList.vue";

defineProps<{
  changeView: (view: Views) => void
}>();

const {items, selected, gotData, isNew, save, remove} = useSavedList<QuestionModel>("questionList");

const describe = ({question, buttons, buttonStyles}: QuestionModel) => ({
  name: question,
  chips: buttons.map((text, index) => ({text, className: buttonClass(buttonStyles?.[index])}))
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
</script>

<template>
  <Loading v-if="!gotData" />
  <QuestionEditor
    v-else-if="selected"
    :question="selected"
    :is-new="isNew(selected)"
    @back="selected = undefined"
    @save="save"
    @delete="remove(selected)"
  />
  <SavedList
    v-else
    :title="Homey.__('settings.questionMenu.questions')"
    :add-text="Homey.__('settings.questionMenu.addQuestion')"
    :hint="Homey.__('settings.questionMenu.flowHint')"
    :items="items"
    :describe="describe"
    :on-back="() => changeView(Views.MainMenu)"
    @add="addQuestion"
    @select="selected = $event"
  />
</template>
