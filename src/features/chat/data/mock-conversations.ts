import type { Conversation } from '@/features/chat/types/chat.types'

export function createMockConversations(): Conversation[] {
  return [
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
  ]
}
