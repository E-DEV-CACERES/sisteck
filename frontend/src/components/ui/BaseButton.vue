<script setup lang="ts">
import Button from 'primevue/button';
import { computed } from 'vue';

const props = defineProps<{
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
  size?: 'sm' | 'md';
  icon?: string;
  fluid?: boolean;
}>();

const severity = computed(() => (props.variant === 'danger' ? 'danger' : undefined));
</script>

<template>
  <Button
    :type="type ?? 'button'"
    :loading="loading"
    :disabled="disabled || loading"
    :severity="severity"
    :outlined="variant === 'secondary'"
    :size="size === 'sm' ? 'small' : undefined"
    :fluid="fluid"
  >
    <i v-if="icon && !loading" :class="icon" aria-hidden="true" />
    <slot />
  </Button>
</template>
