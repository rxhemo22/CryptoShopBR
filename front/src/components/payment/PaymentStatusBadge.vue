<script setup lang="ts">
import BaseBadge from "@/components/ui/BaseBadge.vue";
import { paymentStatusLabel, paymentStatusTone } from "@/utils/format";
import type { PaymentStatus } from "@/types/models";

defineProps<{ status: PaymentStatus }>();
</script>

<template>
  <BaseBadge :tone="paymentStatusTone(status)">{{
    paymentStatusLabel(status)
  }}</BaseBadge>
</template>
