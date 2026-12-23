export interface Author {
    id: string;
    full_name: string;
    avatar_url: string | null;
    role?: string;
}

export interface PublicationMedia {
    type: 'image' | 'video';
    url: string;
}

export interface Publication {
    id: string;
    content: string;
    tags: string[];
    likes_count: number;
    comments_count: number;
    created_at: string;
    is_edited?: boolean;
    user_liked?: boolean;
    author: Author;
    image_url?: string | null;
    media?: PublicationMedia[];
}

export interface PublicationComment {
    id: string;
    content: string;
    created_at: string;
    author: Author;
}

export interface PublicationsResponse {
    publications: Publication[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface FeedPage {
    publications: Publication[];
    nextCursor: string | null;
}
