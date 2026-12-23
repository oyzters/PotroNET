export type ScheduleColor = 'blue' | 'emerald' | 'amber' | 'red' | 'violet' | 'pink' | 'cyan' | 'orange';

export interface ScheduleBlock {
    id: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
    subject_name: string;
    classroom: string | null;
    professor: string | null;
    color: ScheduleColor;
    notes: string | null;
}

export type ScheduleDraft = Omit<ScheduleBlock, 'id'>;

/* Colores que elige cada persona para distinguir sus materias; no son estados. Todos llevan texto blanco legible. */
export const COLORS: Record<ScheduleColor, { name: string; className: string }> = {
    blue: { name: 'Azul', className: 'bg-blue-700' },
    cyan: { name: 'Turquesa', className: 'bg-cyan-700' },
    emerald: { name: 'Verde', className: 'bg-emerald-700' },
    amber: { name: 'Ocre', className: 'bg-amber-700' },
    orange: { name: 'Naranja', className: 'bg-orange-700' },
    red: { name: 'Rojo', className: 'bg-red-700' },
    pink: { name: 'Rosa', className: 'bg-pink-700' },
    violet: { name: 'Violeta', className: 'bg-violet-700' },
};

export const DAYS = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
export const WEEKDAYS = [1, 2, 3, 4, 5];

export const shortTime = (time: string) => time.slice(0, 5);
export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
