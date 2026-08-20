<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

type Message = { id: number; role: 'user' | 'assistant'; text: string; time: string }
type Conversation = { id: number; title: string; messages: Message[] }
type UiState = 'ready' | 'loading' | 'offline' | 'error'
type FileStatus = 'Listo' | 'Analizando' | 'Error'

const conversations = ref<Conversation[]>([
  {
    id: 0,
    title: 'Nuevo chat',
    messages: [],
  },
  {
    id: 1,
    title: 'Plan de lanzamiento',
    messages: [
      {
        id: 1,
        role: 'user',
        text: 'Ayúdame a estructurar el plan de lanzamiento del nuevo producto.',
        time: '09:41',
      },
      {
        id: 2,
        role: 'assistant',
        text: 'Claro. Para empezar, dividiría el lanzamiento en cuatro frentes: preparación del producto, posicionamiento, campaña de comunicación y seguimiento de resultados. ¿Quieres que desarrollemos alguno en particular?',
        time: '09:42',
      },
      { id: 3, role: 'user', text: 'Enfoquémonos en la campaña de comunicación.', time: '09:44' },
      {
        id: 4,
        role: 'assistant',
        text: 'Perfecto. La campaña puede organizarse en tres momentos: expectativa, lanzamiento y continuidad. Así construimos interés antes de la fecha, concentramos la atención durante el anuncio y mantenemos la conversación después.',
        time: '09:45',
      },
    ],
  },
  {
    id: 2,
    title: 'Ideas para contenido',
    messages: [
      {
        id: 5,
        role: 'user',
        text: 'Dame ideas para una serie de contenido educativo.',
        time: 'Ayer',
      },
      {
        id: 6,
        role: 'assistant',
        text: 'Podemos crear una serie de conceptos esenciales, casos reales, preguntas frecuentes y pequeños retos semanales. Cada formato puede cerrar con una pregunta para invitar a la conversación.',
        time: 'Ayer',
      },
    ],
  },
  {
    id: 3,
    title: 'Resumen de investigación',
    messages: [
      { id: 7, role: 'user', text: '¿Cómo resumo los hallazgos principales?', time: 'Lun' },
      {
        id: 8,
        role: 'assistant',
        text: 'Empieza por una frase con el hallazgo central, continúa con dos o tres evidencias y termina explicando por qué importa. Mantén cada punto concreto y fácil de escanear.',
        time: 'Lun',
      },
    ],
  },
])

const activeId = ref(0)
const sidebarCollapsed = ref(true)
const darkMode = ref(false)
const prompt = ref('')
const isThinking = ref(false)
const isRecording = ref(false)
const showScrollButton = ref(false)
const actionFeedback = ref('')
const searchQuery = ref('')
const conversationMenuId = ref<number | null>(null)
const favoriteIds = ref<number[]>([1])
const contextOpen = ref(false)
const profileOpen = ref(false)
const profileEditing = ref(false)
const profileName = ref('Juan Pérez')
const profileEmail = ref('juan.perez@unibague.edu.co')
const uiState = ref<UiState>('ready')
const attachedFiles = ref<{ id: number; name: string; size: string; type: string; status: FileStatus; progress: number }[]>([])
const chatScroll = ref<HTMLElement | null>(null)
let nextMessageId = 20

const activeConversation = computed(() =>
  conversations.value.find((item) => item.id === activeId.value),
)
const messages = computed(() => activeConversation.value?.messages ?? [])
const filteredConversations = computed(() =>
  conversations.value.filter((item) =>
    item.title.toLowerCase().includes(searchQuery.value.toLowerCase()),
  ),
)
const groupedConversations = computed(() =>
  [
    { label: 'Recientes', items: filteredConversations.value.slice(0, 2) },
    { label: 'Anteriores', items: filteredConversations.value.slice(2) },
  ].filter((group) => group.items.length),
)
const favoriteConversations = computed(() => conversations.value.filter((item) => favoriteIds.value.includes(item.id)))

