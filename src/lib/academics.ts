export type SubjectStatus = 'APROBADA' | 'CURSANDO' | 'REPROBADA' | 'NO_CURSADA';

export interface Subject { id: string; name: string; semester: number }

export const SUBJECT_STATUS: Record<SubjectStatus, { label: string; plural: string; color: string }> = {
    APROBADA: { label: 'Aprobada', plural: 'Aprobadas', color: 'bg-success' },
    CURSANDO: { label: 'Cursando', plural: 'Cursando', color: 'bg-warning' },
    REPROBADA: { label: 'Reprobada', plural: 'Reprobadas', color: 'bg-destructive' },
    NO_CURSADA: { label: 'Sin cursar', plural: 'Sin cursar', color: 'bg-input' },
};

/** Las reprobadas solo las ve su dueño, así que en un mapa ajeno ni se mencionan. */
export const visibleStatuses = (own: boolean) => (Object.keys(SUBJECT_STATUS) as SubjectStatus[]).filter(status => own || status !== 'REPROBADA');
