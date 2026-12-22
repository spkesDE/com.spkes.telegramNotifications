<script setup lang="ts">
import {ref} from "vue";
import Homey from "../Homey";
import ConfirmPopup from "./UIComps/ConfirmPopup.vue";
import MenuItemGroup from "./UIComps/MenuItemGroup.vue";

defineProps<{
  text: string
  name: string
}>();

const emit = defineEmits<{
  delete: []
}>();

const showPopup = ref(false);
</script>

<template>
  <MenuItemGroup>
    <button
      class="row center danger hy-nostyle"
      @click="showPopup = true"
    >
      {{ text }}
    </button>
  </MenuItemGroup>
  <ConfirmPopup
    v-if="showPopup"
    :message="Homey.__('settings.misc.confirmDelete', {name})"
    @confirm="emit('delete')"
    @close="showPopup = false"
  />
</template>
