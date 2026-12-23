import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftIcon, UserXIcon } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Lightbox } from '@/components/ui/Lightbox';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useConversation } from '@/hooks/useConversation';
import { api } from '@/lib/api';
import { dayLabel } from '@/lib/time';
import type { Message } from '@/types/messages';
import { Composer } from './Composer';
import { MessageBubble } from './MessageBubble';

/** Dos mensajes van juntos si son de la misma persona y se mandaron casi seguidos. */
const TOGETHER_MS = 5 * 60 * 1000;
const time = (m: Message) => new Date(m.created_at).getTime();
const describe = (m: Message) => m.media ? (m.media.type === 'video' ? 'Video' : 'Foto') : m.content;

export function Chat({ partnerId, onChanged }: { partnerId: string; onChanged: () => void }) {
    const { user, session } = useAuth();
    const navigate = useNavigate();
    const toast = useToast();
    const { detail, messages, status, typing, loadingOlder, olderFailed, loadOlder, retryLoad, send, retry, discard, notifyTyping } = useConversation(partnerId);
    const [replyingTo, setReplyingTo] = useState<Message | null>(null);
    const [image, setImage] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    const partner = detail?.user;
    const firstName = partner?.full_name.split(' ')[0] ?? '';
    const lastMine = messages.filter(m => m.sender_id === user?.id && !m.pending).at(-1);
    const newest = messages.at(-1);

    // Lo mío siempre se ve al enviarlo; lo ajeno solo si ya estaba al final
    useEffect(() => {
        if (newest?.sender_id === user?.id) scrollRef.current?.scrollTo({ top: 0 });
    }, [newest?.id, newest?.sender_id, user?.id]);

    const submit = async (message: { text?: string; file?: File }) => {
        const reply = replyingTo && { id: replyingTo.id, sender_id: replyingTo.sender_id, preview: describe(replyingTo) };
        setReplyingTo(null);
        const error = await send({ ...message, reply });
        if (error) toast.error(error);
        onChanged();
    };

    const deleteRequest = async () => {
        setDeleting(true);
        try {
            await api(`/messages/${partnerId}`, { method: 'DELETE', token: session?.access_token });
            onChanged();
            navigate('/messages', { replace: true });
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo eliminar la solicitud');
            setDeleting(false);
        }
    };

    if (status === 'missing') {
        return <EmptyState icon={UserXIcon} title="No encontramos a esa persona" description="Puede que haya borrado su cuenta." action={<Button asChild variant="outline"><Link to="/messages">Volver a mensajes</Link></Button>} />;
    }

    return (
        <>
            <header className="pt-safe shrink-0 border-b">
                <div className="flex h-16 items-center gap-2 px-2 md:px-4">
                    <Button asChild variant="ghost" size="icon" className="size-11 md:hidden"><Link to="/messages" aria-label="Volver a mensajes"><ArrowLeftIcon className="size-5" /></Link></Button>
                    {partner && (
                        <Link to={`/profile/${partner.id}`} className="flex min-w-0 items-center gap-3 hover:underline">
                            <Avatar name={partner.full_name} url={partner.avatar_url} />
                            <span className="truncate font-semibold">{partner.full_name}</span>
                        </Link>
                    )}
                </div>
            </header>

            {/* column-reverse: el navegador se queda abajo solo y conserva el lugar al cargar anteriores */}
            <div
                ref={scrollRef}
                className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain"
                onScroll={e => {
                    const el = e.currentTarget;
                    if (!olderFailed && el.scrollHeight - el.clientHeight + el.scrollTop < 200) void loadOlder();
                }}
            >
                <div className="px-3 py-4 md:px-5" role="log" aria-label="Mensajes">
                    {status === 'loading' && <div className="flex justify-center py-10 text-muted-foreground"><Spinner className="size-6" /></div>}
                    {status === 'error' && (
                        <div className="py-10 text-center">
                            <p className="mb-3 text-muted-foreground">No se pudo cargar la conversación</p>
                            <Button variant="outline" onClick={() => retryLoad()}>Reintentar</Button>
                        </div>
                    )}
                    {loadingOlder && <div className="flex justify-center pb-4 text-muted-foreground"><Spinner className="size-5" /></div>}
                    {olderFailed && (
                        <div role="alert" className="pb-4 text-center text-sm text-muted-foreground">
                            <p className="mb-2">No se pudieron cargar los mensajes anteriores</p>
                            <Button variant="outline" size="sm" onClick={() => loadOlder()}>Reintentar</Button>
                        </div>
                    )}
                    {status === 'ready' && messages.length === 0 && partner && (
                        <div className="flex flex-col items-center py-10 text-center">
                            <Avatar name={partner.full_name} url={partner.avatar_url} size="xl" />
                            <p className="mt-3 font-display text-xl">{partner.full_name}</p>
                            {!detail.blocked_reason && <p className="mt-1 text-muted-foreground">Escríbele el primer mensaje.</p>}
                        </div>
                    )}
                    {messages.map((message, i) => {
                        const prev = messages[i - 1];
                        const next = messages[i + 1];
                        const mine = message.sender_id === user?.id;
                        const newDay = !prev || dayLabel(prev.created_at) !== dayLabel(message.created_at);
                        const last = !next || next.sender_id !== message.sender_id || time(next) - time(message) > TOGETHER_MS;
                        return (
                            <Fragment key={message.id}>
                                {newDay && <p className="my-4 text-center text-sm text-muted-foreground first-letter:uppercase">{dayLabel(message.created_at)}</p>}
                                <MessageBubble
                                    message={message}
                                    mine={mine}
                                    last={last}
                                    replyAuthor={message.reply?.sender_id === user?.id ? 'Tú' : firstName}
                                    seen={message.id === lastMine?.id && message.is_read}
                                    onReply={() => setReplyingTo(message)}
                                    onRetry={async () => { const error = await retry(message.id); if (error) toast.error(error); }}
                                    onDiscard={() => discard(message.id)}
                                    onOpenImage={setImage}
                                />
                            </Fragment>
                        );
                    })}
                    <p aria-live="polite" className="h-5 text-sm text-muted-foreground">{typing && `${firstName} está escribiendo`}</p>
                </div>
            </div>

            {detail?.is_request && (
                <div className="shrink-0 border-t bg-tint px-4 py-3 text-sm">
                    <p>{firstName} no es tu amigo en PotroNET. Si contestas, la conversación pasa a tus mensajes.</p>
                    <Button variant="outline" size="sm" className="mt-2 text-destructive" onClick={() => setConfirmDelete(true)}>Eliminar solicitud</Button>
                </div>
            )}
            {detail?.blocked_reason
                ? <p className="shrink-0 border-t px-4 py-4 text-center text-muted-foreground" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>{detail.blocked_reason}</p>
                : detail && (
                    <Composer
                        replyingTo={replyingTo && { author: replyingTo.sender_id === user?.id ? 'ti' : firstName, preview: describe(replyingTo) }}
                        onCancelReply={() => setReplyingTo(null)}
                        onTyping={notifyTyping}
                        onSend={submit}
                    />
                )}

            {image && <Lightbox items={[{ type: 'image', url: image }]} label={() => `Foto en tu conversación con ${partner?.full_name}`} onClose={() => setImage(null)} />}
            <ConfirmDialog open={confirmDelete} onOpenChange={setConfirmDelete} title="¿Eliminar esta solicitud?" confirmLabel="Eliminar" onConfirm={deleteRequest} busy={deleting}>
                Se borran los mensajes que te mandó {firstName}. No le avisaremos.
            </ConfirmDialog>
        </>
    );
}
