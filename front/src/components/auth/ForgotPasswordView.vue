<script setup lang="ts">
import { ref } from "vue";
import { RouterLink } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import AuthCard from "@/components/auth/AuthCard.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import BaseInput from "@/components/ui/BaseInput.vue";

const auth = useAuthStore();

const email = ref("");
const emailError = ref<string | undefined>();
const sending = ref(false);
const sent = ref(false);
const error = ref("");

async function submit() {
  error.value = "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    emailError.value = "Enter a valid email address.";
    return;
  }
  emailError.value = undefined;
  sending.value = true;
  try {
    await auth.forgotPassword(email.value.trim());
    sent.value = true;
  } catch {
    error.value = "We could not send the email. Please try again in a moment.";
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <AuthCard
    v-if="!sent"
    title="Forgot your password?"
    subtitle="Enter your email and we will send you a link to reset it."
    :error="error"
    @submit="submit"
  >
    <BaseInput
      v-model="email"
      label="Email"
      type="email"
      autocomplete="email"
      :error="emailError"
      required
    />
    <BaseButton type="submit" block :loading="sending"
      >Send reset link</BaseButton
    >

    <template #footer>
      <RouterLink to="/auth/login">Back to sign in</RouterLink>
    </template>
  </AuthCard>

  <AuthCard v-else title="Check your email">
    <p class="done">
      If an account exists for <strong>{{ email }}</strong>, a reset link is on
      its way. The link expires after a short time.
    </p>
    <template #footer>
      <RouterLink to="/auth/login">Back to sign in</RouterLink>
    </template>
  </AuthCard>
</template>

<style scoped>
.done {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
</style>
