import { useCallback, useEffect, useState, type FormEvent, type Ref } from 'react';
import { Link } from 'react-router-dom';
import { FlagIcon, MessageCircleIcon, SendIcon, Trash2Icon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/input';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { api } from '@/lib/api';
import { fullDate, timeAgo } from '@/lib/time';
import type { PublicationComment } from '@/types/feed';
import { ReportSheet } from './ReportSheet';

const MAX_LENGTH = 500;

interface CommentsResponse { comments: PublicationComment[]; pagination: { page: number; totalPages: number } }

function useComments(publicationId: string, enabled: boolean, onCountChange: (delta: number) => void) {
    const { session } = useAuth();
    const toast = useToast();
    const token = session?.access_token;
    const [comments, setComments] = useState<PublicationComment[]>([]);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);

    const loadPage = useCallback(async (next: number) => {
        if (!token) return;
        setStatus('loading');
        try {
            const data = await api<CommentsResponse>(`/publications/${publicationId}/comments?page=${next}&limit=20`, { token });
            setComments(prev => {
                if (next === 1) return data.comments;
                const seen = new Set(prev.map(c => c.id));
                return [...prev, ...data.comments.filter(c => !seen.has(c.id))];
            });
            setPage(next);
            setTotalPages(data.pagination.totalPages);
            setStatus('ready');
        } catch {
            setStatus('error');
        }
    }, [publicationId, token]);

    // eslint-disable-next-line react-hooks/set-state-in-effect -- primera página al abrir
    useEffect(() => { if (enabled) void loadPage(1); }, [enabled, loadPage]);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        const content = text.trim();
        if (!content || !token || sending) return;
        setSending(true);
        try {
            const data = await api<{ comment: PublicationComment }>(`/publications/${publicationId}/comments`, {
                method: 'POST', token, body: JSON.stringify({ content }),
            });
            setComments(prev => [...prev, data.comment]);
            setText('');
            onCountChange(1);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'No se pudo enviar el comentario');
        } finally {
            setSending(false);
        }
    };

    const remove = async (comment: PublicationComment) => {
        if (!token) return;
        try {
            await api(`/publications/${publicationId}/comments/${comment.id}`, { method: 'DELETE', token });
            setComments(prev => prev.filter(c => c.id !== comment.id));
            onCountChange(-1);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'No se pudo eliminar el comentario');
        }
    };

    return { comments, status, hasMore: page < totalPages, loadNext: () => loadPage(page + 1), text, setText, sending, submit, remove };
}

type CommentsState = ReturnType<typeof useComments>;

function CommentForm({ state: { text, setText, sending, submit }, inputRef }: { state: CommentsState; inputRef?: Ref<HTMLInputElement> }) {
    const { profile } = useAuth();
    return (
        <form onSubmit={submit} className="flex items-center gap-2">
            <Avatar name={profile?.full_name} url={profile?.avatar_url} size="sm" />
            <Input
                ref={inputRef}
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="Escribe un comentario"
                aria-label="Escribe un comentario"
                maxLength={MAX_LENGTH}
                className="h-11"
            />
            <Button type="submit" size="icon" className="size-11" disabled={!text.trim() || sending} aria-label="Enviar comentario">
                {sending ? <Spinner /> : <SendIcon />}
            </Button>
        </form>
    );
}

function CommentList({ state: { comments, status, hasMore, loadNext, remove }, publicationAuthorId }: { state: CommentsState; publicationAuthorId: string }) {
    const { user } = useAuth();
    const [reported, setReported] = useState<string | null>(null);
    return (
        <div className="min-h-48 px-4 py-2">
            {comments.map(comment => (
                <article key={comment.id} className="flex gap-3 py-3">
                    <Link to={`/profile/${comment.author.id}`} tabIndex={-1} aria-hidden="true">
                        <Avatar name={comment.author.full_name} url={comment.author.avatar_url} size="sm" />
                    </Link>
                    <div className="min-w-0 flex-1">
                        <p className="text-sm">
                            <Link to={`/profile/${comment.author.id}`} className="font-semibold hover:underline">{comment.author.full_name}</Link>
                            <time dateTime={comment.created_at} title={fullDate(comment.created_at)} className="ml-2 text-muted-foreground">{timeAgo(comment.created_at)}</time>
                        </p>
                        <p className="whitespace-pre-wrap break-words">{comment.content}</p>
                    </div>
                    {comment.author.id !== user?.id && (
                        <Button variant="ghost" size="icon-sm" className="text-muted-foreground" onClick={() => setReported(comment.id)} aria-label={`Reportar comentario de ${comment.author.full_name}`}>
                            <FlagIcon />
                        </Button>
                    )}
                    {(comment.author.id === user?.id || publicationAuthorId === user?.id) && (
                        <Button variant="ghost" size="icon-sm" className="text-muted-foreground" onClick={() => remove(comment)} aria-label={`Eliminar comentario de ${comment.author.full_name}`}>
                            <Trash2Icon />
                        </Button>
                    )}
                </article>
            ))}

            {status === 'loading' && <div className="flex justify-center py-6 text-muted-foreground"><Spinner className="size-5" /></div>}
            {status === 'error' && (
                <div className="py-6 text-center text-sm">
                    <p className="mb-2 text-muted-foreground">No se pudieron cargar los comentarios</p>
                    <Button variant="outline" size="sm" onClick={() => loadNext()}>Reintentar</Button>
                </div>
            )}
            {status === 'ready' && comments.length === 0 && (
                <EmptyState icon={MessageCircleIcon} title="Aún no hay comentarios" description="Escribe el primero." />
            )}
            {status === 'ready' && hasMore && (
                <Button variant="ghost" size="sm" className="w-full" onClick={() => loadNext()}>Ver más comentarios</Button>
            )}
            <ReportSheet open={!!reported} onOpenChange={open => { if (!open) setReported(null); }} type="comment" targetId={reported ?? ''} />
        </div>
    );
}

interface CommentsProps {
    publicationId: string;
    publicationAuthorId: string;
    onCountChange: (delta: number) => void;
}

export function CommentsSheet({ open, onOpenChange, publicationId, publicationAuthorId, onCountChange }: CommentsProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
    const state = useComments(publicationId, open, onCountChange);
    return (
        <Sheet open={open} onOpenChange={onOpenChange} title="Comentarios" footer={<CommentForm state={state} />}>
            <CommentList state={state} publicationAuthorId={publicationAuthorId} />
        </Sheet>
    );
}

/** Los mismos comentarios sin hoja, para la página de una publicación. */
export function InlineComments({ publicationId, publicationAuthorId, onCountChange, inputRef }: CommentsProps & { inputRef: Ref<HTMLInputElement> }) {
    const state = useComments(publicationId, true, onCountChange);
    return (
        <section aria-label="Comentarios">
            <div className="border-b px-4 py-3"><CommentForm state={state} inputRef={inputRef} /></div>
            <CommentList state={state} publicationAuthorId={publicationAuthorId} />
        </section>
    );
}
