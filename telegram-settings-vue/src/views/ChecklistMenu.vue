<script setup lang="ts">
import Homey from "../Homey";
import {Views} from "../statics/views";
import type {ChecklistModel} from "../types/models";
import {useSavedList} from "../utils/savedList";
import {generateNanoId} from "../utils/settings";
import Loading from "./Loading.vue";
import ChecklistEditor from "./ChecklistEditor.vue";
import SavedList from "../components/SavedList.vue";

defineProps<{
  changeView: (view: Views) => void
}>();

const {items, selected, gotData, isNew, save, remove} = useSavedList<ChecklistModel>("checklistTemplates");

const describe = ({title, tasks}: ChecklistModel) => ({name: title, chips: tasks.map((text) => ({text}))});

function addChecklist() {
  selected.value = {UUID: generateNanoId(), title: "", tasks: ["", ""], disable_notification: false};
}
</script>

<template>
  <Loading v-if="!gotData" />
  <ChecklistEditor
    v-else-if="selected"
    :checklist="selected"
    :is-new="isNew(selected)"
    @back="selected = undefined"
    @save="save"
    @delete="remove(selected)"
  />
  <SavedList
    v-else
    :title="Homey.__('settings.checklistMenu.checklists')"
    :add-text="Homey.__('settings.checklistMenu.addChecklist')"
    :hint="Homey.__('settings.checklistMenu.flowHint')"
    :items="items"
    :describe="describe"
    :on-back="() => changeView(Views.MainMenu)"
    @add="addChecklist"
    @select="selected = $event"
  />
</template>
