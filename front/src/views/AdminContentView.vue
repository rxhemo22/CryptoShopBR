<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import ImageField from '@/components/admin/ImageField.vue'
import { isAdmin } from '@/data/adminSession'
import { catalog, refresh, saveSettings } from '@/data/catalogStore'
import { cloneHome } from '@/data/homeDefaults'
import { pushToast } from '@/data/toast'

const home = reactive(cloneHome(catalog.settings.home))
const saving = ref(false)

watch(
  () => catalog.settings.home,
  (v) => Object.assign(home, cloneHome(v)),
)

onMounted(() => {
  if (isAdmin.value) void refresh()
})

function addFeature() {
  if (home.features.length < 6) home.features.push({ title: '', text: '', image: '' })
}
function removeFeature(i: number) {
  home.features.splice(i, 1)
}
function move(i: number, d: -1 | 1) {
  const j = i + d
  const a = home.features[i]
  const b = home.features[j]
  if (!a || !b) return
  home.features[i] = b
  home.features[j] = a
}

async function save() {
  saving.value = true
  const res = await saveSettings({ ...catalog.settings, home: cloneHome(home) })
  saving.value = false
  pushToast(res.ok ? 'Saved' : res.error, res.ok ? 'ok' : 'err')
}
</script>

<template>
  <section>
    <div v-if="!isAdmin" class="panel login">
      <h1>Admin</h1>
      <p class="muted">Please log in first.</p>
      <RouterLink class="btn btn-gold" to="/admin/login">Go to login</RouterLink>
    </div>

    <template v-else>
      <div class="panel-head">
        <h1>Page content</h1>
        <div class="row-actions">
          <RouterLink class="btn btn-ghost" to="/admin">Products</RouterLink>
          <RouterLink class="btn btn-ghost" to="/">View site</RouterLink>
        </div>
      </div>
      <p class="muted">
        Write facts, not adjectives: materials, sizes, delivery times, prices. Anything you leave empty is simply not
        shown.
      </p>

      <form @submit.prevent="save">
        <div class="panel">
          <h2>Announcement bar</h2>
          <label class="check"
            ><input v-model="home.announcement.enabled" type="checkbox" /> Show the bar above the menu</label
          >
          <div class="field">
            <label for="a-text">Text</label>
            <input
              id="a-text"
              v-model="home.announcement.text"
              type="text"
              maxlength="140"
              placeholder="One short, concrete line"
            />
          </div>
          <div class="field">
            <label for="a-link">Link (optional)</label>
            <input
              id="a-link"
              v-model="home.announcement.link"
              type="text"
              maxlength="200"
              placeholder="/terms or https://…"
            />
          </div>
        </div>

        <div class="panel">
          <h2>Top of the home page</h2>
          <div class="field">
            <label for="h-head">Headline</label>
            <input
              id="h-head"
              v-model="home.hero.headline"
              type="text"
              maxlength="60"
              :placeholder="catalog.settings.storeName"
            />
          </div>
          <div class="field">
            <label for="h-sub">One sentence under it</label>
            <input id="h-sub" v-model="home.hero.subline" type="text" maxlength="160" />
          </div>
          <div class="field">
            <label for="h-btn">Button label</label>
            <input id="h-btn" v-model="home.hero.buttonLabel" type="text" maxlength="24" placeholder="Shop now" />
          </div>
          <ImageField id="h-img" v-model="home.hero.image" label="Background photo (wide, at least 1600 px)" />
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2>Features (up to 6)</h2>
            <button
              class="btn btn-ghost btn-sm"
              type="button"
              :disabled="home.features.length >= 6"
              @click="addFeature"
            >
              Add feature
            </button>
          </div>
          <p v-if="home.features.length === 0" class="muted">
            No features yet. Use them to explain what makes your products different.
          </p>
          <fieldset v-for="(f, i) in home.features" :key="i" class="feature-edit">
            <legend>Feature {{ i + 1 }}</legend>
            <div class="field">
              <label :for="`f-t-${i}`">Title</label>
              <input :id="`f-t-${i}`" v-model="f.title" type="text" maxlength="60" />
            </div>
            <div class="field">
              <label :for="`f-x-${i}`">Text</label>
              <textarea :id="`f-x-${i}`" v-model="f.text" maxlength="400"></textarea>
            </div>
            <ImageField :id="`f-i-${i}`" v-model="f.image" label="Photo" />
            <div class="row-actions">
              <button class="btn btn-ghost btn-sm" type="button" :disabled="i === 0" @click="move(i, -1)">
                Move up
              </button>
              <button
                class="btn btn-ghost btn-sm"
                type="button"
                :disabled="i === home.features.length - 1"
                @click="move(i, 1)"
              >
                Move down
              </button>
              <button class="btn btn-warn btn-sm" type="button" @click="removeFeature(i)">Remove</button>
            </div>
          </fieldset>
        </div>

        <div class="panel">
          <h2>Your story</h2>
          <div class="field">
            <label for="s-title">Title</label>
            <input id="s-title" v-model="home.story.title" type="text" maxlength="80" />
          </div>
          <div class="field">
            <label for="s-text">Text</label>
            <textarea id="s-text" v-model="home.story.text" maxlength="1200"></textarea>
          </div>
          <ImageField id="s-img" v-model="home.story.image" label="Photo" />
        </div>

        <div class="panel">
          <h2>Instagram</h2>
          <div class="field">
            <label for="ig">Handle</label>
            <input id="ig" v-model="home.instagram" type="text" maxlength="31" placeholder="yourbrand" />
          </div>
        </div>

        <button class="btn btn-gold" type="submit" :disabled="saving">
          {{ saving ? 'Saving…' : 'Save page content' }}
        </button>
      </form>
    </template>
  </section>
</template>
