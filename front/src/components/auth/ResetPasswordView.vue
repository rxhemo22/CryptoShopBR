<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { useUiStore } from "@/stores/ui";
import AuthCard from "@/components/auth/AuthCard.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import BaseInput from "@/components/ui/BaseInput.vue";

const auth = useAuthStore();
const ui = useUiStore();
const route = useRoute();
const router = useRouter();

const token = computed(() => {
  const raw = route.query.token;
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === "string" ? value : "";
});

const password = ref("");
const confirm = ref("");
const errors = reactive<{ password?: string; confirm?: string }>({});
const saving = ref(false);
const error = ref("");

async function submit() {
  error.value = "";
  errors.password =
    password.value.length >= 8 ? undefined : "Use at least 8 characters.";
  errors.confirm =
    confirm.value === password.value ? undefined : "Passwords do not match.";
  if (errors.password || errors.confirm) return;

  saving.value = true;
  try {
    await auth.resetPassword(token.value, password.value);
    ui.toastSuccess(
      "Password updated",
      "You can now sign in with your new password.",
    );
    router.push({ name: "login" });
  } catch {
    error.value =
      "This reset link is invalid or has expired. Please request a new one.";
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <AuthCard v-if="!token" title="Link not valid">
    <p class="note">
      This password reset link is missing or incomplete. Please request a new
      one.
    </p>
    <template #footer>
      <RouterLink to="/auth/forgot-password">Request a new link</RouterLink>
    </template>
  </AuthCard>

  <AuthCard
    v-else
    title="Choose a new password"
    subtitle="Pick something you have not used before."
    :error="error"
    @submit="submit"
  >
    <BaseInput
      v-model="password"
      label="New password"
      type="password"
      autocomplete="new-password"
      hint="At least 8 characters."
      :error="errors.password"
      required
    />
    <BaseInput
      v-model="confirm"
      label="Confirm new password"
      type="password"
      autocomplete="new-password"
      :error="errors.confirm"
      required
    />
    <BaseButton type="submit" block :loading="saving"
      >Update password</BaseButton
    >

    <template #footer>
      <RouterLink to="/auth/login">Back to sign in</RouterLink>
    </template>
  </AuthCard>
</template>

<style scoped>
.note {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
</style>
