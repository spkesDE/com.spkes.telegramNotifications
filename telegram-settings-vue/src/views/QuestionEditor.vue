<script setup lang="ts">
import {computed, reactive, ref} from "vue";
import Homey from "../Homey";
import {buttonClass, buttonStyles} from "../statics/buttonStyles";
import type {ButtonStyle, QuestionModel} from "../types/models";
import DeleteButton from "../components/DeleteButton.vue";
import TestSend from "../components/TestSend.vue";
import MenuWrapper from "../components/UIComps/MenuWrapper.vue";
import MenuItemGroup from "../components/UIComps/MenuItemGroup.vue";
import SwitchRow from "../components/UIComps/SwitchRow.vue";

const props = defineProps<{
  question: QuestionModel
  isNew: boolean
}>();

const emit = defineEmits<{
  back: []
  save: [QuestionModel]
  delete: []
}>();

let nextKey = 0;
const createAnswer = (text = "", style: ButtonStyle = "") => ({key: nextKey++, text, style});

const form = reactive({
  question: props.question.question,
  keepButtons: props.question.keepButtons ?? false,
  checkmark: props.question.checkmark ?? false,
  disable_notification: props.question.disable_notification ?? false,
  columns: props.question.columns ?? 2,
  answers: props.question.buttons.map((text, index) => createAnswer(text, props.question.buttonStyles?.[index]))
});
const openColors = ref<number>();

const filledAnswers = computed(() => form.answers.filter(({text}) => text.trim() !== ""));
const canSave = computed(() => form.question.trim() !== "" && filledAnswers.value.length > 0);

function toQuestion(): QuestionModel {
  return {
    UUID: props.question.UUID,
    question: form.question,
    buttons: filledAnswers.value.map(({text}) => text),
    buttonStyles: filledAnswers.value.map(({style}) => style),
    keepButtons: form.keepButtons,
    checkmark: form.checkmark,
    disable_notification: form.disable_notification,
    columns: form.columns
  };
}
</script>

<template>
  <MenuWrapper
    :title="Homey.__(isNew ? 'settings.questionMenu.addQuestion' : 'settings.questionMenu.editQuestion')"
    :on-back="() => emit('back')"
  >
    <template #action>
      <button
        class="textButton strong hy-nostyle"
        :disabled="!canSave"
        @click="emit('save', toQuestion())"
      >
        {{ Homey.__("settings.misc.save") }}
      </button>
    </template>

    <section class="preview">
      <span>{{ Homey.__("settings.questionMenu.preview") }}</span>
      <div class="bubble">{{ form.question }}</div>
      <div
        class="keyboard"
        :style="{gridTemplateColumns: `repeat(${Math.min(form.columns, Math.max(filledAnswers.length, 1))}, minmax(0, 1fr))`}"
      >
        <div
          v-for="answer in filledAnswers"
          :key="answer.key"
          :class="`key ${buttonClass(answer.style)}`"
        >{{ answer.text }}</div>
      </div>
    </section>

    <TestSend
      path="/test-question"
      :content="toQuestion()"
      :disabled="!canSave"
      :hint="Homey.__('settings.questionMenu.testHint')"
    />

    <MenuItemGroup :title="Homey.__('settings.questionMenu.question')">
      <textarea
        v-model="form.question"
        class="hy-nostyle"
        rows="2"
        :aria-label="Homey.__('settings.questionMenu.question')"
        :placeholder="Homey.__('settings.questionMenu.questionPlaceholder')"
      ></textarea>
    </MenuItemGroup>

    <MenuItemGroup
      :title="Homey.__('settings.questionMenu.buttons')"
      :hint="Homey.__('settings.questionMenu.colorHint')"
    >
      <div
        v-for="(answer, index) in form.answers"
        :key="answer.key"
      >
        <div class="answer">
          <button
            class="iconButton hy-nostyle"
            :aria-label="Homey.__('settings.questionMenu.color')"
            :aria-expanded="openColors === answer.key"
            @click="openColors = openColors === answer.key ? undefined : answer.key"
          >
            <span :class="`swatch ${buttonClass(answer.style)}`"><i class="fas fa-palette"></i></span>
          </button>
          <input
            v-model="answer.text"
            class="hy-nostyle"
            type="text"
            :aria-label="Homey.__('settings.questionMenu.answerPlaceholder')"
            :placeholder="Homey.__('settings.questionMenu.answerPlaceholder')"
          />
          <button
            class="iconButton hy-nostyle"
            :aria-label="Homey.__('settings.misc.delete')"
            @click="form.answers.splice(index, 1)"
          >
            <i class="fa fa-times"></i>
          </button>
        </div>
        <div
          v-if="openColors === answer.key"
          class="colors"
        >
          <button
            v-for="style in buttonStyles"
            :key="style.value"
            :class="`${style.className} hy-nostyle`"
            :aria-pressed="answer.style === style.value"
            @click="answer.style = style.value"
          >
            {{ Homey.__(`settings.questionMenu.colors.${style.name}`) }}
          </button>
        </div>
      </div>
      <button
        class="row add hy-nostyle"
        @click="form.answers.push(createAnswer())"
      >
        <i class="fa fa-plus"></i> {{ Homey.__("settings.questionMenu.addAnswer") }}
      </button>
    </MenuItemGroup>

    <MenuItemGroup :title="Homey.__('settings.questionMenu.behavior')">
      <div class="row">
        {{ Homey.__("settings.questionMenu.btnPerRow") }}
        <div class="segments">
          <button
            v-for="columns in 4"
            :key="columns"
            class="hy-nostyle"
            :aria-pressed="form.columns === columns"
            @click="form.columns = columns"
          >
            {{ columns }}
          </button>
        </div>
      </div>
      <SwitchRow
        v-model="form.keepButtons"
        :title="Homey.__('settings.questionMenu.keepButton')"
      />
      <SwitchRow
        v-if="form.keepButtons"
        v-model="form.checkmark"
        :title="Homey.__('settings.questionMenu.checkMark')"
        :sub="Homey.__('settings.questionMenu.checkMarkTooltip')"
      />
      <SwitchRow
        v-model="form.disable_notification"
        :title="Homey.__('settings.questionMenu.disableNotifications')"
      />
    </MenuItemGroup>

    <DeleteButton
      v-if="!isNew"
      :text="Homey.__('settings.questionMenu.deleteQuestion')"
      :name="question.question"
      @delete="emit('delete')"
    />
  </MenuWrapper>
</template>
