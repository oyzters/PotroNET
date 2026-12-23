import { useRef, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Lightbox } from '@/components/ui/Lightbox';
import { cn } from '@/lib/utils';
import type { PublicationMedia } from '@/types/feed';
import { FeedVideo } from './FeedVideo';

const ARROW = 'absolute top-1/2 z-10 size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80';

/** Carrusel con deslizamiento nativo; al tocar una foto se abre completa. */
export function MediaGallery({ items, authorName }: { items: PublicationMedia[]; authorName: string }) {
    const trackRef = useRef<HTMLDivElement>(null);
    const [index, setIndex] = useState(0);
    const [zoomed, setZoomed] = useState(false);
    const many = items.length > 1;

    const goTo = (next: number) => {
        const track = trackRef.current;
        track?.scrollTo({ left: next * track.clientWidth, behavior: 'smooth' });
    };
    const label = (i: number) => `Foto ${many ? `${i + 1} de ${items.length} ` : ''}de ${authorName}`;

    return (
        <div className="relative mt-3 overflow-hidden rounded-xl border bg-muted">
            <div
                ref={trackRef}
                className="scrollbar-hide flex snap-x snap-mandatory overflow-x-auto"
                onScroll={e => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
            >
                {items.map((item, i) => (
                    <div key={item.url} className={cn('w-full shrink-0 snap-center', many && 'aspect-[4/3]')}>
                        {item.type === 'video' ? (
                            <FeedVideo src={item.url} className={many ? 'h-full' : 'max-h-[520px] [&>video]:max-h-[520px]'} />
                        ) : (
                            <button type="button" onClick={() => { setIndex(i); setZoomed(true); }} aria-label={`Ampliar ${label(i).toLowerCase()}`} className="block size-full">
                                <img src={item.url} alt={label(i)} loading="lazy" className={cn('w-full object-cover', many ? 'h-full' : 'max-h-[520px]')} />
                            </button>
                        )}
                    </div>
                ))}
            </div>

            {many && (
                <>
                    {index > 0 && (
                        <button type="button" aria-label="Anterior" onClick={() => goTo(index - 1)} className={cn(ARROW, 'left-2 hidden md:flex')}>
                            <ChevronLeftIcon className="size-5" />
                        </button>
                    )}
                    {index < items.length - 1 && (
                        <button type="button" aria-label="Siguiente" onClick={() => goTo(index + 1)} className={cn(ARROW, 'right-2 hidden md:flex')}>
                            <ChevronRightIcon className="size-5" />
                        </button>
                    )}
                    <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium tabular-nums text-white">
                        {index + 1}/{items.length}
                    </span>
                </>
            )}

            {zoomed && <Lightbox items={items} index={index} onIndexChange={setIndex} label={label} onClose={() => setZoomed(false)} />}
        </div>
    );
}
