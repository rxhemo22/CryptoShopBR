<script setup lang="ts">
import { computed } from 'vue'
import { catalog } from '@/data/catalogStore'
import { cartItems, maxQty, removeLine, setQty, subtotalCents } from '@/data/cartStore'
import { formatPrice, safeImageSrc } from '@/utils/format'

const shipping = computed(() => (cartItems.value.length ? catalog.settings.shippingCents : 0))
const total = computed(() => subtotalCents.value + shipping.value)
const money = (cents: number) => formatPrice(cents, catalog.settings.currency)
</script>

<template>
  <section>
    <h1>Your cart</h1>

    <div v-if="catalog.status === 'loading' && cartItems.length === 0" class="empty" aria-live="polite">
      <p class="muted">Loading&hellip;</p>
    </div>

    <div v-else-if="cartItems.length === 0" class="empty">
      <h2>Your cart is empty</h2>
      <p class="muted">Add something you like and it will show up here.</p>
      <RouterLink to="/" class="btn btn-blue">Browse products</RouterLink>
    </div>

    <div v-else class="layout-2">
      <div>
        <div v-for="item in cartItems" :key="item.product.id" class="line">
          <img v-if="safeImageSrc(item.product.image)" :src="safeImageSrc(item.product.image)" alt="" />
          <div v-else class="thumb-ph"></div>
          <div>
            <h3>
              <RouterLink :to="`/product/${item.product.slug}`">{{ item.product.name }}</RouterLink>
            </h3>
            <p class="price">{{ money(item.product.priceCents) }}</p>
            <button class="btn btn-ghost btn-sm" type="button" @click="removeLine(item.product.id)">Remove</button>
          </div>
          <div class="qty">
            <button
              type="button"
              :aria-label="`Fewer ${item.product.name}`"
              @click="setQty(item.product, item.qty - 1)"
            >
              &minus;
            </button>
            <output aria-live="polite">{{ item.qty }}</output>
            <button
              type="button"
              :aria-label="`More ${item.product.name}`"
              :disabled="item.qty >= maxQty(item.product)"
              @click="setQty(item.product, item.qty + 1)"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <aside class="panel">
        <h2>Summary</h2>
        <div class="totals">
          <div>
            <span>Subtotal</span><span>{{ money(subtotalCents) }}</span>
          </div>
          <div>
            <span>Shipping</span><span>{{ money(shipping) }}</span>
          </div>
          <div class="grand">
            <span>Total</span><span>{{ money(total) }}</span>
          </div>
        </div>
        <p class="muted">You pay in crypto after placing the order.</p>
        <RouterLink to="/checkout" class="btn">Checkout</RouterLink>
      </aside>
    </div>
  </section>
</template>
