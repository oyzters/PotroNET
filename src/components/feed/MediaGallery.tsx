import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Lightbox } from '@/components/ui/Lightbox';
import { useDoubleTap } from '@/hooks/useDoubleTap';
import { useOverlayState } from '@/lib/overlay';
import { cn } from '@/lib/utils';
import type { PublicationMedia } from '@/types/feed';
import { Clip } from './Clip';

const ARROW = 'absolute top-1/2 z-10 size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80';

interface MediaGalleryProps {
    items: PublicationMedia[];
    authorName: string;
    publicationId: string;
    /** Doble toque. */
    onLike: () => void;
}

/** Fotos y videos de borde a borde. Un toque amplía la foto o abre el video en Reels. */
export function MediaGallery({ items, authorName, publicationId, onLike }: MediaGalleryProps) {
    const trackRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const overlay = useOverlayState();
    const [index, setIndex] = useState(0);
    const [zoomed, setZoomed] = useState(false);
    const onPhotoTap = useDoubleTap(() => setZoomed(true), onLike);
    const many = items.length > 1;

    const goTo = (next: number) => {
        const track = trackRef.current;
        track?.scrollTo({ left: next * track.clientWidth, behavior: 'smooth' });
    };
    const label = (i: number) => `Foto ${many ? `${i + 1} de ${items.length} ` : ''}de ${authorName}`;

    return (
        <div className="@container relative bg-muted">
            <div
                ref={trackRef}
                className="scrollbar-hide flex snap-x snap-mandatory overflow-x-auto"
                onScroll={e => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
            >
                {/* Lo más alto que se muestra es 4:5; con varias, todas miden igual */}
                {items.map((item, i) => (
                    <div key={item.url} className={cn('w-full shrink-0 snap-center', many && 'aspect-[4/5]')}>
                        {item.type === 'video' ? (
                            <Clip src={item.url} label={`video de ${authorName}`} natural={!many} className={cn(many && 'h-full')} onOpen={() => navigate(`/reels?post=${publicationId}`, { state: overlay })} onDoubleTap={onLike} />
                        ) : (
                            <button type="button" onClick={onPhotoTap} aria-label={`Ampliar ${label(i).toLowerCase()}`} className="block size-full touch-manipulation">
                                <img src={item.url} alt={label(i)} loading="lazy" className={cn('w-full object-cover', many ? 'h-full' : 'max-h-[125cqw]')} />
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
                    <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium tabular-nums text-white">
                        {index + 1}/{items.length}
                    </span>
                </>
            )}

            {zoomed && <Lightbox items={items} index={index} onIndexChange={setIndex} label={label} onClose={() => setZoomed(false)} />}
        </div>
    );
}
