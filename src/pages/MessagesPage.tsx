import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MessageCircleIcon } from 'lucide-react';
import { Chat } from '@/components/messages/Chat';
import { ConversationList } from '@/components/messages/ConversationList';
import { NewMessageSheet } from '@/components/messages/NewMessageSheet';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import { useInboxEvent } from '@/contexts/UnreadContext';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { Conversation } from '@/types/messages';

export function MessagesPage() {
    const { userId } = useParams();
    const { session } = useAuth();
    const token = session?.access_token;
    const [conversations, setConversations] = useState<Conversation[] | null>(null);
    const [failed, setFailed] = useState(false);
    const [composing, setComposing] = useState(false);
    const chatRef = useKeyboardHeight<HTMLDivElement>();

    const load = useCallback(() => {
        if (!token) return;
        api<{ conversations: Conversation[] }>('/messages', { token })
            .then(data => { setConversations(data.conversations); setFailed(false); })
            .catch(() => setFailed(true));
    }, [token]);
    useEffect(load, [load]);
    useInboxEvent(event => { if (event.kind !== 'notification') load(); });

    // La conversación abierta se da por leída sin esperar otra carga
    const shown = conversations?.map(c => c.user.id === userId ? { ...c, unread: 0 } : c) ?? null;

    return (
        <div className="md:flex md:h-dvh">
            <section aria-label="Conversaciones" className={cn('flex-col md:flex md:w-80 md:shrink-0 md:border-r xl:w-96', userId ? 'hidden' : 'flex')}>
                <ConversationList conversations={shown} failed={failed} onRetry={load} onCompose={() => setComposing(true)} />
            </section>
            {userId ? (
                <section ref={chatRef} aria-label="Conversación" className="flex min-w-0 flex-1 flex-col bg-background max-md:fixed max-md:inset-x-0 max-md:top-0 max-md:z-50 max-md:h-dvh">
                    <Chat key={userId} partnerId={userId} onChanged={load} />
                </section>
            ) : (
                <section className="hidden flex-1 items-center justify-center md:flex">
                    <EmptyState icon={MessageCircleIcon} title="Elige una conversación" description="O empieza una nueva con alguien de tus clases." action={<Button onClick={() => setComposing(true)}>Escribir a alguien</Button>} />
                </section>
            )}
            <NewMessageSheet open={composing} onOpenChange={setComposing} />
        </div>
    );
}
