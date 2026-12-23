export const MODERATION_CATEGORIES = [
    { value: 'spam', label: 'Spam', description: 'Contenido repetitivo o publicitario' },
    { value: 'acoso', label: 'Acoso', description: 'Burlas o acoso hacia alguien' },
    { value: 'contenido_sexual', label: 'Contenido sexual', description: 'Material inapropiado o explícito' },
    { value: 'violencia', label: 'Violencia', description: 'Amenazas o contenido violento' },
    { value: 'informacion_falsa', label: 'Información falsa', description: 'Desinformación o noticias falsas' },
    { value: 'odio', label: 'Discurso de odio', description: 'Discriminación o lenguaje de odio' },
    { value: 'otro', label: 'Otro', description: 'Otra falta a las normas' },
] as const;

export type ModerationCategory = typeof MODERATION_CATEGORIES[number]['value'];
