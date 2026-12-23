import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
    ArrowLeftIcon, ChevronDownIcon, ChevronUpIcon, ClapperboardIcon, CloudOffIcon, EllipsisIcon, FileTextIcon, FlagIcon,
    HeartIcon, MessageCircleIcon, SendIcon,
} from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useAuth } from '@/contexts/AuthContext';
import { useComposer, useOnPublicationRemoved } from '@/contexts/ComposerContext';
import { useToast } from '@/contexts/ToastContext';
import { Clip } from '@/components/feed/Clip';
import { CommentsSheet } from '@/components/feed/Comments';
import { LikeBurst } from '@/components/feed/LikeBurst';
import { ReportSheet } from '@/components/feed/ReportSheet';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { useDoubleTap } from '@/hooks/useDoubleTap';
import { useLike } from '@/hooks/useLike';
import { usePagedList } from '@/hooks/usePagedList';
import { useShare } from '@/hooks/useShare';
import { api } from '@/lib/api';
import { mediaOf } from '@/lib/publication';
import { timeAgo } from '@/lib/time';
import { cn } from '@/lib/utils';
import type { Publication, PublicationMedia } from '@/types/feed';

const PAGE_SIZE = 10;
const LONG_CAPTION = 90;

export function ReelsPage() {
    return <Reels className="h-[calc(100dvh-3.5rem-env(safe-area-inset-bottom))] md:h-dvh" />;
}

