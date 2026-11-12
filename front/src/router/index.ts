import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

// Lazy-loaded route components
const HomeView = () => import('@/views/HomeView.vue')
const ProductsView = () => import('@/views/ProductsView.vue')
const ProductDetailView = () => import('@/views/ProductDetailView.vue')
const CartView = () => import('@/views/CartView.vue')
const CheckoutView = () => import('@/views/CheckoutView.vue')
const CheckoutSuccessView = () => import('@/views/CheckoutSuccessView.vue')
const AccountView = () => import('@/views/AccountView.vue')
const OrdersView = () => import('@/views/account/OrdersView.vue')
const OrderDetailView = () => import('@/views/account/OrderDetailView.vue')
const LoginView = () => import('@/views/auth/LoginView.vue')
const RegisterView = () => import('@/views/auth/RegisterView.vue')
const ForgotPasswordView = () => import('@/views/auth/ForgotPasswordView.vue')
const ResetPasswordView = () => import('@/views/auth/ResetPasswordView.vue')
const NotFoundView = () => import('@/views/NotFoundView.vue')

// Admin views
const AdminLayout = () => import('@/views/admin/AdminLayout.vue')
const AdminDashboard = () => import('@/views/admin/AdminDashboard.vue')
const AdminProducts = () => import('@/views/admin/AdminProducts.vue')
const AdminOrders = () => import('@/views/admin/AdminOrders.vue')
const AdminCustomers = () => import('@/views/admin/AdminCustomers.vue')
const AdminReturns = () => import('@/views/admin/AdminReturns.vue')
const AdminAnalytics = () => import('@/views/admin/AdminAnalytics.vue')
const AdminSettings = () => import('@/views/admin/AdminSettings.vue')

const routes: RouteRecordRaw[] = [
  // ─── Public ─────────────────────────────────────────────────────────────
  {
    path: '/',
    name: 'home',
    component: HomeView,
  },
  {
    path: '/products',
    name: 'products',
    component: ProductsView,
  },
  {
    path: '/products/:slug',
    name: 'product-detail',
    component: ProductDetailView,
  },
  {
    path: '/cart',
    name: 'cart',
    component: CartView,
  },

  // ─── Checkout (requires auth) ────────────────────────────────────────────
  {
    path: '/checkout',
    name: 'checkout',
    component: CheckoutView,
    meta: { requiresAuth: true },
  },
  {
    path: '/checkout/success',
    name: 'checkout-success',
    component: CheckoutSuccessView,
    meta: { requiresAuth: true },
  },

  // ─── Account (requires auth) ─────────────────────────────────────────────
  {
    path: '/account',
    name: 'account',
    component: AccountView,
    meta: { requiresAuth: true },
  },
  {
    path: '/account/orders',
    name: 'account-orders',
    component: OrdersView,
    meta: { requiresAuth: true },
  },
  {
    path: '/account/orders/:id',
    name: 'account-order-detail',
    component: OrderDetailView,
    meta: { requiresAuth: true },
  },

  // ─── Auth ────────────────────────────────────────────────────────────────
  {
    path: '/auth/login',
    name: 'login',
    component: LoginView,
    meta: { guestOnly: true },
  },
  {
    path: '/auth/register',
    name: 'register',
    component: RegisterView,
    meta: { guestOnly: true },
  },
  {
    path: '/auth/forgot-password',
    name: 'forgot-password',
    component: ForgotPasswordView,
    meta: { guestOnly: true },
  },
  {
    path: '/auth/reset-password',
    name: 'reset-password',
    component: ResetPasswordView,
  },

  // ─── Admin ───────────────────────────────────────────────────────────────
  {
    path: '/admin',
    component: AdminLayout,
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      {
        path: '',
        name: 'admin',
        component: AdminDashboard,
      },
      {
        path: 'products',
        name: 'admin-products',
        component: AdminProducts,
      },
      {
        path: 'orders',
        name: 'admin-orders',
        component: AdminOrders,
      },
      {
        path: 'customers',
        name: 'admin-customers',
        component: AdminCustomers,
      },
      {
        path: 'returns',
        name: 'admin-returns',
        component: AdminReturns,
      },
      {
        path: 'analytics',
        name: 'admin-analytics',
        component: AdminAnalytics,
      },
      {
        path: 'settings',
        name: 'admin-settings',
        component: AdminSettings,
      },
    ],
  },

  // ─── 404 ─────────────────────────────────────────────────────────────────
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: NotFoundView,
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(_to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    return { top: 0 }
  },
})

// ─── Navigation Guards ────────────────────────────────────────────────────────
router.beforeEach(async (to, _from, next) => {
  const authStore = useAuthStore()

  // Try to load user if we have a token but no user yet
  if (authStore.accessToken && !authStore.user) {
    await authStore.loadUser()
  }

  // requiresAuth: redirect to login if not authenticated
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return next({ name: 'login', query: { redirect: to.fullPath } })
  }

  // requiresAdmin: redirect to home if not admin
  if (to.meta.requiresAdmin && !authStore.isAdmin) {
    return next({ name: 'home' })
  }

  // guestOnly: redirect to home if already authenticated
  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return next({ name: 'home' })
  }

  next()
})

export default router
