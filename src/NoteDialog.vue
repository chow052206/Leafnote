<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { Pin, Trash2, X, ChevronDown, Check } from '@lucide/vue'
import { labels, textLimit, titleLimit, toDraft, blank, validate } from '../shared/notes.js'

const props = defineProps({ note: Object, action: String, label: String, busy: Boolean, error: String })
const emit = defineEmits(['close', 'save', 'delete'])
const dialog = ref()
const mode = ref(props.action)
const initial = props.note ? toDraft(props.note) : { ...blank(), label: props.label }
const draft = reactive({ ...initial })
const dirty = computed(() => Object.keys(initial).some(key => draft[key] !== initial[key]))
const validation = ref('')
const title = computed(() => {
  if (mode.value === 'delete') return 'Delete note?'
  if (mode.value === 'discard') return 'Discard changes?'
  if (mode.value === 'help') return 'Keyboard shortcuts'
  return props.note ? 'Edit note' : 'New note'
})

onMounted(() => dialog.value.showModal())
function close() {
  if (props.busy) return
  if (mode.value !== props.action) {
    mode.value = props.action
  } else if (mode.value === 'edit' && dirty.value) {
    mode.value = 'discard'
  } else {
    dialog.value.close()
    emit('close')
  }
  nextTick(() => dialog.value?.querySelector('[autofocus]')?.focus())
}
function submit() {
  if (props.busy || mode.value !== 'edit') return
  validation.value = validate(draft)
  if (!validation.value) emit('save', draft)
}
function guardExit(event) {
  if (dirty.value) event.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', guardExit))
onUnmounted(() => window.removeEventListener('beforeunload', guardExit))
</script>

<template>
  <dialog ref="dialog" aria-labelledby="modal-title" :class="{ compact: mode !== 'edit' }"
    @cancel.prevent="close" @keydown.ctrl.enter.prevent="submit" @keydown.meta.enter.prevent="submit">
    <header>
      <h2 id="modal-title">{{ title }}</h2>
      <button class="icon" aria-label="Close" :disabled="busy" @click="close"><X/></button>
    </header>
    <form v-if="mode === 'edit'" @submit.prevent="submit" @input="validation = ''">
      <label>Title<input autofocus v-model="draft.title" :maxlength="titleLimit" placeholder="Give your note a title" /></label>
      <label>Content<textarea v-model="draft.content" :maxlength="textLimit" placeholder="Start writing…"></textarea></label>
      <div class="editor-options">
        <div class="select" :data-label="draft.label"><i v-if="draft.label" class="dot"></i>
          <select v-model="draft.label" aria-label="Label">
            <option value="">No label</option><option v-for="item in labels" :key="item">{{ item }}</option>
          </select><ChevronDown/>
        </div>
        <button v-if="!draft.archived" class="pin-toggle" type="button" :aria-pressed="draft.pinned" @click="draft.pinned = !draft.pinned">
          <Pin :size="16" :fill="draft.pinned ? 'currentColor' : 'none'"/>{{ draft.pinned ? 'Pinned' : 'Pin' }}
        </button>
        <small>{{ draft.content.length.toLocaleString('en-US') }} / 20,000</small>
      </div>
      <p v-if="validation || error" role="alert" class="danger">{{ validation || error }}</p>
      <footer>
        <button v-if="note" class="icon danger" type="button" aria-label="Delete note" :disabled="busy" @click="mode = 'delete'"><Trash2/></button>
        <button type="button" class="secondary" :disabled="busy" @click="close">Cancel</button>
        <button type="submit" class="primary" :disabled="busy"><Check :size="18"/>{{ busy ? 'Saving…' : note ? 'Save changes' : 'Create note' }}</button>
      </footer>
    </form>
    <div v-else-if="mode === 'help'" class="shortcuts">
      <p v-for="[name, key] in [['New note', 'N'], ['Search', '/'], ['Save note', 'Ctrl / ⌘ + Enter'], ['Close dialog', 'Esc']]" :key="name">{{ name }}<kbd>{{ key }}</kbd></p>
    </div>
    <div v-else>
      <p v-if="mode === 'delete'" class="message">“{{ note.title }}” will be permanently deleted. This can’t be undone.</p>
      <p v-else class="message">Your unsaved edits will be lost.</p>
      <p v-if="error" class="danger" role="alert">{{ error }}</p>
      <footer>
        <button autofocus class="secondary" :disabled="busy" @click="close">{{ mode === 'discard' ? 'Keep editing' : 'Cancel' }}</button>
        <button v-if="mode === 'delete'" class="primary red" :disabled="busy" @click="emit('delete')">Delete</button>
        <button v-else class="primary red" @click="emit('close')">Discard</button>
      </footer>
    </div>
  </dialog>
</template>
