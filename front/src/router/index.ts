import { createRouter, createWebHistory } from "vue-router";
import type { RouteRecordRaw } from "vue-router";
import { useAuthStore } from "@/stores/auth";

declare module "vue-router" {
  interface RouteMeta {
    title?: string;
    requiresAuth?: boolean;
    requiresAdmin?: boolean;
    guestOnly?: boolean;
  }
}

const appName = import.meta.env.VITE_APP_NAME ?? "Your Store";

// Lazy-loaded route components
const HomeView = () => import("@/views/HomeView.vue");
const ProductsView = () => import("@/views/ProductsView.vue");
const ProductDetailView = () => import("@/views/ProductDetailView.vue");
const CartView = () => import("@/views/CartView.vue");
const CheckoutView = () => import("@/views/CheckoutView.vue");
const CheckoutSuccessView = () => import("@/views/CheckoutSuccessView.vue");
const AccountView = () => import("@/views/AccountView.vue");
const OrdersView = () => import("@/views/account/OrdersView.vue");
const OrderDetailView = () => import("@/views/account/OrderDetailView.vue");
const LoginView = () => import("@/views/auth/LoginView.vue");
const RegisterView = () => import("@/views/auth/RegisterView.vue");
const ForgotPasswordView = () => import("@/views/auth/ForgotPasswordView.vue");
const ResetPasswordView = () => import("@/views/auth/ResetPasswordView.vue");
const NotFoundView = () => import("@/views/NotFoundView.vue");

// Admin views
const AdminLayout = () => import("@/views/admin/AdminLayout.vue");
const AdminDashboard = () => import("@/views/admin/AdminDashboard.vue");
const AdminProducts = () => import("@/views/admin/AdminProducts.vue");
const AdminOrders = () => import("@/views/admin/AdminOrders.vue");
const AdminCustomers = () => import("@/views/admin/AdminCustomers.vue");
const AdminReturns = () => import("@/views/admin/AdminReturns.vue");
const AdminAnalytics = () => import("@/views/admin/AdminAnalytics.vue");
const AdminSettings = () => import("@/views/admin/AdminSettings.vue");

const routes: RouteRecordRaw[] = [
  // ─── Public (guest checkout allowed) ─────────────────────────────────────
  { path: "/", name: "home", component: HomeView, meta: { title: "Home" } },
  {
    path: "/products",
    name: "products",
    component: ProductsView,
    meta: { title: "Shop" },
  },
  {
    path: "/products/:slug",
    name: "product-detail",
    component: ProductDetailView,
  },
  { path: "/cart", name: "cart", component: CartView, meta: { title: "Cart" } },
  {
    path: "/checkout",
    name: "checkout",
    component: CheckoutView,
    meta: { title: "Checkout" },
  },
  {
    path: "/checkout/success",
    name: "checkout-success",
    component: CheckoutSuccessView,
    meta: { title: "Order received" },
  },

  // ─── Account (requires auth) ─────────────────────────────────────────────
  {
    path: "/account",
    name: "account",
    component: AccountView,
    meta: { requiresAuth: true, title: "My account" },
  },
  {
    path: "/account/orders",
    name: "account-orders",
    component: OrdersView,
    meta: { requiresAuth: true, title: "My orders" },
  },
  {
    path: "/account/orders/:id",
    name: "account-order-detail",
    component: OrderDetailView,
    meta: { requiresAuth: true, title: "Order" },
  },

  // ─── Auth ────────────────────────────────────────────────────────────────
  {
    path: "/auth/login",
    name: "login",
    component: LoginView,
    meta: { guestOnly: true, title: "Sign in" },
  },
  {
    path: "/auth/register",
    name: "register",
    component: RegisterView,
    meta: { guestOnly: true, title: "Create account" },
  },
  {
    path: "/auth/forgot-password",
    name: "forgot-password",
    component: ForgotPasswordView,
    meta: { guestOnly: true, title: "Forgot password" },
  },
  {
    path: "/auth/reset-password",
    name: "reset-password",
    component: ResetPasswordView,
    meta: { title: "Reset password" },
  },

  // ─── Admin ───────────────────────────────────────────────────────────────
  {
    path: "/admin",
    component: AdminLayout,
    meta: { requiresAuth: true, requiresAdmin: true, title: "Admin" },
    children: [
      { path: "", name: "admin", component: AdminDashboard },
      { path: "products", name: "admin-products", component: AdminProducts },
      { path: "orders", name: "admin-orders", component: AdminOrders },
      { path: "customers", name: "admin-customers", component: AdminCustomers },
      { path: "returns", name: "admin-returns", component: AdminReturns },
      { path: "analytics", name: "admin-analytics", component: AdminAnalytics },
      { path: "settings", name: "admin-settings", component: AdminSettings },
    ],
  },

  // ─── 404 ─────────────────────────────────────────────────────────────────
  {
    path: "/:pathMatch(.*)*",
    name: "not-found",
    component: NotFoundView,
    meta: { title: "Page not found" },
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(_to, _from, savedPosition) {
    if (savedPosition) return savedPosition;
    return { top: 0 };
  },
});

// ─── Navigation guards ────────────────────────────────────────────────────────
router.beforeEach(async (to) => {
  const authStore = useAuthStore();

  // Load the user if we have a token but no user yet
  if (authStore.accessToken && !authStore.user) {
    await authStore.loadUser();
  }

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return { name: "login", query: { redirect: to.fullPath } };
  }

  if (to.meta.requiresAdmin && !authStore.isAdmin) {
    return { name: "home" };
  }

  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return { name: "home" };
  }

  return true;
});

router.afterEach((to) => {
  const title = to.meta.title;
  document.title = title ? `${title} · ${appName}` : appName;
});

export default router;
