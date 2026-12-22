<script setup lang="ts">
import {computed, reactive} from "vue";
import Homey from "../Homey";
import type {PollModel} from "../types/models";
import DeleteButton from "../components/DeleteButton.vue";
import TestSend from "../components/TestSend.vue";
import TextListEditor, {createEntry, filledTexts} from "../components/TextListEditor.vue";
import MenuWrapper from "../components/UIComps/MenuWrapper.vue";
import MenuItemGroup from "../components/UIComps/MenuItemGroup.vue";
import SwitchRow from "../components/UIComps/SwitchRow.vue";

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 12;

const props = defineProps<{
  poll: PollModel
  isNew: boolean
}>();

const emit = defineEmits<{
  back: []
  save: [PollModel]
  delete: []
}>();

const form = reactive({
  question: props.poll.question,
  options: props.poll.options.map(createEntry),
  multiple: props.poll.multiple,
  disable_notification: props.poll.disable_notification
});

const poll = computed<PollModel>(() => ({
  UUID: props.poll.UUID,
  question: form.question.trim(),
  options: filledTexts(form.options),
  multiple: form.multiple,
  disable_notification: form.disable_notification
}));
const canSave = computed(() => poll.value.question !== "" && poll.value.options.length >= MIN_OPTIONS);
</script>

<template>
  <MenuWrapper
    :title="Homey.__(isNew ? 'settings.pollMenu.addPoll' : 'settings.pollMenu.editPoll')"
    :on-back="() => emit('back')"
  >
    <template #action>
      <button
        class="textButton strong hy-nostyle"
        :disabled="!canSave"
        @click="emit('save', poll)"
      >
        {{ Homey.__("settings.misc.save") }}
      </button>
    </template>

    <section class="preview">
      <span>{{ Homey.__("settings.questionMenu.preview") }}</span>
      <div class="bubble list">
        <strong>{{ poll.question }}</strong>
        <span class="sub">{{ Homey.__(form.multiple ? "settings.pollMenu.kindMultiple" : "settings.pollMenu.kind") }}</span>
        <div
          v-for="(option, index) in poll.options"
          :key="index"
          :class="`choice option ${form.multiple ? 'square' : ''}`"
        >{{ option }}</div>
      </div>
    </section>

    <TestSend
      path="/test-poll"
      :content="poll"
      :disabled="!canSave"
      :hint="Homey.__('settings.pollMenu.testHint')"
    />

    <MenuItemGroup :title="Homey.__('settings.questionMenu.question')">
      <textarea
        v-model="form.question"
        class="hy-nostyle"
        rows="2"
        maxlength="300"
        :aria-label="Homey.__('settings.questionMenu.question')"
        :placeholder="Homey.__('settings.questionMenu.questionPlaceholder')"
      ></textarea>
    </MenuItemGroup>

    <TextListEditor
      v-model="form.options"
      :title="Homey.__('settings.pollMenu.options')"
      :hint="Homey.__('settings.pollMenu.optionsHint')"
      :placeholder="Homey.__('settings.pollMenu.option')"
      :add-text="Homey.__('settings.pollMenu.addOption')"
      :max="MAX_OPTIONS"
    />

    <MenuItemGroup :title="Homey.__('settings.questionMenu.behavior')">
      <SwitchRow
        v-model="form.multiple"
        :title="Homey.__('settings.pollMenu.multiple')"
      />
      <SwitchRow
        v-model="form.disable_notification"
        :title="Homey.__('settings.questionMenu.disableNotifications')"
      />
    </MenuItemGroup>

    <DeleteButton
      v-if="!isNew"
      :text="Homey.__('settings.pollMenu.deletePoll')"
      :name="props.poll.question"
      @delete="emit('delete')"
    />
  </MenuWrapper>
</template>
