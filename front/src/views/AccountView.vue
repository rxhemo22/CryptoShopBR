<script setup lang="ts">
import { ref, watch } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { useUiStore } from "@/stores/ui";
import BaseBadge from "@/components/ui/BaseBadge.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import BaseInput from "@/components/ui/BaseInput.vue";

const auth = useAuthStore();
const ui = useUiStore();
const router = useRouter();

const firstName = ref("");
const lastName = ref("");
const saving = ref(false);
const errorText = ref("");

// Fill the form from the signed-in user
watch(
  () => auth.user,
  (u) => {
    firstName.value = u?.firstName ?? "";
    lastName.value = u?.lastName ?? "";
  },
  { immediate: true },
);

async function save() {
  errorText.value = "";
  if (!firstName.value.trim() || !lastName.value.trim()) {
    errorText.value = "Please enter your first and last name.";
    return;
  }
  saving.value = true;
  try {
    await auth.updateProfile({
      firstName: firstName.value.trim(),
      lastName: lastName.value.trim(),
    });
    ui.toastSuccess("Profile updated");
  } catch {
    ui.toastError("Could not save your profile", "Please try again.");
  } finally {
    saving.value = false;
  }
}

async function signOut() {
  await auth.logout();
  ui.toast("Signed out");
  router.push("/");
}
</script>

<template>
  <div v-if="auth.user" class="view container">
    <header class="head">
      <h1>My account</h1>
      <p class="who">
        {{ auth.user.email }}
        <BaseBadge :tone="auth.isEmailVerified ? 'success' : 'warning'">
          {{ auth.isEmailVerified ? "Email verified" : "Email not verified" }}
        </BaseBadge>
      </p>
    </header>

    <div class="grid">
      <section class="panel">
        <h2>Profile</h2>
        <form class="form" novalidate @submit.prevent="save">
          <p v-if="errorText" class="form-error" role="alert">
            {{ errorText }}
          </p>
          <div class="row">
            <BaseInput
              v-model="firstName"
              label="First name"
              autocomplete="given-name"
              required
            />
            <BaseInput
              v-model="lastName"
              label="Last name"
              autocomplete="family-name"
              required
            />
          </div>
          <BaseInput
            :model-value="auth.user.email"
            label="Email"
            type="email"
            disabled
          />
          <div>
            <BaseButton type="submit" :loading="saving"
              >Save changes</BaseButton
            >
          </div>
        </form>
      </section>

      <aside class="panel">
        <h2>Shortcuts</h2>
        <ul class="links">
          <li><RouterLink to="/account/orders">My orders</RouterLink></li>
          <li v-if="auth.isAdmin">
            <RouterLink to="/admin">Admin dashboard</RouterLink>
          </li>
          <li><RouterLink to="/products">Continue shopping</RouterLink></li>
        </ul>
        <BaseButton variant="secondary" block @click="signOut"
          >Sign out</BaseButton
        >
      </aside>
    </div>

    <section class="panel addresses">
      <h2>Saved addresses</h2>
      <p v-if="!auth.user.addresses.length" class="muted">
        You have no saved addresses yet. Addresses you use at checkout can
        appear here later.
      </p>
      <ul v-else class="addr-list">
        <li v-for="(a, i) in auth.user.addresses" :key="i" class="addr">
          <strong>{{ a.firstName }} {{ a.lastName }}</strong>
          <span>{{ a.line1 }}</span>
          <span v-if="a.line2">{{ a.line2 }}</span>
          <span>{{ a.city }}, {{ a.state }} {{ a.postalCode }}</span>
          <span>{{ a.country }}</span>
          <span v-if="a.phone">{{ a.phone }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.head {
  margin-bottom: var(--space-6);
}
.who {
  margin-top: var(--space-2);
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
  color: var(--color-text-muted);
}

.grid {
  display: grid;
  gap: var(--space-5);
}
.panel {
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}
.panel h2 {
  font-size: var(--text-xl);
  margin-bottom: var(--space-4);
}

.form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.form-error {
  padding: var(--space-3) var(--space-4);
  background: var(--color-danger-bg);
  color: var(--color-danger);
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
}
.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-3);
}

.links {
  display: flex;
  flex-direction: column;
  margin-bottom: var(--space-5);
}
.links li {
  border-bottom: 1px solid var(--color-border);
}
.links a {
  display: block;
  padding: var(--space-3) 0;
  font-weight: 500;
}
.links a:hover {
  text-decoration: underline;
}

.addresses {
  margin-top: var(--space-5);
}
.muted {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.addr-list {
  display: grid;
  gap: var(--space-4);
}
.addr {
  display: flex;
  flex-direction: column;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.addr strong {
  color: var(--color-text);
}

@media (min-width: 900px) {
  .grid {
    grid-template-columns: 2fr 1fr;
  }
  .addr-list {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
