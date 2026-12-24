<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { Archive, ArrowDownWideNarrow, Check, ChevronDown, Files, Keyboard, LayoutGrid, List, Menu,
  Moon, NotebookPen, Pin, Plus, Search, Sun, X, CalendarDays } from '@lucide/vue'
import { api } from './api.js'
import { labels } from '../shared/notes.js'
import NoteCard from './NoteCard.vue'
import NoteDialog from './NoteDialog.vue'

const sections = [['All notes', Files], ['Pinned', Pin], ['Archive', Archive]]
const notes = ref([])
const loading = ref(true)
const busy = ref(false)
const failure = ref('')
const issue = ref('')
const section = ref('All notes')
const query = ref('')
const search = ref()
const sort = ref('Last edited')
const layout = ref(localStorage.getItem('layout') || 'grid')
const dark = ref(localStorage.getItem('theme') === 'dark')
const drawer = ref(false)
const popup = ref(null)
const dialog = ref(null)
const toast = ref('')
let timer
const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
const shortDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

watch(dark, value => {
  document.documentElement.classList.toggle('dark', value)
  localStorage.setItem('theme', value ? 'dark' : 'light')
}, { immediate: true })
watch(layout, value => localStorage.setItem('layout', value))

function belongs(note, name) {
  if (name === 'Archive') return note.archived
  return !note.archived && (name === 'All notes' || (name === 'Pinned' ? note.pinned : note.label === name))
}
const counts = computed(() => Object.fromEntries([...sections.map(([name]) => name), ...labels]
  .map(name => [name, notes.value.filter(note => belongs(note, name)).length])))
const term = computed(() => query.value.trim().toLowerCase())
const filtered = computed(() => notes.value
  .filter(note => belongs(note, section.value) && [note.title, note.content, note.label]
    .some(field => field.toLowerCase().includes(term.value)))
  .sort((a, b) => {
    if (sort.value === 'Title A–Z') return a.title.localeCompare(b.title)
    return sort.value === 'Oldest first' ? a.updated - b.updated : b.updated - a.updated
  }))
