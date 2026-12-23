import { useEffect, useRef, useState } from 'react';
import { PlayIcon, Volume2Icon, VolumeXIcon } from 'lucide-react';
import { useDoubleTap } from '@/hooks/useDoubleTap';
import { useInView } from '@/hooks/useInView';
import { playVideo, releaseVideo, setMuted, useMuted } from '@/lib/video';
import { cn } from '@/lib/utils';

/** Más angosto que esto se considera vertical y llena su espacio. */
const PORTRAIT = 0.75;
/** Lo más alto que ocupa en el feed: 4:5. */
const TALLEST = 0.8;

interface ClipProps {
    src: string;
    label: string;
    className?: string;
    /** Toma el alto del video en vez del de su contenedor. */
    natural?: boolean;
    /** Pantalla completa, con barra de avance. */
    fullscreen?: boolean;
    /** Qué hace un toque. Sin esto, pausa y reanuda. */
    onOpen?: () => void;
    onDoubleTap: () => void;
}

/** Video que se reproduce solo mientras se ve. Un toque lo pausa o lo abre y dos toques dan me gusta. */
export function Clip({ src, label, className, natural, fullscreen, onOpen, onDoubleTap }: ClipProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [containerRef, inView] = useInView<HTMLDivElement>({ threshold: 0.6 });
    const muted = useMuted();
    const [playing, setPlaying] = useState(false);
    const [ratio, setRatio] = useState(TALLEST);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const video = videoRef.current;
        if (!video || !inView) return;
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) playVideo(video);
        return () => releaseVideo(video);
    }, [inView]);

    const togglePlay = () => {
        const video = videoRef.current;
        if (!video) return;
        if (video.paused) playVideo(video);
        else video.pause();
    };
    const onTap = useDoubleTap(onOpen ?? togglePlay, onDoubleTap);

    return (
        <div ref={containerRef} className={cn('relative bg-black', className)} style={natural ? { aspectRatio: Math.max(ratio, TALLEST) } : undefined}>
            <video
                ref={videoRef}
                src={src}
                muted={muted}
                loop
                playsInline
                preload="metadata"
                className={cn('size-full', ratio < PORTRAIT ? 'object-cover' : 'object-contain')}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onLoadedMetadata={e => setRatio(e.currentTarget.videoWidth / e.currentTarget.videoHeight)}
                onTimeUpdate={e => { if (fullscreen) setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1)); }}
            />
            <button type="button" onClick={onTap} aria-label={onOpen ? `Abrir ${label}` : `${playing ? 'Pausar' : 'Reproducir'} ${label}`} className="absolute inset-0 flex touch-manipulation items-center justify-center">
                {!playing && <span className="flex size-16 items-center justify-center rounded-full bg-black/60 text-white"><PlayIcon className="ml-1 size-7 fill-current" aria-hidden="true" /></span>}
            </button>
            <button
                type="button"
                onClick={() => setMuted(!muted)}
                aria-label={muted ? 'Activar sonido' : 'Silenciar'}
                className={cn('absolute right-3 z-10 flex size-9 items-center justify-center rounded-full bg-black/60 text-white', fullscreen ? 'top-[max(0.75rem,env(safe-area-inset-top))]' : 'bottom-3')}
            >
                {muted ? <VolumeXIcon className="size-4" /> : <Volume2Icon className="size-4" />}
            </button>
            {fullscreen && (
                <input
                    type="range"
                    min={0}
                    max={1000}
                    value={Math.round(progress * 1000)}
                    onChange={e => { const video = videoRef.current; if (video?.duration) video.currentTime = (Number(e.target.value) / 1000) * video.duration; }}
                    aria-label="Avance del video"
                    className="absolute inset-x-0 bottom-0 z-20 h-1 w-full cursor-pointer accent-white"
                />
            )}
        </div>
    );
}
