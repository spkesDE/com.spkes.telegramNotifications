<script setup lang="ts">
import Homey from "../Homey";
import {Views} from "../statics/views";
import MenuWrapper from "../components/UIComps/MenuWrapper.vue";
import MenuItemGroup from "../components/UIComps/MenuItemGroup.vue";

defineProps<{
  changeView: (view: Views) => void
}>();

const libraries = [
  `grammY ${import.meta.env.VITE_GRAMMY_VERSION}`,
  `Better Logic Library ${import.meta.env.VITE_BETTER_LOGIC_VERSION}`,
  `Vue ${import.meta.env.VITE_VUE_VERSION}`,
  "TypeScript, because it's better!"
];
const translators = [
  {name: "Twan_Veugelers", lang: "GB NL"},
  {name: "ilpaolino", lang: "IT"},
  {name: "oleg", lang: "RU"},
  {name: "ChatGTP-3", lang: "PL ES DK SE NO FR"}
];
</script>

<template>
  <MenuWrapper
    :title="Homey.__('settings.mainMenu.help')"
    :on-back="() => changeView(Views.MainMenu)"
  >
    <MenuItemGroup :title="Homey.__('settings.botSettings.setup.title')">
      <div class="content">
        <ol>
          <li>{{ Homey.__("settings.botSettings.setup.step1") }}</li>
          <li>
            {{ Homey.__("settings.botSettings.setup.step2") }}<br />
            {{ Homey.__("settings.botSettings.setup.step2-1") }}<br />
            {{ Homey.__("settings.botSettings.setup.step2-2") }}
          </li>
          <li>{{ Homey.__("settings.botSettings.setup.step3") }}</li>
          <li>
            {{ Homey.__("settings.botSettings.setup.step4") }}<br />
            {{ Homey.__("settings.botSettings.setup.step4-1") }}
          </li>
        </ol>
      </div>
    </MenuItemGroup>

    <MenuItemGroup>
      <button
        class="row add hy-nostyle"
        @click="Homey.popup('https://t.me/homeyCommunity')"
      >
        <i class="fas fa-paper-plane"></i> {{ Homey.__("settings.aboutMenu.joinTelegram") }}
      </button>
    </MenuItemGroup>

    <MenuItemGroup :title="Homey.__('settings.aboutMenu.using')">
      <div class="content">
        <ul>
          <li
            v-for="library in libraries"
            :key="library"
          >{{ library }}</li>
        </ul>
      </div>
    </MenuItemGroup>

    <MenuItemGroup :title="Homey.__('settings.aboutMenu.contributors')">
      <div class="content">
        <ul>
          <li
            v-for="translator in translators"
            :key="translator.name"
          >{{ Homey.__("settings.aboutMenu.translator", translator) }}</li>
          <li>{{ Homey.__("settings.aboutMenu.dev", {name: "Arie J. Godschalk", app: "Better Logic Library"}) }}</li>
          <li>{{ Homey.__("settings.aboutMenu.contributor", {name: "Enyineer"}) }}</li>
          <li><strong>{{ Homey.__("settings.aboutMenu.community") }}</strong></li>
        </ul>
      </div>
    </MenuItemGroup>
  </MenuWrapper>
</template>
