import { createRouter, createWebHistory } from 'vue-router'
import { ensureSession, isAdmin, isLoggedIn } from '@/data/authStore'
import HomeView from '@/views/HomeView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    requiresAuth?: boolean
    requiresAdmin?: boolean
    guestOnly?: boolean
  }
}

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomeView },
    { path: '/product/:slug', component: () => import('@/views/ProductDetailView.vue') },
    { path: '/cart', component: () => import('@/views/CartView.vue'), meta: { title: 'Cart' } },
    { path: '/checkout', component: () => import('@/views/CheckoutView.vue'), meta: { title: 'Checkout' } },
    { path: '/order/:number?', component: () => import('@/views/OrderView.vue'), meta: { title: 'Your order' } },

    // Customer accounts
    {
      path: '/login',
      component: () => import('@/views/account/LoginView.vue'),
      meta: { title: 'Log in', guestOnly: true },
    },
    {
      path: '/register',
      component: () => import('@/views/account/RegisterView.vue'),
      meta: { title: 'Create account', guestOnly: true },
    },
    {
      path: '/verify-email',
      component: () => import('@/views/account/VerifyEmailView.vue'),
      meta: { title: 'Confirm your email' },
    },
    {
      path: '/forgot-password',
      component: () => import('@/views/account/ForgotPasswordView.vue'),
      meta: { title: 'Forgot password' },
    },
    {
      path: '/reset-password',
      component: () => import('@/views/account/ResetPasswordView.vue'),
      meta: { title: 'Reset password' },
    },
    {
      path: '/account',
      component: () => import('@/views/account/AccountView.vue'),
      meta: { title: 'Your account', requiresAuth: true },
    },

    // Admin: its own login page, not linked from the public site
    {
      path: '/admin/login',
      component: () => import('@/views/admin/AdminLoginView.vue'),
      meta: { title: 'Admin login', guestOnly: true },
    },
    { path: '/admin', component: () => import('@/views/AdminView.vue'), meta: { title: 'Admin', requiresAdmin: true } },
    {
      path: '/admin/orders',
      component: () => import('@/views/AdminOrdersView.vue'),
      meta: { title: 'Orders', requiresAdmin: true },
    },
    {
      path: '/admin/content',
      component: () => import('@/views/AdminContentView.vue'),
      meta: { title: 'Page content', requiresAdmin: true },
    },

    { path: '/privacy', component: () => import('@/views/legal/PrivacyView.vue'), meta: { title: 'Privacy policy' } },
    { path: '/terms', component: () => import('@/views/legal/TermsView.vue'), meta: { title: 'Terms and conditions' } },
    {
      path: '/shipping-returns',
      component: () => import('@/views/legal/ShippingReturnsView.vue'),
      meta: { title: 'Shipping and returns' },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: (to, from, saved) => saved ?? (to.path === from.path ? false : { top: 0 }),
})

/**
 * These checks are for convenience only. The server enforces permissions on every request.
 * Only guarded pages wait for the session restore, so public pages are never delayed by it.
 */
router.beforeEach(async (to) => {
  // Old links and the "session ended" redirect in the admin page point at /login?redirect=/admin...
  const wanted = typeof to.query.redirect === 'string' ? to.query.redirect : ''
  if (to.path === '/login' && wanted.startsWith('/admin')) {
    return { path: '/admin/login', query: { redirect: wanted } }
  }

  const { requiresAuth, requiresAdmin, guestOnly } = to.meta
  if (!requiresAuth && !requiresAdmin && !guestOnly) return true

  await ensureSession()

  if (guestOnly && isLoggedIn.value) return isAdmin.value ? '/admin' : '/account'
  if (requiresAdmin && !isLoggedIn.value) return { path: '/admin/login', query: { redirect: to.fullPath } }
  if (requiresAuth && !isLoggedIn.value) return { path: '/login', query: { redirect: to.fullPath } }
  if (requiresAdmin && !isAdmin.value) return '/account'
  return true
})

export default router
