import { useEffect, useRef } from 'react';
import { useInView } from '@/hooks/useInView';

/** Se reproduce sin sonido al verse en pantalla y se pausa al salir. */
export function FeedVideo({ src, className }: { src: string; className?: string }) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [containerRef, inView] = useInView<HTMLDivElement>({ threshold: 0.6 });

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (inView && !reduceMotion) video.play().catch(() => { /* el navegador no permitió reproducir */ });
        else video.pause();
    }, [inView]);

    return (
        <div ref={containerRef} className={className}>
            <video ref={videoRef} src={src} className="size-full bg-black object-contain" controls muted loop playsInline preload="metadata" />
        </div>
    );
}
