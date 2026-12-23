/** Un horario semanal: qué días (0 = domingo) y entre qué horas. */
export interface Slot { days: number[]; start: string; end: string }

export const WEEK = [
    { day: 1, short: 'Lun', name: 'lunes' }, { day: 2, short: 'Mar', name: 'martes' }, { day: 3, short: 'Mié', name: 'miércoles' },
    { day: 4, short: 'Jue', name: 'jueves' }, { day: 5, short: 'Vie', name: 'viernes' }, { day: 6, short: 'Sáb', name: 'sábado' },
];
const NAMES = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

const joinDays = (days: number[]) => new Intl.ListFormat('es-MX').format([...days].sort((a, b) => a - b).map(d => NAMES[d]));

/** «Lun, mié y vie de 16:00 a 18:00; sáb de 10:00 a 12:00» */
export function formatSlots(slots: Slot[]): string {
    const text = slots.map(s => `${joinDays(s.days)} de ${s.start} a ${s.end}`).join('; ');
    return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Las ofertas viejas guardaron una lista de fechas; se resumen por día de la semana. */
export function describeSchedule(schedule: string | null): string {
    if (!schedule?.startsWith('[')) return schedule ?? '';
    try {
        const byTime = new Map<string, Set<number>>();
        for (const block of JSON.parse(schedule) as { date?: string; start?: string; end?: string }[]) {
            if (!block?.date || !block.start || !block.end) continue;
            const time = `${block.start}|${block.end}`;
            byTime.set(time, (byTime.get(time) ?? new Set()).add(new Date(`${block.date}T12:00:00`).getDay()));
        }
        return formatSlots([...byTime].map(([time, days]) => ({ days: [...days], start: time.split('|')[0], end: time.split('|')[1] })));
    } catch { return ''; }
}

/** La hora que sigue, para proponer la de fin. */
export function plusHour(time: string): string {
    const [h, m] = time.split(':').map(Number);
    return h >= 23 ? '23:59' : `${String(h + 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Hoy en hora local, como lo pide un campo de fecha. */
export function localToday(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
