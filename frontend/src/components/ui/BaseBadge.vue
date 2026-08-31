<script setup lang="ts">
import Tag from 'primevue/tag';

defineProps<{
  label: string;
  color?: 'blue' | 'green' | 'yellow' | 'gray' | 'red';
}>();

const severityMap: Record<string, 'info' | 'success' | 'warn' | 'secondary' | 'danger' | undefined> = {
  blue: 'info',
  green: 'success',
  yellow: 'warn',
  gray: 'secondary',
  red: 'danger',
};
</script>

<template>
  <Tag :value="label" :severity="severityMap[color ?? 'blue']" />
</template>
