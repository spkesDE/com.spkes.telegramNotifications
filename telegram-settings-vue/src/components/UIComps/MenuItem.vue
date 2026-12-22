<script setup lang="ts">
defineProps<{
  title: string
  sub: string
  icon: string
  color: string
}>();

defineEmits<{
  click: []
}>();
</script>

<template>
  <button
    class="row hy-nostyle"
    @click="$emit('click')"
  >
    <span
      class="menuIcon"
      :style="{background: color}"
    >
      <i :class="`fas ${icon}`"></i>
    </span>
    <span class="grow">
      {{ title }}
      <span class="sub">{{ sub }}</span>
    </span>
    <i class="fa fa-chevron-right"></i>
  </button>
</template>
