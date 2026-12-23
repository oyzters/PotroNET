/** Minúsculas y sin acentos, para comparar lo que se escribe con lo que hay. */
export const fold = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
