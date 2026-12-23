import { useSyncExternalStore } from 'react';

/* Solo suena y se mueve un video a la vez. El último en verse manda; al quitarse, sigue el anterior. */
const stack: HTMLVideoElement[] = [];

/** El navegador puede negar el sonido: entonces se reproduce en silencio. */
function start(video: HTMLVideoElement) {
    video.play().catch((e: DOMException) => {
        if (e.name !== 'NotAllowedError' || video.muted) return;
        setMuted(true);
        video.muted = true;
        video.play().catch(() => { /* queda en pausa y se toca para reproducir */ });
    });
}

export function playVideo(video: HTMLVideoElement) {
    const current = stack.at(-1);
    if (current !== video) {
        current?.pause();
        const index = stack.indexOf(video);
        if (index >= 0) stack.splice(index, 1);
        stack.push(video);
    }
    start(video);
}

export function releaseVideo(video: HTMLVideoElement) {
    video.pause();
    const index = stack.indexOf(video);
    if (index < 0) return;
    const wasCurrent = index === stack.length - 1;
    stack.splice(index, 1);
    const previous = stack.at(-1);
    if (wasCurrent && previous) start(previous);
}

/* El sonido es uno para toda la app: al activarlo en un video, los siguientes ya suenan. */
let muted = true;
const listeners = new Set<() => void>();

export function setMuted(next: boolean) {
    muted = next;
    listeners.forEach(listener => listener());
}

export function useMuted(): boolean {
    return useSyncExternalStore(
        listener => { listeners.add(listener); return () => listeners.delete(listener); },
        () => muted,
    );
}