/** Reels encima de otra pantalla: al volver, esa sigue donde estaba. */
export function ReelsOverlay() {
    const navigate = useNavigate();
    return (
        <Dialog.Root open onOpenChange={() => navigate(-1)}>
            <Dialog.Portal>
                <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[45] outline-none">
                    <Dialog.Title className="sr-only">Reels</Dialog.Title>
                    <Reels className="h-dvh" onBack={() => navigate(-1)} />
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}

/** Fotos y videos a pantalla completa, uno por uno. Con `?post=` empieza en esa publicación. */
function Reels({ className, onBack }: { className: string; onBack?: () => void }) {
    const { session } = useAuth();
    const { openComposer } = useComposer();
    const toast = useToast();
    const token = session?.access_token;
    const [params] = useSearchParams();
    const firstId = params.get('post');
    const [first, setFirst] = useState<Publication | null>(null);
    const [firstDone, setFirstDone] = useState(!firstId);
    const list = usePagedList<Publication>(`/publications?media=true&limit=${PAGE_SIZE}`, 'publications');
    const scrollRef = useRef<HTMLDivElement>(null);
    useOnPublicationRemoved(list.remove);

    useEffect(() => {
        if (!firstId || !token) return;
        let active = true;
        api<{ publication: Publication }>(`/publications/${firstId}`, { token })
            .then(data => { if (active) setFirst(data.publication); })
            .catch(() => { if (active) toast.error('Esa publicación ya no está disponible'); })
            .finally(() => { if (active) setFirstDone(true); });
        return () => { active = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- renovar el token no debe reiniciar la lista
    }, [firstId]);

    const items = [...(first ? [first] : []), ...(list.items ?? []).filter(p => p.id !== first?.id)];
    const ready = firstDone && (first || list.items);

    const move = (step: 1 | -1) => scrollRef.current?.scrollBy({ top: step * scrollRef.current.clientHeight, behavior: 'smooth' });
    const onKeyDown = (e: KeyboardEvent) => {
        if ((e.target as HTMLElement).matches('input, textarea')) return;
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        move(e.key === 'ArrowDown' ? 1 : -1);
    };

    return (
        <div className={cn('relative bg-black text-white md:bg-background md:text-foreground', className)}>
            <h1 className={cn('pointer-events-none absolute left-4 top-[max(1rem,env(safe-area-inset-top))] z-20 font-display text-2xl md:hidden', onBack && 'sr-only')}>Reels</h1>
            {onBack && (
                <button type="button" onClick={onBack} aria-label="Volver" className="absolute left-3 top-[max(0.75rem,env(safe-area-inset-top))] z-20 flex size-11 items-center justify-center rounded-full bg-black/60 text-white">
                    <ArrowLeftIcon className="size-5" />
                </button>
            )}

            {!ready && !list.failed && <div className="flex h-full items-center justify-center"><Spinner className="size-6" /></div>}
            {!ready && list.failed && <EmptyState icon={CloudOffIcon} title="No se pudo cargar" description="Revisa tu conexión." action={<Button onClick={list.reload}>Reintentar</Button>} />}
            {ready && items.length === 0 && <EmptyState icon={ClapperboardIcon} title="Aún no hay fotos ni videos" description="Comparte lo primero con tu comunidad." action={<Button onClick={openComposer}>Crear</Button>} />}

            {ready && items.length > 0 && (
                <div
                    ref={scrollRef}
                    tabIndex={0}
                    role="feed"
                    aria-label="Fotos y videos"
                    aria-busy={list.loadingMore}
                    onKeyDown={onKeyDown}
                    onScroll={e => {
                        const el = e.currentTarget;
                        if (list.hasMore && el.scrollHeight - el.scrollTop < el.clientHeight * 4) void list.loadMore();
                    }}
                    className="scrollbar-hide h-full snap-y snap-mandatory overflow-y-auto overscroll-contain outline-none"
                >
                    {items.map(item => <Reel key={item.id} publication={item} />)}
                    {!list.hasMore && list.items && (
                        <div className="flex h-40 snap-end flex-col items-center justify-center gap-3">
                            <p>Ya viste todo</p>
                            <Button variant="outline" className="text-foreground" onClick={() => scrollRef.current?.scrollTo({ top: 0 })}>Volver al inicio</Button>
                        </div>
                    )}
                </div>
            )}

            <div className="absolute right-6 top-1/2 hidden -translate-y-1/2 flex-col gap-3 xl:flex">
                <Button variant="outline" size="icon-lg" onClick={() => move(-1)} aria-label="Anterior"><ChevronUpIcon /></Button>
                <Button variant="outline" size="icon-lg" onClick={() => move(1)} aria-label="Siguiente"><ChevronDownIcon /></Button>
            </div>
        </div>
    );
}

function Reel({ publication }: { publication: Publication }) {
    const { user } = useAuth();
    const { author, content } = publication;
    const { liked, likes, toggle, like, burst } = useLike(publication);
    const share = useShare();
    const [comments, setComments] = useState(publication.comments_count ?? 0);
    const [panel, setPanel] = useState<'comments' | 'report' | null>(null);
    const [expanded, setExpanded] = useState(false);
    const long = content.length > LONG_CAPTION;

    return (
        <article aria-label={`Publicación de ${author.full_name}`} className="relative flex h-full snap-start snap-always items-stretch justify-center md:gap-4 md:py-4">
            <div className="relative h-full w-full overflow-hidden bg-black text-white md:aspect-[9/16] md:w-auto md:max-w-[calc(100%-6rem)] md:rounded-xl">
                <ReelMedia items={mediaOf(publication)} authorName={author.full_name} onLike={like} />
                <LikeBurst show={burst} />
                <div className="absolute inset-x-0 bottom-0 z-10 bg-black/45 p-3 pb-4 max-md:pr-16">
                    <div className="flex items-center gap-2">
                        <Link to={`/profile/${author.id}`} className="flex min-w-0 items-center gap-2 font-semibold">
                            <Avatar name={author.full_name} url={author.avatar_url} size="sm" />
                            <span className="truncate">{author.full_name}</span>
                        </Link>
                        <time dateTime={publication.created_at} className="shrink-0 text-sm text-white/80">{timeAgo(publication.created_at)}</time>
                    </div>
                    {content && <p className={cn('mt-2 whitespace-pre-wrap break-words text-sm', expanded ? 'max-h-[40dvh] overflow-y-auto' : 'line-clamp-2')}>{content}</p>}
                    {long && <button type="button" onClick={() => setExpanded(v => !v)} className="text-sm font-semibold text-white/80">{expanded ? 'Ver menos' : 'Ver más'}</button>}
                </div>
            </div>

            <div className="z-10 flex flex-col items-center justify-end gap-3 max-md:absolute max-md:bottom-4 max-md:right-2">
                <Action label={liked ? 'Quitar me gusta' : 'Me gusta'} count={likes} pressed={liked} onClick={toggle}><HeartIcon className={cn('size-6', liked && 'fill-like text-like')} /></Action>
                <Action label={`Comentarios: ${comments}`} count={comments} onClick={() => setPanel('comments')}><MessageCircleIcon className="size-6" /></Action>
                <Action label="Compartir" onClick={() => share(`/post/${publication.id}`)}><SendIcon className="size-6" /></Action>
                <DropdownMenu>
                    <DropdownMenuTrigger aria-label="Más opciones" className={ROUND}><EllipsisIcon className="size-6" /></DropdownMenuTrigger>
                    <DropdownMenuContent align="end" side="top" className="w-52">
                        <DropdownMenuItem asChild><Link to={`/post/${publication.id}`}><FileTextIcon /> Ver publicación</Link></DropdownMenuItem>
                        {user?.id !== author.id && <DropdownMenuItem onSelect={() => setPanel('report')}><FlagIcon /> Reportar</DropdownMenuItem>}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            <CommentsSheet
                open={panel === 'comments'}
                onOpenChange={open => setPanel(open ? 'comments' : null)}
                publicationId={publication.id}
                publicationAuthorId={author.id}
                onCountChange={delta => setComments(n => Math.max(n + delta, 0))}
            />
            <ReportSheet open={panel === 'report'} onOpenChange={open => setPanel(open ? 'report' : null)} type="publication" targetId={publication.id} />
        </article>
    );
}

const ROUND = 'flex size-11 items-center justify-center rounded-full transition-colors max-md:bg-black/45 md:bg-secondary md:hover:bg-input';

function Action({ label, count, pressed, onClick, children }: { label: string; count?: number; pressed?: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <button type="button" onClick={onClick} aria-label={label} aria-pressed={pressed} className="flex flex-col items-center gap-0.5">
            <span className={ROUND}>{children}</span>
            {!!count && <span className="rounded-full px-1.5 text-xs font-semibold tabular-nums max-md:bg-black/45">{count}</span>}
        </button>
    );
}

function ReelMedia({ items, authorName, onLike }: { items: PublicationMedia[]; authorName: string; onLike: () => void }) {
    const [index, setIndex] = useState(0);
    return (
        <>
            <div className="scrollbar-hide flex h-full snap-x snap-mandatory overflow-x-auto" onScroll={e => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
                {items.map((item, i) => (
                    <div key={item.url} className="h-full w-full shrink-0 snap-center">
                        {item.type === 'video'
                            ? <Clip src={item.url} label={`video de ${authorName}`} fullscreen className="h-full" onDoubleTap={onLike} />
                            : <ReelPhoto src={item.url} alt={`Foto ${items.length > 1 ? `${i + 1} de ${items.length} ` : ''}de ${authorName}`} onLike={onLike} />}
                    </div>
                ))}
            </div>
            {items.length > 1 && <span className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-10 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium tabular-nums">{index + 1}/{items.length}</span>}
        </>
    );
}

function ReelPhoto({ src, alt, onLike }: { src: string; alt: string; onLike: () => void }) {
    const onTap = useDoubleTap(() => { /* un toque no hace nada */ }, onLike);
    // El doble toque es un atajo: el botón de me gusta hace lo mismo con teclado
    return <img src={src} alt={alt} loading="lazy" onClick={onTap} draggable={false} className="size-full touch-manipulation object-contain" />;
}