const groups = computed(() => {
  if (term.value) return [['Search results', Search, filtered.value]]
  const pinned = filtered.value.filter(note => note.pinned)
  const rest = filtered.value.filter(note => !note.pinned)
  return [['Pinned', Pin, pinned], [pinned.length ? 'Other notes' : 'Notes', Files, rest]].filter(group => group[2].length)
})
function go(name) {
  section.value = name
  document.title = 'Leafnote · ' + name
  query.value = ''
  drawer.value = false
  window.scrollTo(0, 0)
}
function show(action, note = null) {
  if (busy.value) return
  issue.value = ''
  popup.value = null
  drawer.value = false
  dialog.value = { action, note }
}
function notify(message) {
  clearTimeout(timer)
  toast.value = message
  timer = setTimeout(() => { toast.value = '' }, 2800)
}
async function load() {
  loading.value = true
  failure.value = ''
  try {
    notes.value = await api.list()
  } catch (error) {
    failure.value = error.message
  } finally {
    loading.value = false
  }
}
async function mutate(note, draft, message) {
  if (busy.value) return
  busy.value = true
  issue.value = ''
  try {
    if (draft) {
      const saved = await api.save(note, draft)
      notes.value = [saved, ...notes.value.filter(n => n.id !== saved.id)]
      if (!note) {
        go(belongs(saved, section.value) ? section.value : 'All notes')
      }
    } else {
      await api.remove(note)
      notes.value = notes.value.filter(n => n.id !== note.id)
    }
    dialog.value = null
    notify(message)
  } catch (error) {
    if (dialog.value) issue.value = error.message
    else notify(error.message)
    if ([404, 409].includes(error.status)) await load()
  } finally {
    busy.value = false
  }
}
function save(draft) {
  const note = dialog.value.note
  mutate(note, draft, note ? 'Changes saved' : 'Note created')
}
function keys(event) {
  if (dialog.value || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return
  if (event.key === 'Escape') {
    popup.value = null
    drawer.value = false
    if (event.target === search.value) query.value = ''
  }
  if (event.target.matches('input, select, textarea')) return
  if (event.key === '/') {
    event.preventDefault()
    drawer.value = false
    search.value.focus()
  }
  if (event.key.toLowerCase() === 'n' && !loading.value && !failure.value) {
    event.preventDefault()
    show('edit')
  }
}
onMounted(() => { load(); window.addEventListener('keydown', keys) })
onUnmounted(() => { window.removeEventListener('keydown', keys); clearTimeout(timer) })
</script>

<template>
  <div class="workspace" @click="popup = null">
    <div v-if="drawer" class="scrim" @click="drawer = false"></div>
    <aside :class="{ visible: drawer }">
      <div class="brand"><img src="/leaf.svg" width="36" height="36" alt="">Leafnote
        <button class="icon mobile" aria-label="Close navigation" @click="drawer = false"><X/></button>
      </div>
      <nav aria-label="Notes">
        <button v-for="[name, icon] in sections" :key="name" :aria-current="section === name ? 'page' : null" @click="go(name)">
          <component :is="icon"/>{{ name }}<span>{{ counts[name] }}</span>
        </button>
        <h2>Labels</h2>
        <button v-for="name in labels" :key="name" :data-label="name" :aria-current="section === name ? 'page' : null" @click="go(name)">
          <i class="dot"></i>{{ name }}<span>{{ counts[name] }}</span>
        </button>
      </nav>
      <div class="utilities">
        <button @click="show('help')"><Keyboard/>Keyboard shortcuts</button>
        <button @click="dark = !dark"><component :is="dark ? Sun : Moon"/>{{ dark ? 'Light mode' : 'Dark mode' }}</button>
      </div>
    </aside>
    <main :inert="drawer">
      <div class="top">
        <button class="icon mobile" aria-label="Open navigation" @click="drawer = true"><Menu/></button>
        <div class="search">
          <Search :size="20"/><input ref="search" v-model="query" aria-label="Search notes" placeholder="Search notes…" />
          <button v-if="query" class="icon" aria-label="Clear search" @click="query = ''"><X :size="17"/></button>
          <kbd v-else>/</kbd>
        </div>
        <button class="primary create" :disabled="loading || !!failure" @click="show('edit')"><Plus :size="21"/>New note</button>
      </div>

      <header class="banner">
        <h1>{{ section }}</h1>
        <p><CalendarDays :size="16"/><span>{{ today }}</span><span class="short-date">{{ shortDate }}</span></p>
      </header>

      <div v-if="loading || failure || !filtered.length" class="empty" role="status">
        <NotebookPen :size="35"/>
        <h2>{{ loading ? 'Loading notes…' : failure ? 'Unable to load notes' : term ? 'No matching notes' : section === 'Pinned' ? 'No pinned notes' : section === 'Archive' ? 'Archive is empty' : 'No notes yet' }}</h2>
        <p v-if="failure">{{ failure }}</p>
        <button v-if="failure" class="secondary" @click="load">Try again</button>
        <button v-else-if="term" class="secondary" @click="query = ''">Clear search</button>
        <p v-else-if="!loading && section === 'Pinned'">Choose Pin from a note’s menu to keep it here.</p>
        <p v-else-if="!loading && section === 'Archive'">Notes you archive will appear here.</p>
        <button v-else-if="!loading" class="secondary" @click="show('edit')">Create a note</button>
      </div>
      <section v-for="([name, icon, rows], index) in groups" v-else :key="name">
        <div class="toolbar">
          <h2><component :is="icon" :size="19"/>{{ name }}</h2>
          <div v-if="index === 0" class="controls">
            <div class="select sort"><ArrowDownWideNarrow/>
              <select v-model="sort" aria-label="Sort notes">
                <option>Last edited</option><option>Oldest first</option><option>Title A–Z</option>
              </select><ChevronDown/>
            </div>
            <div class="switch">
              <button class="icon" aria-label="Grid view" :aria-pressed="layout === 'grid'" @click="layout = 'grid'"><LayoutGrid/></button>
              <button class="icon" aria-label="List view" :aria-pressed="layout === 'list'" @click="layout = 'list'"><List/></button>
            </div>
          </div>
        </div>
        <div :class="layout">
          <NoteCard v-for="note in rows" :key="note.id" :note="note" :busy="busy" :opened="popup === note.id"
            @edit="show('edit', note)" @menu="popup = $event" @remove="show('delete', note)"
            @pin="mutate(note, { ...note, pinned: !note.pinned }, note.pinned ? 'Note unpinned' : 'Note pinned')"
            @archive="mutate(note, { ...note, archived: !note.archived, pinned: false }, note.archived ? 'Note restored' : 'Note archived')"/>
        </div>
      </section>
    </main>
    <NoteDialog v-if="dialog" v-bind="dialog" :error="issue" :busy="busy" :label="labels.includes(section) ? section : ''"
      @close="dialog = null" @save="save" @delete="mutate(dialog.note, null, 'Note deleted')"/>
    <Transition><div v-if="toast" class="toast" role="status"><Check v-if="!toast.includes('.')" :size="17"/>{{ toast }}</div></Transition>
  </div>
</template>
