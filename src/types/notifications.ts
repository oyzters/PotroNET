import type { Person } from './messages';

export interface Notification {
    id: string;
    type: string;
    title: string;
    body: string | null;
    reference_id: string | null;
    is_read: boolean;
    created_at: string;
    actor: Person | null;
    /** Ya sigo a quien causó el aviso. */
    following: boolean;
}
