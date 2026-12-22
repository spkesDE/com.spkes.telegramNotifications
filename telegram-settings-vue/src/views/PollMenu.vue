<script setup lang="ts">
import Homey from "../Homey";
import {Views} from "../statics/views";
import type {PollModel} from "../types/models";
import {useSavedList} from "../utils/savedList";
import {generateNanoId} from "../utils/settings";
import Loading from "./Loading.vue";
import PollEditor from "./PollEditor.vue";
import SavedList from "../components/SavedList.vue";

defineProps<{
  changeView: (view: Views) => void
}>();

const {items, selected, gotData, isNew, save, remove} = useSavedList<PollModel>("pollTemplates");

const describe = ({question, options}: PollModel) => ({name: question, chips: options.map((text) => ({text}))});

function addPoll() {
  selected.value = {UUID: generateNanoId(), question: "", options: ["", ""], multiple: false, disable_notification: false};
}
</script>

<template>
  <Loading v-if="!gotData" />
  <PollEditor
    v-else-if="selected"
    :poll="selected"
    :is-new="isNew(selected)"
    @back="selected = undefined"
    @save="save"
    @delete="remove(selected)"
  />
  <SavedList
    v-else
    :title="Homey.__('settings.pollMenu.polls')"
    :add-text="Homey.__('settings.pollMenu.addPoll')"
    :hint="Homey.__('settings.pollMenu.flowHint')"
    :items="items"
    :describe="describe"
    :on-back="() => changeView(Views.MainMenu)"
    @add="addPoll"
    @select="selected = $event"
  />
</template>
