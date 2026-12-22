<script setup lang="ts">
import Homey from "../Homey";
import type {LogEntry} from "../types/models";

const props = defineProps<{
  entry: LogEntry
}>();

const labels = ["info", "error", "debug"];
const isError = props.entry.type === 1;
</script>

<template>
  <div class="content">
    <div class="logHead">
      <strong :class="{danger: isError}">{{ Homey.__(`settings.logMenu.${labels[entry.type] ?? "info"}`) }}</strong>
      <span class="sub">{{ entry.date }}</span>
    </div>
    <div class="code">{{ entry.message }}</div>
  </div>
</template>
