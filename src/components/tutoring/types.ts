interface Person { id: string; full_name: string; avatar_url: string | null }

export interface Offer {
    id: string;
    subject_name: string;
    description: string | null;
    schedule: string | null;
    tutor: Person & { career: { id: string; name: string } | null };
}

export type SessionStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface TutoringSession {
    id: string;
    session_date: string;
    time_start: string;
    time_end: string;
    status: SessionStatus;
    location: string | null;
    notes: string | null;
    student: Person;
    tutor: Person;
    offer: { id: string; subject_name: string };
}
