import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CloudOffIcon, HeartIcon, ImagesIcon, MessageCircleIcon, PlayIcon } from 'lucide-react';
import { useOnPublicationRemoved } from '@/contexts/ComposerContext';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { useInView } from '@/hooks/useInView';
import type { PagedListState } from '@/hooks/usePagedList';
import { useOverlayState } from '@/lib/overlay';
import { mediaOf } from '@/lib/publication';
import { cn } from '@/lib/utils';
import type { Publication } from '@/types/feed';

interface PostGridProps {
    list: PagedListState<Publication>;
    empty: ReactNode;
    label: string;
    /** Explorar: cuadros con los videos al doble de alto. Sin esto, todos verticales. */
    mosaic?: boolean;
}

const GRID = 'grid grid-cols-3 gap-0.5';

/** Cuadrícula de publicaciones que se va completando al bajar. */
export function PostGrid({ list, empty, label, mosaic }: PostGridProps) {
    const { items, hasMore, loadingMore, loadMore, remove } = list;
    const [endRef, atEnd] = useInView<HTMLDivElement>({ rootMargin: '600px' });
    const loadRef = useRef(loadMore);
    useEffect(() => { loadRef.current = loadMore; });
    const count = items?.length ?? 0;
    // Una vez por tanda: si falla no insiste sola, queda el botón
    useEffect(() => { if (atEnd && hasMore) void loadRef.current(); }, [atEnd, hasMore, count]);
    useOnPublicationRemoved(remove);

    const shape = mosaic ? 'aspect-square' : 'aspect-[3/4]';
    if (list.failed && !items) return <EmptyState icon={CloudOffIcon} title="No se pudo cargar" description="Revisa tu conexión." action={<Button variant="outline" onClick={list.reload}>Reintentar</Button>} />;
    if (!items) return <div className={GRID} aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className={cn('rounded-none', shape)} />)}</div>;
    if (items.length === 0) return <>{empty}</>;

    return (
        <>
            <ul aria-label={label} className={cn(GRID, 'grid-flow-dense')}>
                {items.map(item => (
                    <li key={item.id} className={cn('relative', mosaic && mediaOf(item)[0]?.type === 'video' ? 'row-span-2' : shape)}>
                        <Tile publication={item} />
                    </li>
                ))}
            </ul>
            <div ref={endRef} className="flex min-h-8 justify-center py-4 text-muted-foreground">
                {hasMore && (loadingMore ? <Spinner className="size-5" /> : <Button variant="outline" size="sm" onClick={loadMore}>Ver más</Button>)}
            </div>
        </>
    );
}

function Tile({ publication }: { publication: Publication }) {
    const state = useOverlayState();
    const media = mediaOf(publication);
    const cover = media[0];
    const Badge = cover?.type === 'video' ? PlayIcon : media.length > 1 ? ImagesIcon : null;
    const kind = cover?.type === 'video' ? 'Video' : cover ? 'Foto' : 'Publicación';

    return (
        <Link
            to={cover?.type === 'video' ? `/reels?post=${publication.id}` : `/post/${publication.id}`}
            state={state}
            aria-label={`${kind} de ${publication.author.full_name}${publication.content ? `: ${publication.content.slice(0, 80)}` : ''}`}
            className="group absolute inset-0 block overflow-hidden bg-muted focus-visible:z-10"
        >
            {!cover && <span className="flex size-full items-center bg-tint p-2.5 text-sm font-medium leading-snug text-primary sm:p-4 sm:text-base"><span className="line-clamp-5 break-words">{publication.content}</span></span>}
            {cover?.type === 'image' && <img src={cover.url} alt="" loading="lazy" className="size-full object-cover" />}
            {/* El fragmento hace que el teléfono pinte el primer cuadro */}
            {cover?.type === 'video' && <video src={`${cover.url}#t=0.1`} muted playsInline preload="metadata" tabIndex={-1} className="size-full object-cover" />}
            {Badge && <span className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-black/60 text-white"><Badge className={cn('size-3.5', Badge === PlayIcon && 'fill-current')} aria-hidden="true" /></span>}
            <span aria-hidden="true" className="absolute inset-0 hidden items-center justify-center gap-4 bg-black/50 font-semibold tabular-nums text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 md:flex">
                <span className="flex items-center gap-1.5"><HeartIcon className="size-5 fill-current" />{publication.likes_count}</span>
                <span className="flex items-center gap-1.5"><MessageCircleIcon className="size-5 fill-current" />{publication.comments_count}</span>
            </span>
        </Link>
    );
}
