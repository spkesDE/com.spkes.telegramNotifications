<script setup lang="ts">
import Homey from "../../Homey";

defineProps<{
  title: string
  onBack: () => void
}>();
</script>

<template>
  <header class="topBar hy-nostyle">
    <button
      class="textButton hy-nostyle"
      @click="onBack()"
    >
      <i class="fa fa-chevron-left"></i> {{ Homey.__("settings.misc.back") }}
    </button>
    <h1 class="hy-nostyle">{{ title }}</h1>
    <div class="action">
      <slot name="action" />
    </div>
  </header>
  <main class="pageContent">
    <slot />
  </main>
</template>