function selectConversation(id: number) {
  activeId.value = id
  conversationMenuId.value = null
}
function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value
}
function toggleContext() {
  contextOpen.value = !contextOpen.value
}
function closeModals() {
  profileOpen.value = false
  profileEditing.value = false
}
function removeFile(id: number) {
  attachedFiles.value = attachedFiles.value.filter((file) => file.id !== id)
}
function toggleFavorite(id: number) {
  favoriteIds.value = favoriteIds.value.includes(id)
    ? favoriteIds.value.filter((item) => item !== id)
    : [...favoriteIds.value, id]
  conversationMenuId.value = null
}
function renameConversation(id: number) {
  const conversation = conversations.value.find((item) => item.id === id)
  if (conversation) conversation.title = `${conversation.title} · editado`
  conversationMenuId.value = null
  showFeedback('Conversación renombrada')
}
function archiveConversation(id: number) {
  conversations.value = conversations.value.filter((item) => item.id !== id)
  if (activeId.value === id) activeId.value = conversations.value[0]?.id ?? 0
  conversationMenuId.value = null
  showFeedback('Conversación archivada')
}
function handleChatScroll() {
  if (!chatScroll.value) return
  showScrollButton.value = chatScroll.value.scrollHeight - chatScroll.value.scrollTop - chatScroll.value.clientHeight > 180
}
function scrollToLatest() {
  scrollToBottom()
  showScrollButton.value = false
}
function toggleRecording() {
  isRecording.value = !isRecording.value
  showFeedback(isRecording.value ? 'Micrófono activo en modo demo' : 'Grabación detenida')
}
function addMockFile() {
  if (attachedFiles.value.some((file) => file.name === 'nuevo-documento.docx')) return showFeedback('El archivo ya está adjunto')
  attachedFiles.value.push({ id: Date.now(), name: 'nuevo-documento.docx', size: '1.1 MB', type: 'DOCX', status: 'Analizando', progress: 34 })
  showFeedback('Archivo añadido en modo demo')
}
function clearContext() {
  attachedFiles.value = []
  showFeedback('Contexto limpiado')
}
function setUiState(state: UiState) {
  uiState.value = state
  if (state !== 'ready')
    showFeedback(
      state === 'offline'
        ? 'Modo sin conexión simulado'
        : state === 'error'
          ? 'Error visual simulado'
          : 'Cargando conversación...',
    )
}
function cycleUiState() {
  const states: UiState[] = ['ready', 'loading', 'offline', 'error']
  const nextState = states[(states.indexOf(uiState.value) + 1) % states.length] ?? 'ready'
  setUiState(nextState)
}
function showFeedback(message: string) {
  actionFeedback.value = message
  window.setTimeout(() => {
    actionFeedback.value = ''
  }, 1800)
}
function handleEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (profileOpen.value) {
    profileOpen.value = false
    profileEditing.value = false
    return
  }
  if (!sidebarCollapsed.value) sidebarCollapsed.value = true
}
function newChat() {
  const id = Date.now()
  conversations.value.unshift({ id, title: 'Nueva conversación', messages: [] })
  activeId.value = id
}
function submitPrompt() {
  const text = prompt.value.trim()
  if (!text || isThinking.value || !activeConversation.value) return
  activeConversation.value.messages.push({ id: nextMessageId++, role: 'user', text, time: 'Ahora' })
  if (activeConversation.value.title === 'Nueva conversación')
    activeConversation.value.title = text.slice(0, 27)
  prompt.value = ''
  isThinking.value = true
  window.setTimeout(() => {
    activeConversation.value?.messages.push({
      id: nextMessageId++,
      role: 'assistant',
      text: 'He tomado nota. Esta respuesta es una simulación del prototipo para explorar el flujo de conversación.',
      time: 'Ahora',
    })
    isThinking.value = false
  }, 1100)
}
function resizeTextarea(event: Event) {
  const target = event.target as HTMLTextAreaElement
  target.style.height = 'auto'
  target.style.height = `${Math.min(target.scrollHeight, 130)}px`
}
function scrollToBottom() {
  nextTick(() =>
    chatScroll.value?.scrollTo({ top: chatScroll.value.scrollHeight, behavior: 'smooth' }),
  )
}
watch([messages, isThinking], scrollToBottom, { deep: true })
onMounted(() => window.addEventListener('keydown', handleEscape))
onBeforeUnmount(() => window.removeEventListener('keydown', handleEscape))
</script>

