import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { ensureSession } from '@/data/authStore'
import './styles/tokens.css'
import './styles/base.css'
import './styles/polish.css'
import './styles/home.css'
import './styles/theme.css'

void ensureSession() // restores a previous login in the background; public pages do not wait for it

createApp(App).use(router).mount('#app')
