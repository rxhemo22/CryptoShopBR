<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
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

const email = ref("");
const password = ref("");
const errors = reactive<{ email?: string; password?: string }>({});

const demo = import.meta.env.VITE_USE_MOCKS !== "false";

onMounted(() => auth.clearError());

// Only allow redirects to pages inside this site
function redirectTarget(): string {
  const raw = route.query.redirect;
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//")
    ? value
    : "/";
}

function validate(): boolean {
  errors.email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())
    ? undefined
    : "Enter a valid email address.";
  errors.password = password.value ? undefined : "Enter your password.";
  return !errors.email && !errors.password;
}

async function submit() {
  auth.clearError();
  if (!validate()) return;
  try {
    await auth.login({ email: email.value.trim(), password: password.value });
    ui.toastSuccess("Signed in");
    router.push(redirectTarget());
  } catch {
    // The store already holds the error message, shown above the form.
  }
}
</script>

<template>
  <AuthCard
    title="Sign in"
    subtitle="Welcome back. Sign in to see your orders."
    :error="auth.error"
    @submit="submit"
  >
    <p v-if="demo" class="demo">
      Demo mode: any email with a password of 8+ characters works. Use an email
      starting with “admin” to sign in as admin.
    </p>

    <BaseInput
      v-model="email"
      label="Email"
      type="email"
      autocomplete="email"
      :error="errors.email"
      required
    />
    <BaseInput
      v-model="password"
      label="Password"
      type="password"
      autocomplete="current-password"
      :error="errors.password"
      required
    />

    <RouterLink to="/auth/forgot-password" class="forgot"
      >Forgot your password?</RouterLink
    >

    <BaseButton type="submit" block :loading="auth.loading">Sign in</BaseButton>

    <template #footer>
      New here? <RouterLink to="/auth/register">Create an account</RouterLink>
    </template>
  </AuthCard>
</template>

<style scoped>
.demo {
  padding: var(--space-3) var(--space-4);
  background: var(--color-info-bg);
  color: var(--color-info);
  border-radius: var(--radius-md);
  font-size: var(--text-xs);
}
.forgot {
  align-self: flex-end;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.forgot:hover {
  color: var(--color-text);
}
</style>
