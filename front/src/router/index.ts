import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomeView },
    { path: '/product/:slug', component: () => import('@/views/ProductDetailView.vue') },
    { path: '/cart', component: () => import('@/views/CartView.vue'), meta: { title: 'Cart' } },
    { path: '/checkout', component: () => import('@/views/CheckoutView.vue'), meta: { title: 'Checkout' } },
    { path: '/order/:number?', component: () => import('@/views/OrderView.vue'), meta: { title: 'Your order' } },
    { path: '/admin', component: () => import('@/views/AdminView.vue'), meta: { title: 'Admin' } },
    { path: '/admin/orders', component: () => import('@/views/AdminOrdersView.vue'), meta: { title: 'Orders' } },
    { path: '/login', component: () => import('@/views/PlaceholderView.vue'), meta: { title: 'Login' } },
    { path: '/privacy', component: () => import('@/views/legal/PrivacyView.vue'), meta: { title: 'Privacy policy' } },
    { path: '/terms', component: () => import('@/views/legal/TermsView.vue'), meta: { title: 'Terms and conditions' } },
    {
      path: '/shipping-returns',
      component: () => import('@/views/legal/ShippingReturnsView.vue'),
      meta: { title: 'Shipping and returns' },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
    { path: '/admin/content', component: () => import('@/views/AdminContentView.vue'), meta: { title: 'Page content' } },
  ],
  scrollBehavior: (to, from, saved) => saved ?? (to.path === from.path ? false : { top: 0 }),
})
