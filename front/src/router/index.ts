import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomeView },
    { path: '/product/:slug', component: () => import('@/views/ProductDetailView.vue') },
    { path: '/cart', component: () => import('@/views/CartView.vue') },
    { path: '/checkout', component: () => import('@/views/CheckoutView.vue') },
    { path: '/order/:number?', component: () => import('@/views/OrderView.vue') },
    { path: '/admin', component: () => import('@/views/AdminView.vue') },
    { path: '/admin/orders', component: () => import('@/views/AdminOrdersView.vue') },
    // Temporary pages; each gets its real content in a later stage.
    { path: '/login', component: () => import('@/views/PlaceholderView.vue'), meta: { title: 'Login' } },
    { path: '/privacy', component: () => import('@/views/PlaceholderView.vue'), meta: { title: 'Privacy policy' } },
    { path: '/terms', component: () => import('@/views/PlaceholderView.vue'), meta: { title: 'Terms & conditions' } },
    {
      path: '/shipping-returns',
      component: () => import('@/views/PlaceholderView.vue'),
      meta: { title: 'Shipping & returns' },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: (to, from, saved) => saved ?? (to.path === from.path ? false : { top: 0 }),
})
