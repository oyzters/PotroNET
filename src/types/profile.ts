export interface Career {
    id: string;
    name: string;
}

export type ScheduleVisibility = 'public' | 'followers' | 'private';

export interface Profile {
    id: string;
    /** Solo viene en el perfil propio. */
    email?: string;
    full_name: string;
    avatar_url: string | null;
    bio: string | null;
    career_id: string | null;
    career: Career | null;
    semester: number;
    role: string;
    reputation: number;
    is_banned: boolean;
    interests: string[] | null;
    created_at: string;
    followers_count: number;
    following_count: number;
    schedule_visibility?: ScheduleVisibility;
}
