<script setup lang="ts">
import {computed, onMounted, reactive, ref} from "vue";
import Homey from "../Homey";
import type {BusinessConnection, ChecklistModel} from "../types/models";
import {getJsonSetting} from "../utils/settings";
import DeleteButton from "../components/DeleteButton.vue";
import TestSend from "../components/TestSend.vue";
import TextListEditor, {createEntry, filledTexts} from "../components/TextListEditor.vue";
import MenuWrapper from "../components/UIComps/MenuWrapper.vue";
import MenuItemGroup from "../components/UIComps/MenuItemGroup.vue";
import SelectField from "../components/UIComps/SelectField.vue";
import SwitchRow from "../components/UIComps/SwitchRow.vue";

const MAX_TASKS = 30;

const props = defineProps<{
  checklist: ChecklistModel
  isNew: boolean
}>();

const emit = defineEmits<{
  back: []
  save: [ChecklistModel]
  delete: []
}>();

const form = reactive({
  title: props.checklist.title,
  tasks: props.checklist.tasks.map(createEntry),
  disable_notification: props.checklist.disable_notification
});

const checklist = computed<ChecklistModel>(() => ({
  UUID: props.checklist.UUID,
  title: form.title.trim(),
  tasks: filledTexts(form.tasks),
  disable_notification: form.disable_notification
}));
const canSave = computed(() => checklist.value.title !== "" && checklist.value.tasks.length > 0);

const accounts = ref<{ value: number, text: string }[]>([]);
const accountId = ref<number>();

onMounted(async () => {
  const connections = await getJsonSetting<BusinessConnection[]>("businessConnections", []);
  accounts.value = connections.map(({userId, name}) => ({value: userId, text: name}));
  accountId.value = accounts.value[0]?.value;
});
</script>

<template>
  <MenuWrapper
    :title="Homey.__(isNew ? 'settings.checklistMenu.addChecklist' : 'settings.checklistMenu.editChecklist')"
    :on-back="() => emit('back')"
  >
    <template #action>
      <button
        class="textButton strong hy-nostyle"
        :disabled="!canSave"
        @click="emit('save', checklist)"
      >
        {{ Homey.__("settings.misc.save") }}
      </button>
    </template>

    <section class="preview">
      <span>{{ Homey.__("settings.questionMenu.preview") }}</span>
      <div class="bubble list">
        <strong>{{ checklist.title }}</strong>
        <span class="sub">{{ Homey.__("settings.checklistMenu.kind") }}</span>
        <div
          v-for="(task, index) in checklist.tasks"
          :key="index"
          class="choice"
        >{{ task }}</div>
        <span class="sub">{{ Homey.__("settings.checklistMenu.done", {count: checklist.tasks.length}) }}</span>
      </div>
    </section>

    <TestSend
      path="/test-checklist"
      :content="{...checklist, accountId}"
      :disabled="!canSave || accountId === undefined"
      :hint="Homey.__('settings.checklistMenu.testHint')"
    >
      <div
        v-if="accounts.length > 1"
        class="row"
      >
        {{ Homey.__("settings.checklistMenu.account") }}
        <SelectField
          v-model="accountId"
          :label="Homey.__('settings.checklistMenu.account')"
          :options="accounts"
        />
      </div>
    </TestSend>

    <MenuItemGroup :title="Homey.__('settings.checklistMenu.title')">
      <label class="field">
        <input
          v-model="form.title"
          class="hy-nostyle"
          type="text"
          maxlength="255"
          :aria-label="Homey.__('settings.checklistMenu.title')"
        />
      </label>
    </MenuItemGroup>

    <TextListEditor
      v-model="form.tasks"
      :title="Homey.__('settings.checklistMenu.tasks')"
      :hint="Homey.__('settings.checklistMenu.tasksHint')"
      :placeholder="Homey.__('settings.checklistMenu.task')"
      :add-text="Homey.__('settings.checklistMenu.addTask')"
      :max="MAX_TASKS"
    />

    <MenuItemGroup :title="Homey.__('settings.questionMenu.behavior')">
      <SwitchRow
        v-model="form.disable_notification"
        :title="Homey.__('settings.questionMenu.disableNotifications')"
      />
    </MenuItemGroup>

    <DeleteButton
      v-if="!isNew"
      :text="Homey.__('settings.checklistMenu.deleteChecklist')"
      :name="props.checklist.title"
      @delete="emit('delete')"
    />
  </MenuWrapper>
</template>
