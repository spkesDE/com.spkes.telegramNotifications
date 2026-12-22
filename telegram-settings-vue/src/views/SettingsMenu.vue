<script setup lang="ts">
import {onMounted, reactive, ref} from "vue";
import Homey from "../Homey";
import {Views} from "../statics/views";
import type {BusinessConnection} from "../types/models";
import {getJsonSetting} from "../utils/settings";
import Loading from "./Loading.vue";
import MenuWrapper from "../components/UIComps/MenuWrapper.vue";
import MenuItemGroup from "../components/UIComps/MenuItemGroup.vue";
import SelectField from "../components/UIComps/SelectField.vue";
import SwitchRow from "../components/UIComps/SwitchRow.vue";

const props = defineProps<{
  changeView: (view: Views) => void
}>();

const form = reactive({
  token: "",
  usePassword: false,
  password: "",
  autoAddChats: false,
  autoAddGroups: false,
  autoAddChannels: false,
  markdown: "none",
  linkPreview: true,
  useBll: false,
  privacyCommand: false
});
const businessConnections = ref<BusinessConnection[]>([]);
const showBusinessHelp = ref(false);
const gotData = ref(import.meta.env.DEV);
let savedToken = "";

const markdownOptions = [
  {value: "none", text: Homey.__("settings.botSettings.markdown.none")},
  {value: "MarkdownV2", text: Homey.__("settings.botSettings.markdown.markdownV2")},
  {value: "HTML", text: Homey.__("settings.botSettings.markdown.html")}
];

onMounted(async () => {
  savedToken = (await Homey.get<string>("bot-token")) ?? "";
  form.token = savedToken;
  form.usePassword = (await Homey.get<boolean>("use-password")) ?? false;
  form.password = (await Homey.get<string>("password")) ?? "";
  form.autoAddChats = (await Homey.get<boolean>("autoAddChats")) ?? false;
  form.autoAddGroups = (await Homey.get<boolean>("autoAddGroups")) ?? false;
  form.autoAddChannels = (await Homey.get<boolean>("autoAddChannels")) ?? false;
  form.markdown = (await Homey.get<string>("markdown")) || "none";
  form.linkPreview = !((await Homey.get<boolean>("disableWebPagePreview")) ?? false);
  form.useBll = (await Homey.get<boolean>("useBll")) ?? false;
  form.privacyCommand = (await Homey.get<boolean>("privacyCommand")) ?? false;
  businessConnections.value = await getJsonSetting<BusinessConnection[]>("businessConnections", []);
  gotData.value = true;
});

async function save() {
  gotData.value = false;
  try {
    await Homey.set("use-password", form.usePassword);
    if (form.usePassword && form.password) {
      await Homey.set("password", form.password);
    }
    await Homey.set("autoAddChats", form.autoAddChats);
    await Homey.set("autoAddGroups", form.autoAddGroups);
    await Homey.set("autoAddChannels", form.autoAddChannels);
    if (form.markdown === "none") {
      await Homey.unset("markdown");
    } else {
      await Homey.set("markdown", form.markdown);
    }
    await Homey.set("disableWebPagePreview", !form.linkPreview);
    await Homey.set("useBll", form.useBll);
    await Homey.set("privacyCommand", form.privacyCommand);
    // A new token restarts the bot, so write it only after a change.
    const token = form.token.trim();
    if (token !== savedToken) {
      await Homey.set("bot-token", token);
    }
    props.changeView(Views.MainMenu);
  } catch (error) {
    gotData.value = true;
    await Homey.alert(String(error));
  }
}
</script>

