<script setup lang="ts">
import Homey from "../../Homey";

defineProps<{
  message: string
}>();

defineEmits<{
  confirm: []
  close: []
}>();
</script>

<template>
  <div
    class="popupOverlay"
    @click.self="$emit('close')"
  >
    <div
      class="popup"
      role="alertdialog"
      aria-modal="true"
      :aria-label="message"
    >
      <p class="hy-nostyle">{{ message }}</p>
      <div>
        <button
          class="hy-nostyle"
          @click="$emit('close')"
        >
          {{ Homey.__("settings.misc.no") }}
        </button>
        <button
          class="danger-bg hy-nostyle"
          @click="$emit('confirm')"
        >
          {{ Homey.__("settings.misc.yes") }}
        </button>
      </div>
    </div>
  </div>
</template>
