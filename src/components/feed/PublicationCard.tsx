import { memo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    BanIcon, CopyIcon, EllipsisIcon, FlagIcon, HeartIcon, LinkIcon, MessageCircleIcon, PencilIcon, Trash2Icon, TriangleAlertIcon,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { useToast } from '@/contexts/ToastContext';
import type { ModerationCategory } from '@/components/moderation/categories';
import { ModerationModal } from '@/components/moderation/ModerationModal';
import { WarnUserModal } from '@/components/moderation/WarnUserModal';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { RoleBadge } from '@/components/ui/RoleBadge';
import { useRole } from '@/hooks/useRole';
import { api } from '@/lib/api';
import { splitHashtags } from '@/lib/hashtags';
import { fullDate, timeAgo } from '@/lib/time';
import { cn } from '@/lib/utils';
import type { Publication } from '@/types/feed';
import { CommentsSheet, InlineComments } from './Comments';
import { EditPublicationSheet } from './EditPublicationSheet';
import { LikersSheet } from './LikersSheet';
import { MediaGallery } from './MediaGallery';
import { ReportSheet } from './ReportSheet';

const EDIT_WINDOW_MS = 60 * 60 * 1000;
const ACTION = 'flex h-9 min-w-9 items-center gap-1.5 rounded-full px-2 text-sm tabular-nums text-muted-foreground transition-colors';

type OpenPanel = 'comments' | 'likers' | 'edit' | 'delete' | 'report' | 'moderate' | 'warn' | 'ban' | null;

interface PublicationCardProps {
    publication: Publication;
    /** La publicación ya no existe: quien la lista debe quitarla. */
    onRemoved?: (id: string) => void;
    /** En su propia página los comentarios van debajo y no en una hoja. */
    standalone?: boolean;
}

export const PublicationCard = memo(function PublicationCard({ publication, onRemoved, standalone }: PublicationCardProps) {
    const { session, user } = useAuth();
    const { isModerator, canBan } = useRole();
    const { settings } = useSettings();
    const toast = useToast();
    const token = session?.access_token;
    const { author } = publication;
    const isOwner = user?.id === author.id;

    const commentRef = useRef<HTMLInputElement>(null);
    const [panel, setPanel] = useState<OpenPanel>(null);
    const [busy, setBusy] = useState(false);
    const [content, setContent] = useState(publication.content);
    const [edited, setEdited] = useState(!!publication.is_edited);
    const [liked, setLiked] = useState(!!publication.user_liked);
    const [likes, setLikes] = useState(publication.likes_count);
    const [comments, setComments] = useState(publication.comments_count ?? 0);
    const [liking, setLiking] = useState(false);

    const media = publication.media?.length
        ? publication.media
        : publication.image_url ? [{ type: 'image' as const, url: publication.image_url }] : [];
    const parts = splitHashtags(content);
    const written = new Set(parts.flatMap(part => part.tag ?? []));
    const extraTags = publication.tags.filter(tag => !written.has(tag));
    const panelProps = (name: OpenPanel) => ({ open: panel === name, onOpenChange: (open: boolean) => setPanel(open ? name : null) });

    const toggleLike = async () => {
        if (!token || liking) return;
        const next = !liked;
        setLiking(true);
        setLiked(next);
        setLikes(n => n + (next ? 1 : -1));
        try {
            await api(`/publications/${publication.id}/likes`, { method: 'POST', token });
        } catch {
            setLiked(!next);
            setLikes(n => n + (next ? -1 : 1));
            toast.error('No se pudo guardar tu me gusta');
        } finally {
            setLiking(false);
        }
    };

    const copyText = async () => {
        try {
            await navigator.clipboard.writeText(content);
            toast.success('Texto copiado');
        } catch {
            toast.error('Tu navegador no permitió copiar');
        }
    };

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(`${location.origin}/post/${publication.id}`);
            toast.success('Enlace copiado');
        } catch {
            toast.error('Tu navegador no permitió copiar');
        }
    };

    const remove = async () => {
        if (!token) return;
        setBusy(true);
        try {
            await api(`/publications/${publication.id}`, { method: 'DELETE', token });
            setPanel(null);
            toast.success('Publicación eliminada');
            onRemoved?.(publication.id);
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo eliminar la publicación');
        } finally {
            setBusy(false);
        }
    };

    const moderate = async (category: ModerationCategory, reason: string) => {
        await api(`/moderation/publications/${publication.id}/remove`, { method: 'POST', token, body: JSON.stringify({ category, reason }) });
        toast.success('Publicación retirada');
        onRemoved?.(publication.id);
    };

    const warn = async (category: ModerationCategory, message: string) => {
        await api(`/moderation/users/${author.id}/warn`, { method: 'POST', token, body: JSON.stringify({ category, message }) });
        toast.success('Advertencia enviada');
    };

    const ban = async () => {
        setBusy(true);
        try {
            await api('/admin/users', { method: 'PATCH', token, body: JSON.stringify({ user_id: author.id, is_banned: true }) });
            setPanel(null);
            toast.success(`Se suspendió la cuenta de ${author.full_name}`);
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo suspender la cuenta');
        } finally {
            setBusy(false);
        }
    };

    const comment = {
        publicationId: publication.id,
        publicationAuthorId: author.id,
        onCountChange: (delta: number) => setComments(n => Math.max(n + delta, 0)),
    };

    return (
        <>
        <article className="flex gap-3 border-b px-4 pb-2 pt-4">
            <Link to={`/profile/${author.id}`} tabIndex={-1} aria-hidden="true" className="h-fit">
                <Avatar name={author.full_name} url={author.avatar_url} />
            </Link>

            <div className="min-w-0 flex-1">
                <header className="flex items-start gap-2">
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
                        <Link to={`/profile/${author.id}`} className="truncate font-semibold hover:underline">{author.full_name}</Link>
                        <RoleBadge role={author.role} />
                        <span className="text-sm text-muted-foreground">
                            <Link to={`/post/${publication.id}`} className="hover:underline"><time dateTime={publication.created_at} title={fullDate(publication.created_at)}>{timeAgo(publication.created_at)}</time></Link>
                            {edited && ' (editado)'}
                        </span>
                    </div>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm" className="-mr-2 -mt-1 text-muted-foreground" aria-label="Opciones de la publicación">
                                <EllipsisIcon />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                            {content && <DropdownMenuItem onSelect={copyText}><CopyIcon /> Copiar texto</DropdownMenuItem>}
                            <DropdownMenuItem onSelect={copyLink}><LinkIcon /> Copiar enlace</DropdownMenuItem>
                            {isOwner ? (
                                <>
                                    {Date.now() - new Date(publication.created_at).getTime() < EDIT_WINDOW_MS && (
                                        <DropdownMenuItem onSelect={() => setPanel('edit')}><PencilIcon /> Editar</DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem variant="destructive" onSelect={() => setPanel('delete')}><Trash2Icon /> Eliminar</DropdownMenuItem>
                                </>
                            ) : (
                                <DropdownMenuItem onSelect={() => setPanel('report')}><FlagIcon /> Reportar</DropdownMenuItem>
                            )}
                            {!isOwner && isModerator && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onSelect={() => setPanel('warn')}><TriangleAlertIcon /> Advertir a la persona</DropdownMenuItem>
                                    <DropdownMenuItem variant="destructive" onSelect={() => setPanel('moderate')}><Trash2Icon /> Retirar publicación</DropdownMenuItem>
                                    {canBan && <DropdownMenuItem variant="destructive" onSelect={() => setPanel('ban')}><BanIcon /> Suspender cuenta</DropdownMenuItem>}
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </header>

                {content && (
                    <p className="whitespace-pre-wrap break-words">
                        {parts.map((part, i) => part.tag
                            ? <Link key={i} to={`/search?q=${encodeURIComponent(`#${part.tag}`)}`} className="text-primary hover:underline">{part.text}</Link>
                            : part.text)}
                    </p>
                )}
                {extraTags.length > 0 && (
                    <p className="flex flex-wrap gap-x-2">
                        {extraTags.map(tag => (
                            <Link key={tag} to={`/search?q=${encodeURIComponent(`#${tag}`)}`} className="text-primary hover:underline">#{tag}</Link>
                        ))}
                    </p>
                )}
                {media.length > 0 && <MediaGallery items={media} authorName={author.full_name} />}

                <footer className="-ml-2 mt-1 flex items-center gap-2">
                    <button type="button" onClick={toggleLike} aria-pressed={liked} aria-label={liked ? 'Quitar me gusta' : 'Me gusta'} className={cn(ACTION, liked ? 'text-like' : 'hover:text-like')}>
                        <HeartIcon className={cn('size-5', liked && 'fill-current')} aria-hidden="true" />
                        {!isOwner && likes > 0 && likes}
                    </button>
                    {isOwner && likes > 0 && (
                        settings?.show_likes_to_owner !== false
                            ? <button type="button" onClick={() => setPanel('likers')} className="-ml-3 h-9 text-sm tabular-nums text-muted-foreground hover:underline" aria-label={`Ver a quién le gusta: ${likes}`}>{likes}</button>
                            : <span className="-ml-3 text-sm tabular-nums text-muted-foreground">{likes}</span>
                    )}
                    <button type="button" onClick={() => standalone ? commentRef.current?.focus() : setPanel('comments')} aria-label={`Comentarios: ${comments}`} className={cn(ACTION, 'hover:text-foreground')}>
                        <MessageCircleIcon className="size-5" aria-hidden="true" />
                        {comments > 0 && comments}
                    </button>
                </footer>
            </div>

            {!standalone && <CommentsSheet {...panelProps('comments')} {...comment} />}
            {isOwner ? (
                <>
                    <LikersSheet {...panelProps('likers')} publicationId={publication.id} />
                    {panel === 'edit' && (
                        <EditPublicationSheet {...panelProps('edit')} publicationId={publication.id} content={content} onSaved={next => { setContent(next); setEdited(true); }} />
                    )}
                    <ConfirmDialog {...panelProps('delete')} title="¿Eliminar esta publicación?" confirmLabel="Eliminar" onConfirm={remove} busy={busy}>
                        Se borrará junto con sus comentarios y me gusta. No se puede deshacer.
                    </ConfirmDialog>
                </>
            ) : (
                <ReportSheet {...panelProps('report')} type="publication" targetId={publication.id} />
            )}
            {!isOwner && isModerator && (
                <>
                    <ModerationModal isOpen={panel === 'moderate'} onClose={() => setPanel(null)} onConfirm={moderate} contentPreview={content} authorName={author.full_name} />
                    <WarnUserModal isOpen={panel === 'warn'} onClose={() => setPanel(null)} onConfirm={warn} userName={author.full_name} />
                    <ConfirmDialog {...panelProps('ban')} title={`¿Suspender a ${author.full_name}?`} confirmLabel="Suspender" onConfirm={ban} busy={busy}>
                        Perderá el acceso a PotroNET de inmediato. Puedes revertirlo desde su perfil.
                    </ConfirmDialog>
                </>
            )}
        </article>
        {standalone && <InlineComments {...comment} inputRef={commentRef} />}
        </>
    );
});
