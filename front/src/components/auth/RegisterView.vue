<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { useUiStore } from "@/stores/ui";
import AuthCard from "@/components/auth/AuthCard.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import BaseInput from "@/components/ui/BaseInput.vue";

const auth = useAuthStore();
const ui = useUiStore();
const router = useRouter();

const firstName = ref("");
const lastName = ref("");
const email = ref("");
const password = ref("");
const confirm = ref("");

const errors = reactive<{
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  confirm?: string;
}>({});

onMounted(() => auth.clearError());

function validate(): boolean {
  errors.firstName = firstName.value.trim()
    ? undefined
    : "Enter your first name.";
  errors.lastName = lastName.value.trim() ? undefined : "Enter your last name.";
  errors.email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())
    ? undefined
    : "Enter a valid email address.";
  errors.password =
    password.value.length >= 8 ? undefined : "Use at least 8 characters.";
  errors.confirm =
    confirm.value === password.value ? undefined : "Passwords do not match.";
  return (
    !errors.firstName &&
    !errors.lastName &&
    !errors.email &&
    !errors.password &&
    !errors.confirm
  );
}

async function submit() {
  auth.clearError();
  if (!validate()) return;
  try {
    await auth.register({
      firstName: firstName.value.trim(),
      lastName: lastName.value.trim(),
      email: email.value.trim(),
      password: password.value,
    });
    ui.toastSuccess("Account created", "Welcome!");
    router.push("/account");
  } catch {
    // The store already holds the error message, shown above the form.
  }
}
</script>

<template>
  <AuthCard
    title="Create account"
    subtitle="Track orders and check out faster next time."
    :error="auth.error"
    @submit="submit"
  >
    <div class="row">
      <BaseInput
        v-model="firstName"
        label="First name"
        autocomplete="given-name"
        :error="errors.firstName"
        required
      />
      <BaseInput
        v-model="lastName"
        label="Last name"
        autocomplete="family-name"
        :error="errors.lastName"
        required
      />
    </div>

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
      autocomplete="new-password"
      hint="At least 8 characters."
      :error="errors.password"
      required
    />
    <BaseInput
      v-model="confirm"
      label="Confirm password"
      type="password"
      autocomplete="new-password"
      :error="errors.confirm"
      required
    />

    <BaseButton type="submit" block :loading="auth.loading"
      >Create account</BaseButton
    >

    <template #footer>
      Already have an account? <RouterLink to="/auth/login">Sign in</RouterLink>
    </template>
  </AuthCard>
</template>

<style scoped>
.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-3);
}
</style>
