export interface Person { id: string; full_name: string; avatar_url: string | null }

export interface MessageMedia { type: 'image' | 'video'; url: string }

export interface Message {
    id: string;
    sender_id: string;
    content: string;
    media: MessageMedia | null;
    reply: { id: string; sender_id: string; preview: string } | null;
    is_read: boolean;
    created_at: string;
    /** Solo en los que aún no confirma el servidor. */
    pending?: 'sending' | 'failed';
}

export interface Conversation {
    user: Person;
    last: { preview: string; sender_id: string; created_at: string; is_read: boolean };
    unread: number;
    is_request: boolean;
}

export interface ConversationDetail {
    user: Person;
    messages: Message[];
    has_more: boolean;
    is_request: boolean;
    blocked_reason: string | null;
}