<template>
  <div class="app-shell" :class="{ dark: darkMode }">
    <aside
      id="main-sidebar"
      class="sidebar"
      :class="{ collapsed: sidebarCollapsed }"
      :aria-hidden="sidebarCollapsed ? 'true' : 'false'"
    >
      <div class="sidebar-head">
        <div class="brand">
          <img class="brand-logo" src="/unibagueia-mark.svg" alt="Logo UNIBAGUEIA" />
        </div>
        <button class="new-chat" type="button" aria-label="Nuevo chat" @click="newChat">
          <span>＋</span><span>Nuevo chat</span>
        </button>
      </div>
      <div class="sidebar-body">
        <label class="conversation-search"
          ><svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" /></svg
          ><input
            v-model="searchQuery"
            type="search"
            placeholder="Buscar chats"
            aria-label="Buscar conversaciones" /></label
        ><template v-if="favoriteConversations.length"><div class="section-label">Favoritos</div><button v-for="conversation in favoriteConversations" :key="`favorite-${conversation.id}`" class="conversation favorite-conversation" :class="{ active: activeId === conversation.id }" type="button" @click="selectConversation(conversation.id)"><svg class="conversation-icon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z"/></svg><span class="conversation-copy">{{ conversation.title }}</span></button></template><template v-for="group in groupedConversations" :key="group.label"
          ><div class="section-label">{{ group.label }}</div>
          <div
            v-for="conversation in group.items"
            :key="conversation.id"
            class="conversation"
            :class="{ active: activeId === conversation.id }"
            role="button"
            tabindex="0"
            :aria-current="activeId === conversation.id ? 'page' : undefined"
            @click="selectConversation(conversation.id)"
            @keydown.enter="selectConversation(conversation.id)"
          >
            <svg
              class="conversation-icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              aria-hidden="true"
            >
              <path
                d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.8 8.8 0 0 1-3.6-.8L4 20l1.8-3.6A7.4 7.4 0 0 1 4.5 12 7.5 7.5 0 0 1 12 4.5a7.5 7.5 0 0 1 8 7Z"
              /></svg
            ><span class="conversation-copy">{{ conversation.title }}</span
            ><span
              v-if="activeId === conversation.id"
              class="conversation-status"
              aria-label="Conversación activa"
            ></span><button class="conversation-more" type="button" aria-label="Opciones de conversación" @click.stop="conversationMenuId = conversationMenuId === conversation.id ? null : conversation.id">•••</button><div v-if="conversationMenuId === conversation.id" class="conversation-menu"><button type="button" @click.stop="toggleFavorite(conversation.id)">{{ favoriteIds.includes(conversation.id) ? 'Quitar favorito' : 'Añadir a favoritos' }}</button><button type="button" @click.stop="renameConversation(conversation.id)">Renombrar</button><button type="button" @click.stop="archiveConversation(conversation.id)">Archivar</button></div></div
        ></template>
        <div v-if="!groupedConversations.length" class="empty-sidebar">
          <span class="empty-sidebar-icon" aria-hidden="true">⌕</span>
          <strong>No hay chats que coincidan</strong>
          <small>Prueba con otro término de búsqueda.</small>
        </div>
      </div>
      <div class="sidebar-foot">
        <button
          class="profile profile-trigger"
          type="button"
          aria-haspopup="dialog"
          :aria-expanded="profileOpen"
          @click="profileOpen = true"
        >
          <span class="avatar">JP</span
          ><span class="profile-copy"
            ><span class="profile-name">Juan Pérez</span
            ><span class="profile-plan">Plan personal</span></span
          ><span class="icon-btn" aria-hidden="true">•••</span>
        </button>
      </div>
    </aside>
    <button
      class="icon-btn sidebar-toggle"
      :aria-label="sidebarCollapsed ? 'Expandir sidebar' : 'Colapsar sidebar'"
      :aria-expanded="!sidebarCollapsed"
      aria-controls="main-sidebar"
      @click="toggleSidebar"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        aria-hidden="true"
      >
        <path :d="sidebarCollapsed ? 'm9 18 6-6-6-6' : 'm15 18-6-6 6-6'" />
      </svg>
    </button>
    <div v-if="!sidebarCollapsed" class="backdrop" @click="sidebarCollapsed = true"></div>
    <section class="workspace">
      <header class="topbar">
        <button
          class="icon-btn mobile-menu"
          aria-label="Abrir sidebar"
          :aria-expanded="!sidebarCollapsed"
          aria-controls="main-sidebar"
          @click="sidebarCollapsed = false"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div>
          <div class="topbar-title">UNIBAGUEIA</div>
          <button class="model-status status-toggle" type="button" title="Cambiar estado visual demo" @click="cycleUiState">
            <i class="status-dot" :class="{ 'status-dot--offline': uiState !== 'ready' }"></i>
            {{ uiState === 'ready' ? 'Asistente institucional · En línea' : uiState === 'loading' ? 'Cargando conversación...' : uiState === 'offline' ? 'Modo sin conexión' : 'Error visual simulado' }}
          </button>
        </div>
        <div class="topbar-actions">
          <button
            class="context-toggle"
            type="button"
            :aria-pressed="contextOpen"
            @click="toggleContext"
          >
            Contexto</button
          ><button
            class="theme-switch"
            type="button"
            :aria-pressed="darkMode"
            @click="darkMode = !darkMode"
          >
            <span aria-hidden="true">{{ darkMode ? '☼' : '☾' }}</span
            ><span>{{ darkMode ? 'Claro' : 'Oscuro' }}</span></button
          ><button class="icon-btn" aria-label="Más opciones" @click="showFeedback('Más opciones disponibles próximamente')">
            •••
          </button>
        </div>
      </header>
      <main ref="chatScroll" class="chat-area" aria-live="polite" @scroll="handleChatScroll">
        <div v-if="uiState !== 'ready'" class="state-banner" :class="`state-banner--${uiState}`" role="status"><span class="state-icon">{{ uiState === 'loading' ? '…' : uiState === 'offline' ? '◌' : '!' }}</span><span>{{ uiState === 'loading' ? 'Cargando conversación...' : uiState === 'offline' ? 'Sesión local sin conexión.' : 'No se pudo completar esta vista.' }}</span><button class="icon-btn" type="button" aria-label="Cerrar estado" @click="uiState = 'ready'">×</button></div>
        <div v-if="messages.length === 0" class="welcome">
          <div class="welcome-orbit"><img src="/unibagueia-mark.svg" alt="" /><span>UNIBAGUEIA</span></div><div class="eyebrow">Tu espacio creativo</div>
          <h1>¿Por dónde deberíamos empezar?</h1>
          <p>
            Conversa con UNIBAGUEIA, explora ideas y convierte tus preguntas en próximos pasos
            claros.
          </p>
        </div>
        <article
          v-for="message in messages"
          :key="message.id"
          class="message"
          :class="message.role"
        >
          <div class="message-avatar" :class="{ 'assistant-avatar': message.role === 'assistant' }" aria-hidden="true"> <img v-if="message.role === 'assistant'" src="/unibagueia-mark.svg" alt="" /><span v-else>JP</span></div>
          <div class="message-body">
            <div class="message-meta">
              <span class="message-author">{{ message.role === 'user' ? 'Tú' : 'UNIBAGUEIA' }}</span
              ><span>{{ message.time }}</span>
            </div>
            <div class="bubble"><template v-for="(line, index) in message.text.split('\n')" :key="`${message.id}-${index}`"><span v-if="line.startsWith('```')" class="code-line">{{ line.replaceAll('```', '') }}</span><span v-else>{{ line }}</span><br v-if="index < message.text.split('\n').length - 1" /></template></div>
            <div v-if="message.role === 'assistant'" class="message-actions">
              <button
                class="icon-btn"
                aria-label="Copiar respuesta"
                title="Copiar respuesta"
                @click="showFeedback('Respuesta copiada')"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  aria-hidden="true"
                >
                  <rect x="8" y="8" width="11" height="11" rx="2" />
                  <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
                </svg></button
              ><button
                class="icon-btn"
                aria-label="Regenerar respuesta"
                title="Regenerar respuesta"
                @click="showFeedback('Respuesta regenerada')"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  aria-hidden="true"
                >
                  <path d="M20 11a8 8 0 0 0-14.9-3.9L4 9" />
                  <path d="M4 4v5h5" />
                  <path d="M4 13a8 8 0 0 0 14.9 3.9L20 15" />
                  <path d="M20 20v-5h-5" />
                </svg></button
              ><button
                class="icon-btn"
                aria-label="Me gusta"
                title="Me gusta"
                @click="showFeedback('Gracias por tu valoración')"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  aria-hidden="true"
                >
                  <path
                    d="M7 10v10H4V10h3Zm0 10h9.2a2 2 0 0 0 1.9-1.4l1.4-4.7A2 2 0 0 0 17.6 11H14l.6-3.5A2.1 2.1 0 0 0 12.5 5L7 10v10Z"
                  />
                </svg></button
              ><button
                class="icon-btn"
                aria-label="No me gusta"
                title="No me gusta"
                @click="showFeedback('Valoración registrada')"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  aria-hidden="true"
                >
                  <path
                    d="M7 14V4H4v10h3Zm0-10h9.2a2 2 0 0 1 1.9 1.4l1.4 4.7A2 2 0 0 1 17.6 13H14l.6 3.5a2.1 2.1 0 0 1-2.1 2.5L7 14V4Z"
                  />
                </svg>
              </button>
            </div>
          </div>
        </article>
        <article v-if="isThinking" class="message assistant">
          <div class="message-avatar assistant-avatar" aria-hidden="true"><img src="/unibagueia-mark.svg" alt="" /></div>
          <div class="message-body">
            <div class="message-meta">
              <span class="message-author">UNIBAGUEIA</span><span>escribiendo</span>
            </div>
            <div class="thinking" role="status" aria-label="UNIBAGUEIA está escribiendo">
              <i></i><i></i><i></i>
            </div>
          </div>
        </article>
      </main>
      <button v-if="showScrollButton" class="latest-button" type="button" @click="scrollToLatest">↓ Último mensaje</button>
      <footer class="composer-wrap">
        <div v-if="attachedFiles.length" class="dropzone-hint" @click="addMockFile"><span>＋</span><strong>Arrastra archivos aquí</strong><small>o haz clic para añadir un documento de prueba</small></div><div class="file-strip" aria-label="Archivos adjuntos simulados">
          <div v-for="file in attachedFiles" :key="file.id" class="file-chip">
            <span class="file-type">{{ file.type }}</span
            ><span class="file-chip-copy"
              ><strong>{{ file.name }}</strong
              ><small>{{ file.size }} · {{ file.status }}</small><span v-if="file.status === 'Analizando'" class="file-progress"><i :style="{ width: `${file.progress}%` }"></i></span></span
            ><button
              class="file-remove"
              type="button"
              :aria-label="`Quitar ${file.name}`"
              @click="removeFile(file.id)"
            >
              ×
            </button>
          </div>
        </div>
        <form class="composer" @submit.prevent="submitPrompt">
          <textarea
            v-model="prompt"
            rows="1"
            maxlength="500"
            placeholder="Escribe un mensaje a UNIBAGUEIA..."
            aria-label="Escribe un mensaje"
            @input="resizeTextarea"
            @keydown.enter.exact.prevent="submitPrompt"
          ></textarea>
          <div class="composer-tools">
            <div class="tool-group">
              <button
                class="icon-btn"
                type="button"
                aria-label="Adjuntar archivo"
                title="Adjuntar archivo"
                @click="addMockFile"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  aria-hidden="true"
                >
                  <path
                    d="m20.5 11.5-8.8 8.8a5 5 0 0 1-7.1-7.1l9.2-9.2a3.5 3.5 0 0 1 5 5L9.5 18.3a2 2 0 0 1-2.8-2.8l8.5-8.5"
                  />
                </svg></button
              ><button
                class="icon-btn"
                type="button"
                aria-label="Usar micrófono"
                title="Usar micrófono"
                @click="toggleRecording"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  aria-hidden="true"
                >
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" />
                </svg></button
              ><span class="char-count">{{ isRecording ? 'Escuchando...' : `${prompt.length}/500` }}</span>
            </div>
            <button v-if="isThinking" class="cancel-btn" type="button" aria-label="Cancelar respuesta" @click="isThinking = false; showFeedback('Respuesta cancelada')">Detener</button><button
              class="send-btn"
              type="submit"
              aria-label="Enviar mensaje"
              :disabled="!prompt.trim() || isThinking"
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                aria-hidden="true"
              >
                <path d="m5 12 14-7-3 14-4-6-7-1Z" />
                <path d="m12 13 4-8" />
              </svg>
            </button>
          </div>
        </form>
        <div v-if="messages.length === 0" class="quick-actions" aria-label="Acciones rápidas"><button type="button" @click="prompt = 'Ayúdame con mi investigación'" ><span>⌁</span><strong>Investigación</strong><small>Organiza tus hallazgos</small></button><button type="button" @click="prompt = 'Resume este contenido'" ><span>≡</span><strong>Resumir</strong><small>Ve directo a lo esencial</small></button><button type="button" @click="prompt = 'Ayúdame a redactar un texto'" ><span>✎</span><strong>Redactar</strong><small>Convierte ideas en texto</small></button><button type="button" @click="prompt = 'Dame ideas para mi proyecto'" ><span>✦</span><strong>Generar ideas</strong><small>Explora nuevos caminos</small></button></div>
        <p class="disclaimer">
          UNIBAGUEIA puede cometer errores. Verifica la información importante.
        </p>
      </footer>
      <aside v-if="contextOpen" class="context-panel" aria-label="Panel de contexto">
        <div class="context-heading">
          <div>
            <span class="context-kicker">Espacio de trabajo</span>
            <h2>Contexto</h2>
          </div>
          <button
            class="icon-btn"
            type="button"
            aria-label="Cerrar contexto"
            @click="toggleContext"
          >
            ×
          </button>
        </div>
        <section class="context-section">
          <div class="context-section-title">
            Modelo activo <span class="context-badge">Demo</span>
          </div>
          <strong>UNIBAGUEIA institucional</strong><small>Capacidad visual simulada</small>
        </section>
        <section class="context-section">
          <div class="context-section-title">
            Archivos <span>{{ attachedFiles.length }}</span>
          </div>
          <div v-for="file in attachedFiles" :key="`context-${file.id}`" class="context-file">
            <span class="file-type">{{ file.type }}</span
            ><span
              ><strong>{{ file.name }}</strong
              ><small>{{ file.size }} · {{ file.status }}</small></span
            >
          </div>
          <button v-if="attachedFiles.length" class="context-clear" type="button" @click="clearContext">Limpiar contexto</button>
        </section>
        <section class="context-section">
          <div class="context-section-title">Resumen de conversación</div>
          <p>{{ messages.length }} mensajes · {{ activeConversation?.title }}</p>
          <div class="topic-tags">
            <span>Planificación</span><span>Comunicación</span><span>Ideas</span>
          </div>
        </section>
        <section class="context-section"><div class="context-section-title">Fuentes simuladas</div><div class="source-item"><span>01</span><div><strong>Biblioteca institucional</strong><small>Referencia académica</small></div></div><div class="source-item"><span>02</span><div><strong>Notas del proyecto</strong><small>Documento adjunto</small></div></div></section>
      </aside>
      <div
        v-if="profileOpen"
        class="modal-backdrop"
        @click="closeModals"
      ></div>
      <section
        v-if="profileOpen"
        class="profile-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-title"
      >
        <div class="modal-top profile-modal-top">
          <div class="avatar avatar-large">JP</div>
          <div class="profile-summary">
            <template v-if="!profileEditing"><h2 id="profile-title">{{ profileName }}</h2><p>Estudiante · Universidad de Ibagué</p></template>
            <template v-else><label class="profile-edit-label">Nombre completo<input v-model="profileName" aria-label="Nombre completo"></label><label class="profile-edit-label">Correo institucional<input v-model="profileEmail" type="email" aria-label="Correo institucional"></label></template>
          </div>
          <button class="icon-btn" aria-label="Cerrar perfil" @click="profileOpen = false">
            ×
          </button>
        </div>
        <div class="profile-identity">
          <span class="profile-status-dot"></span>
          <span>{{ profileEmail }}</span>
          <span class="profile-verified">Verificado</span>
        </div>
        <div class="profile-details">
          <div><span>Institución</span><strong>Universidad de Ibagué</strong></div>
          <div><span>Perfil</span><strong>Cuenta personal</strong></div>
          <div><span>Conversaciones</span><strong>{{ conversations.length }}</strong></div>
          <div><span>Actividad reciente</span><strong>Hoy, 09:45</strong></div>
        </div>
        <div class="profile-plan-card"><span class="profile-plan-icon">✦</span><div><strong>Plan personal</strong><small>Espacio de trabajo activo</small></div><span class="profile-plan-state">Activo</span></div>
        <div class="profile-actions"><template v-if="profileEditing"><button class="profile-secondary" type="button" @click="profileEditing = false">Cancelar</button><button class="profile-primary" type="button" @click="profileEditing = false; showFeedback('Perfil actualizado')">Guardar cambios</button></template><button v-else class="profile-primary profile-edit-button" type="button" @click="profileEditing = true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>Editar perfil</button></div>
      </section>
      <div v-if="actionFeedback" class="toast" role="status">{{ actionFeedback }}</div>
    </section>
  </div>
</template>
