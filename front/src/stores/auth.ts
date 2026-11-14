import { defineStore } from "pinia";
import { ref, computed } from "vue";
import apiClient from "@/api/client";
import { capitalize } from "@/utils/format";
import type { User } from "@/types/models";
import type { LoginRequest, RegisterRequest, AuthResponse } from "@/types/api";

// Demo mode is the default. Set VITE_USE_MOCKS=false to use the real API.
const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== "false";
const SESSION_KEY = "demo-session";

const delay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

// ─── Demo helpers (removed once the real API is connected) ────────────────────
interface DemoSession {
  user: User;
  token: string;
}

function readDemoSession(): DemoSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as DemoSession) : null;
  } catch {
    return null;
  }
}

function writeDemoSession(session: DemoSession | null): void {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage can be blocked. The demo session just won't persist.
  }
}

function makeDemoUser(
  email: string,
  firstName?: string,
  lastName?: string,
): User {
  const now = new Date().toISOString();
  const local = email.split("@")[0] ?? "demo";
  return {
    id: `demo-${email.toLowerCase()}`,
    email,
    firstName:
      firstName || capitalize(local.replace(/[^a-zA-Z]/g, "") || "Demo"),
    lastName: lastName || "Customer",
    role: email.toLowerCase().startsWith("admin") ? "admin" : "customer",
    isEmailVerified: true,
    addresses: [],
    createdAt: now,
    updatedAt: now,
  };
}

export const useAuthStore = defineStore("auth", () => {
  // ─── State ─────────────────────────────────────────────────────────────────
  const user = ref<User | null>(null);
  const accessToken = ref<string | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  // ─── Getters ───────────────────────────────────────────────────────────────
  const isAuthenticated = computed(() => !!user.value && !!accessToken.value);
  const isAdmin = computed(() => user.value?.role === "admin");
  const isEmailVerified = computed(() => user.value?.isEmailVerified ?? false);

  // ─── Helpers ───────────────────────────────────────────────────────────────
  function setSession(userData: User, token: string): void {
    user.value = userData;
    accessToken.value = token;
    if (USE_MOCKS) writeDemoSession({ user: userData, token });
  }

  function clearSession(): void {
    user.value = null;
    accessToken.value = null;
    if (USE_MOCKS) writeDemoSession(null);
  }

  // ─── Restore session on app start (runs once, from the router guard) ───────
  let initPromise: Promise<void> | null = null;

  async function restoreSession(): Promise<void> {
    if (USE_MOCKS) {
      const saved = readDemoSession();
      if (saved) {
        user.value = saved.user;
        accessToken.value = saved.token;
      }
      return;
    }
    try {
      await refreshAccessToken(); // uses the httpOnly refresh cookie
      await loadUser();
    } catch {
      // No valid refresh cookie: the visitor is simply signed out.
      user.value = null;
      accessToken.value = null;
    }
  }

  function init(): Promise<void> {
    if (!initPromise) initPromise = restoreSession();
    return initPromise;
  }

  // ─── Actions ───────────────────────────────────────────────────────────────
  async function login(credentials: LoginRequest): Promise<void> {
    loading.value = true;
    error.value = null;
    try {
      if (USE_MOCKS) {
        await delay();
        if (credentials.password.length < 8)
          throw new Error("Invalid email or password.");
        setSession(makeDemoUser(credentials.email), `demo-token-${Date.now()}`);
        return;
      }
      const response = await apiClient.post<{
        success: boolean;
        data: AuthResponse;
      }>("/api/auth/login", credentials);
      const { user: userData, accessToken: token } = response.data.data;
      setSession(userData, token);
    } catch (err: unknown) {
      error.value = getErrorMessage(err);
      throw err;
    } finally {
      loading.value = false;
    }
  }

  async function register(data: RegisterRequest): Promise<void> {
    loading.value = true;
    error.value = null;
    try {
      if (USE_MOCKS) {
        await delay();
        setSession(
          makeDemoUser(data.email, data.firstName, data.lastName),
          `demo-token-${Date.now()}`,
        );
        return;
      }
      const response = await apiClient.post<{
        success: boolean;
        data: AuthResponse;
      }>("/api/auth/register", data);
      const { user: userData, accessToken: token } = response.data.data;
      setSession(userData, token);
    } catch (err: unknown) {
      error.value = getErrorMessage(err);
      throw err;
    } finally {
      loading.value = false;
    }
  }

  async function logout(): Promise<void> {
    try {
      if (!USE_MOCKS && accessToken.value) {
        await apiClient.post("/api/auth/logout");
      }
    } catch {
      // Ignore logout errors. We clear the local session either way.
    } finally {
      clearSession();
      error.value = null;
    }
  }

  async function loadUser(): Promise<void> {
    if (!accessToken.value || USE_MOCKS) return;
    try {
      const response = await apiClient.get<{ success: boolean; data: User }>(
        "/api/auth/me",
      );
      user.value = response.data.data ?? null;
    } catch {
      user.value = null;
      accessToken.value = null;
    }
  }

  async function refreshAccessToken(): Promise<string> {
    if (USE_MOCKS) {
      if (accessToken.value) return accessToken.value;
      throw new Error("Not signed in");
    }
    const response = await apiClient.post<{
      success: boolean;
      data: { accessToken: string };
    }>("/api/auth/refresh");
    const token = response.data.data.accessToken;
    accessToken.value = token;
    return token;
  }

  async function updateProfile(data: {
    firstName: string;
    lastName: string;
  }): Promise<void> {
    if (!user.value || !accessToken.value) return;
    if (USE_MOCKS) {
      await delay(200);
      const updated: User = {
        ...user.value,
        ...data,
        updatedAt: new Date().toISOString(),
      };
      setSession(updated, accessToken.value);
      return;
    }
    const response = await apiClient.put<{ success: boolean; data: User }>(
      "/api/auth/me",
      data,
    );
    user.value = response.data.data ?? user.value;
  }

  async function forgotPassword(email: string): Promise<void> {
    if (USE_MOCKS) {
      await delay();
      return;
    }
    await apiClient.post("/api/auth/forgot-password", { email });
  }

  async function resetPassword(token: string, password: string): Promise<void> {
    if (USE_MOCKS) {
      await delay();
      if (!token) throw new Error("This reset link is not valid.");
      return;
    }
    await apiClient.post("/api/auth/reset-password", { token, password });
  }

  function clearError(): void {
    error.value = null;
  }

  return {
    // State
    user,
    accessToken,
    loading,
    error,
    // Getters
    isAuthenticated,
    isAdmin,
    isEmailVerified,
    // Actions
    init,
    login,
    register,
    logout,
    loadUser,
    refreshAccessToken,
    updateProfile,
    forgotPassword,
    resetPassword,
    clearError,
  };
});

function getErrorMessage(err: unknown): string {
  if (typeof err === "object" && err !== null) {
    const e = err as {
      response?: { data?: { message?: string } };
      message?: string;
    };
    return e.response?.data?.message ?? e.message ?? "An error occurred";
  }
  return "An error occurred";
}
