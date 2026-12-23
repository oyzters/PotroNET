import type { ReactNode } from 'react';
import { CloudOffIcon } from 'lucide-react';
import type { PagedListState } from '@/hooks/usePagedList';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { EmptyState } from './EmptyState';
import { ListSkeleton } from './Skeleton';
import { Spinner } from './Spinner';

interface PagedListProps<T extends { id: string }> {
    list: PagedListState<T>;
    /** Qué se ve cuando no hay nada. */
    empty: ReactNode;
    children: (item: T, index: number) => ReactNode;
    label: string;
}

/** Cargando, sin conexión, vacío y «Ver más», iguales en todas las listas. `children` devuelve el `<li>`. */
export function PagedList<T extends { id: string }>({ list, empty, children, label }: PagedListProps<T>) {
    if (list.failed) return <EmptyState icon={CloudOffIcon} title="No se pudo cargar" description="Revisa tu conexión." action={<Button variant="outline" onClick={list.reload}>Reintentar</Button>} />;
    if (!list.items) return <ListSkeleton count={6} />;
    if (list.items.length === 0) return <>{empty}</>;
    return (
        <div aria-busy={list.stale} className={cn('transition-opacity', list.stale && 'opacity-60')}>
            <ul aria-label={label}>{list.items.map(children)}</ul>
            {list.hasMore && (
                <div className="p-4 text-center">
                    <Button variant="outline" onClick={list.loadMore} disabled={list.loadingMore}>{list.loadingMore ? <Spinner /> : 'Ver más'}</Button>
                </div>
            )}
        </div>
    );
}
