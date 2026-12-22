<script setup lang="ts">
defineProps<{
  title?: string
  hint?: string
}>();
</script>

<template>
  <section class="group">
    <h2
      v-if="title"
      class="hy-nostyle"
    >
      {{ title }}
    </h2>
    <div class="card">
      <slot />
    </div>
    <p
      v-if="hint"
      class="hint hy-nostyle"
    >
      {{ hint }}
    </p>
  </section>
</template>
