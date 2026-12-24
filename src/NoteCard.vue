<script setup>
import { Archive, ArchiveRestore, Ellipsis, PenLine, Pin, PinOff, Trash2 } from '@lucide/vue'
import { computed, ref } from 'vue'

const props = defineProps({ note: Object, opened: Boolean, busy: Boolean })
const emit = defineEmits(['edit', 'menu', 'remove', 'pin', 'archive'])
const menuButton = ref()
const updated = computed(() => new Date(props.note.updated).toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric',
}))
</script>

<template>
  <article class="note" :class="{ pinned: note.pinned, opened }" :data-label="note.label"
    @keydown.esc="emit('menu', null); menuButton.focus()">
    <div class="card-head">
      <span v-if="note.label" class="tag"><i class="dot"></i>{{ note.label }}</span>
      <span v-else class="tag neutral">Unlabeled</span>
      <button v-if="note.pinned" class="icon pinned-icon" :disabled="busy" title="Unpin note"
        :aria-label="'Unpin ' + note.title" @click="emit('pin')"><Pin :size="17" fill="currentColor"/></button>
      <button ref="menuButton" class="icon more" :aria-label="'Options for ' + note.title"
        :aria-expanded="opened" @click.stop="emit('menu', opened ? null : note.id)"><Ellipsis :size="20"/></button>
      <div v-if="opened" class="popup">
        <button @click="emit('edit')"><PenLine/>Edit</button>
        <button v-if="!note.archived" :disabled="busy" @click="emit('pin')">
          <component :is="note.pinned ? PinOff : Pin"/>{{ note.pinned ? 'Unpin' : 'Pin' }}
        </button>
        <button :disabled="busy" @click="emit('archive')">
          <component :is="note.archived ? ArchiveRestore : Archive"/>{{ note.archived ? 'Restore' : 'Archive' }}
        </button>
        <button class="danger" @click="emit('remove')"><Trash2/>Delete</button>
      </div>
    </div>
    <h3><button class="open-note" @click="emit('edit')">{{ note.title }}</button></h3>
    <p class="excerpt">{{ note.content }}</p>
    <time :datetime="new Date(note.updated).toISOString()">{{ updated }}</time>
  </article>
</template>