<template>
  <Loading v-if="!gotData" />
  <MenuWrapper
    v-else
    :title="Homey.__('settings.mainMenu.bot')"
    :on-back="() => changeView(Views.MainMenu)"
  >
    <template #action>
      <button
        class="textButton strong hy-nostyle"
        @click="save"
      >
        {{ Homey.__("settings.misc.save") }}
      </button>
    </template>

    <MenuItemGroup
      :title="Homey.__('settings.botSettings.connection')"
      :hint="Homey.__('settings.botSettings.tokenHint')"
    >
      <label class="field hy-nostyle">
        <span class="sub">{{ Homey.__("settings.botSettings.botToken") }}</span>
        <input
          v-model="form.token"
          class="hy-nostyle"
          type="password"
          autocomplete="off"
          :placeholder="Homey.__('settings.botSettings.botTokenPlaceholder')"
        />
      </label>
    </MenuItemGroup>

    <MenuItemGroup
      :title="Homey.__('settings.botSettings.access')"
      :hint="form.usePassword ? Homey.__('settings.botSettings.passwordHint') : undefined"
    >
      <SwitchRow
        v-model="form.usePassword"
        :title="Homey.__('settings.botSettings.usePassword')"
      />
      <label
        v-if="form.usePassword"
        class="field hy-nostyle"
      >
        <span class="sub">{{ Homey.__("settings.botSettings.password") }}</span>
        <input
          v-model="form.password"
          class="hy-nostyle"
          type="password"
          autocomplete="off"
          :placeholder="Homey.__('settings.botSettings.passwordPlaceholder')"
        />
      </label>
    </MenuItemGroup>

    <MenuItemGroup
      :title="Homey.__('settings.botSettings.autoAdd')"
      :hint="Homey.__('settings.botSettings.autoAddHint')"
    >
      <SwitchRow
        v-model="form.autoAddChats"
        :title="Homey.__('settings.botSettings.autoAddChats')"
      />
      <SwitchRow
        v-model="form.autoAddGroups"
        :title="Homey.__('settings.botSettings.autoAddGroups')"
      />
      <SwitchRow
        v-model="form.autoAddChannels"
        :title="Homey.__('settings.botSettings.autoAddChannels')"
      />
    </MenuItemGroup>

    <MenuItemGroup
      :title="Homey.__('settings.botSettings.messages')"
      :hint="Homey.__('settings.botSettings.privacyCommandHint')"
    >
      <div class="row">
        {{ Homey.__("settings.botSettings.formatting") }}
        <SelectField
          v-model="form.markdown"
          :label="Homey.__('settings.botSettings.formatting')"
          :options="markdownOptions"
        />
      </div>
      <SwitchRow
        v-model="form.linkPreview"
        :title="Homey.__('settings.botSettings.linkPreview')"
      />
      <SwitchRow
        v-model="form.useBll"
        title="Better Logic Library"
        :sub="Homey.__('settings.botSettings.bllHint')"
      />
      <SwitchRow
        v-model="form.privacyCommand"
        :title="Homey.__('settings.botSettings.privacyCommand')"
      />
    </MenuItemGroup>

    <MenuItemGroup title="Telegram Business">
      <div
        v-for="connection in businessConnections"
        :key="connection.id"
        class="row"
      >
        {{ connection.name }}
        <span class="badge on">{{ Homey.__("settings.business.connected") }}</span>
      </div>
      <div class="row">
        <span class="grow">
          <template v-if="businessConnections.length === 0">{{ Homey.__("settings.business.notConnected") }}</template>
          <span class="sub">{{ Homey.__("settings.business.hint") }}</span>
        </span>
        <button
          class="textButton hy-nostyle"
          :aria-expanded="showBusinessHelp"
          @click="showBusinessHelp = !showBusinessHelp"
        >
          {{ Homey.__("settings.business.howTo") }}
        </button>
      </div>
      <div
        v-if="showBusinessHelp"
        class="content"
      >
        <ol>
          <li>{{ Homey.__("settings.business.step1") }}</li>
          <li>{{ Homey.__("settings.business.step2") }}</li>
          <li>{{ Homey.__("settings.business.step3") }}</li>
        </ol>
      </div>
    </MenuItemGroup>
  </MenuWrapper>
</template>
