<script setup lang="ts">
defineProps<{
  title: string
  sub?: string
}>();

const checked = defineModel<boolean>({required: true});
</script>

<template>
  <label class="row hy-nostyle">
    <span class="grow">
      {{ title }}
      <span
        v-if="sub"
        class="sub"
      >{{ sub }}</span>
    </span>
    <input
      v-model="checked"
      class="switch hy-nostyle"
      type="checkbox"
      role="switch"
    />
  </label>
</template>
