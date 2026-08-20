export type Message = { id: number; role: 'user' | 'assistant'; text: string; time: string }
export type Conversation = { id: number; title: string; messages: Message[] }
export type UiState = 'ready' | 'loading' | 'offline' | 'error'
export type FileStatus = 'Listo' | 'Analizando' | 'Error'
