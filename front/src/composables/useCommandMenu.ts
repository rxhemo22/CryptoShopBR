import { ref } from 'vue'

export const menuOpen = ref(false)
export const openMenu = (): void => {
  menuOpen.value = true
}
export const closeMenu = (): void => {
  menuOpen.value = false
}
export const toggleMenu = (): void => {
  menuOpen.value = !menuOpen.value
}
