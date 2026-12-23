import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { Dialog } from 'radix-ui';
import { ChevronLeftIcon, ChevronRightIcon, EyeIcon, HeartIcon, SendIcon, Trash2Icon, Volume2Icon, VolumeXIcon, XIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Avatar } from '@/components/ui/Avatar';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Spinner } from '@/components/ui/Spinner';
import type { Story, StoryGroup } from '@/hooks/useStories';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/time';
import { cn } from '@/lib/utils';
import { OverlayText, StoryStage } from './StoryStage';
import { StoryViewersSheet } from './StoryViewersSheet';

const IMAGE_MS = 6000;
const HOLD_MS = 200;
const SWIPE_PX = 60;
const ICON_BUTTON = 'flex size-10 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/15 disabled:opacity-50';

interface StoryViewerProps {
    groups: StoryGroup[];
    startUserId: string;
    onClose: () => void;
    onViewed: (storyId: string) => void;
    onChange: (storyId: string, changes: Partial<Story>) => void;
    onDeleted: (storyId: string) => void;
}

export function StoryViewer({ groups, startUserId, onClose, onViewed, onChange, onDeleted }: StoryViewerProps) {
    const { session } = useAuth();
    const toast = useToast();
    const token = session?.access_token;

    // Empieza en la primera sin ver
    const [position, setPosition] = useState(() => {
        const group = Math.max(groups.findIndex(g => g.user_id === startUserId), 0);
        return { group, story: Math.max(groups[group]?.stories.findIndex(s => !s.viewed) ?? 0, 0) };
    });
    const group = groups[position.group];
    const story = group?.stories[position.story];

    const [loadedId, setLoadedId] = useState('');
    const [failedId, setFailedId] = useState('');
    const [muted, setMuted] = useState(false);
    const [holding, setHolding] = useState(false);
    const [typing, setTyping] = useState(false);
    const [panel, setPanel] = useState<'viewers' | 'delete' | null>(null);
    const [reply, setReply] = useState('');
    const [busy, setBusy] = useState(false);

    const videoRef = useRef<HTMLVideoElement>(null);
    const barRef = useRef<HTMLDivElement>(null);
    const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const heldRef = useRef(false);
    const pressRef = useRef({ x: 0, y: 0 });
    const elapsedRef = useRef(0);

    const loaded = loadedId === story?.id;
    const failed = failedId === story?.id;
    const paused = holding || typing || busy || panel !== null || reply.trim().length > 0;

    const go = useCallback((step: 1 | -1) => {
        elapsedRef.current = 0;
        setReply('');
        const storyIndex = position.story + step;
        if (storyIndex >= 0 && storyIndex < (group?.stories.length ?? 0)) return setPosition({ ...position, story: storyIndex });
        const nextGroup = groups[position.group + step];
        if (nextGroup) return setPosition({ group: position.group + step, story: step === 1 ? 0 : nextGroup.stories.length - 1 });
        if (step === 1) onClose();
    }, [position, group, groups, onClose]);

    const goRef = useRef(go);
    useEffect(() => { goRef.current = go; }, [go]);

    // Cuenta como vista cuando de verdad se alcanzó a mostrar
    useEffect(() => {
        if (story && loaded && !story.viewed) onViewed(story.id);
    }, [story, loaded, onViewed]);

    const setBar = (ratio: number) => { if (barRef.current) barRef.current.style.width = `${Math.min(ratio, 1) * 100}%`; };

    useEffect(() => {
        if (story?.media_type !== 'image' || !loaded || paused) return;
        let frame = 0;
        let last = performance.now();
        const tick = (now: number) => {
            elapsedRef.current += now - last;
            last = now;
            setBar(elapsedRef.current / IMAGE_MS);
            if (elapsedRef.current >= IMAGE_MS) goRef.current(1);
            else frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [story?.id, story?.media_type, loaded, paused]);

    useEffect(() => {
        const video = videoRef.current;
        if (!video || !loaded) return;
        if (paused) return video.pause();
        // El navegador puede negar el sonido: se reproduce en silencio y queda el botón
        video.play().catch((e: DOMException) => { if (e.name === 'NotAllowedError') setMuted(true); });
    }, [story?.id, loaded, paused, muted]);

    // La siguiente foto se adelanta para que no aparezca en negro
    const next = group?.stories[position.story + 1] ?? groups[position.group + 1]?.stories[0];
    useEffect(() => {
        if (next?.media_type === 'image') new Image().src = next.media_url;
    }, [next?.media_type, next?.media_url]);

    if (!group || !story) return null;
    const firstName = group.user.full_name.split(' ')[0];

    const goToPerson = (step: 1 | -1) => {
        elapsedRef.current = 0;
        setReply('');
        if (groups[position.group + step]) setPosition({ group: position.group + step, story: 0 });
        else if (step === 1) onClose();
    };

    const press = (e: PointerEvent<HTMLDivElement>) => {
        heldRef.current = false;
        pressRef.current = { x: e.clientX, y: e.clientY };
        holdTimer.current = setTimeout(() => { heldRef.current = true; setHolding(true); }, HOLD_MS);
    };
    const release = () => {
        clearTimeout(holdTimer.current);
        setHolding(false);
    };
    const tap = (e: PointerEvent<HTMLDivElement>) => {
        release();
        // Deslizar hacia abajo cierra; hacia los lados cambia de persona
        const dx = e.clientX - pressRef.current.x;
        const dy = e.clientY - pressRef.current.y;
        if (dy > SWIPE_PX && dy > Math.abs(dx)) return onClose();
        if (Math.abs(dx) > SWIPE_PX) return goToPerson(dx < 0 ? 1 : -1);
        if (heldRef.current) return;
        const { left, width } = e.currentTarget.getBoundingClientRect();
        go(e.clientX - left < width / 3 ? -1 : 1);
    };

    const react = async () => {
        const reacted = !story.reacted;
        onChange(story.id, { reacted });
        try {
            await api(`/stories/${story.id}/react`, { method: 'POST', token, body: JSON.stringify({ reacted }) });
        } catch {
            onChange(story.id, { reacted: !reacted });
            toast.error('No se pudo guardar tu reacción');
        }
    };

    const sendReply = async (e: FormEvent) => {
        e.preventDefault();
        const text = reply.trim();
        if (!text || busy) return;
        setBusy(true);
        try {
            await api('/messages', { method: 'POST', token, body: JSON.stringify({ receiver_id: group.user_id, content: `En respuesta a tu historia:\n${text}` }) });
            setReply('');
            (document.activeElement as HTMLElement | null)?.blur();
            toast.success('Respuesta enviada');
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'No se pudo enviar la respuesta');
        } finally {
            setBusy(false);
        }
    };

    const remove = async () => {
        setBusy(true);
        try {
            await api(`/stories/${story.id}`, { method: 'DELETE', token });
            setPanel(null);
            elapsedRef.current = 0;
            if (group.stories.length === 1) onClose();
            else setPosition({ ...position, story: Math.min(position.story, group.stories.length - 2) });
            onDeleted(story.id);
            toast.success('Historia eliminada');
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'No se pudo eliminar la historia');
        } finally {
            setBusy(false);
        }
    };

    const mediaProps = {
        src: story.media_url,
        onError: () => setFailedId(story.id),
        className: 'absolute inset-0 size-full object-contain',
    };

    return (
        <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
            <Dialog.Portal>
                <Dialog.Content
                    aria-describedby={undefined}
                    onOpenAutoFocus={e => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); }}
                    onKeyDown={e => {
                        if (typing || panel) return;
                        if (e.key === 'ArrowRight') go(1);
                        if (e.key === 'ArrowLeft') go(-1);
                    }}
                    className="fixed inset-0 z-[90] flex items-center justify-center gap-4 bg-black text-white outline-none"
                >
                    <Dialog.Title className="sr-only">Historia de {group.user.full_name}</Dialog.Title>
                    <button type="button" onClick={() => go(-1)} aria-label="Historia anterior" className={cn(ICON_BUTTON, 'hidden sm:flex')}><ChevronLeftIcon className="size-6" /></button>

                    <StoryStage>
                        {story.media_type === 'image'
                            ? <img key={story.id} {...mediaProps} alt={`Historia de ${group.user.full_name}`} draggable={false} onLoad={() => setLoadedId(story.id)} />
                            : (
                                <video
                                    key={story.id}
                                    ref={videoRef}
                                    {...mediaProps}
                                    aria-label={`Historia de ${group.user.full_name}`}
                                    playsInline
                                    muted={muted}
                                    onLoadedData={() => setLoadedId(story.id)}
                                    onTimeUpdate={e => setBar(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
                                    onEnded={() => go(1)}
                                />
                            )}
                        {!loaded && !failed && <div className="absolute inset-0 flex items-center justify-center"><Spinner className="size-6" /></div>}
                        {failed && <p role="alert" className="absolute inset-0 flex items-center justify-center p-8 text-center">No se pudo cargar esta historia</p>}

                        {(story.text_overlays ?? []).map(overlay => (
                            <div key={overlay.id} className="absolute w-max max-w-[85%] -translate-x-1/2 -translate-y-1/2" style={{ left: `${overlay.x}%`, top: `${overlay.y}%` }}>
                                <OverlayText overlay={overlay} />
                            </div>
                        ))}

                        {/* Toca para avanzar o regresar, mantén presionado para pausar, desliza para cerrar o cambiar de persona */}
                        <div aria-hidden="true" className="absolute inset-0 touch-none" onPointerDown={press} onPointerUp={tap} onPointerCancel={release} onPointerLeave={release} onContextMenu={e => e.preventDefault()} />

                        <header className="pointer-events-none absolute inset-x-0 top-0 bg-black/45 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
                            <div className="flex gap-1" aria-hidden="true">
                                {group.stories.map((s, i) => (
                                    <div key={s.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/35">
                                        <div key={`${s.id}-${i === position.story}`} ref={i === position.story ? barRef : undefined} className="h-full bg-white" style={{ width: i < position.story ? '100%' : 0 }} />
                                    </div>
                                ))}
                            </div>
                            <div className="pointer-events-auto mt-2 flex items-center gap-2">
                                <Avatar name={group.user.full_name} url={group.user.avatar_url} size="sm" />
                                <p className="min-w-0 flex-1 truncate text-sm"><span className="font-semibold">{group.is_own ? 'Tu historia' : group.user.full_name}</span> <span className="text-white/80">{timeAgo(story.created_at)}</span></p>
                                {story.media_type === 'video' && (
                                    <button type="button" onClick={() => setMuted(m => !m)} aria-label={muted ? 'Activar sonido' : 'Silenciar'} className={ICON_BUTTON}>{muted ? <VolumeXIcon className="size-5" /> : <Volume2Icon className="size-5" />}</button>
                                )}
                                <Dialog.Close aria-label="Cerrar" className={ICON_BUTTON}><XIcon className="size-5" /></Dialog.Close>
                            </div>
                        </header>

                        <footer className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-black/45 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                            {group.is_own ? (
                                <>
                                    <button type="button" onClick={() => setPanel('viewers')} className="flex h-10 flex-1 items-center gap-2 rounded-full px-3 text-sm font-medium hover:bg-white/15"><EyeIcon className="size-5" aria-hidden="true" /> Quién la vio</button>
                                    <button type="button" onClick={() => setPanel('delete')} aria-label="Eliminar historia" className={ICON_BUTTON}><Trash2Icon className="size-5" /></button>
                                </>
                            ) : (
                                <>
                                    <form onSubmit={sendReply} className="flex min-w-0 flex-1 items-center rounded-full border border-white/60 pl-4 pr-1 focus-within:border-white">
                                        <input value={reply} onChange={e => setReply(e.target.value)} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} maxLength={1000} placeholder={`Responder a ${firstName}`} aria-label={`Responder a ${firstName}`} className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-white/80 md:text-sm" />
                                        {reply.trim() && <button type="submit" disabled={busy} aria-label="Enviar respuesta" className="flex size-8 items-center justify-center rounded-full bg-white text-black">{busy ? <Spinner /> : <SendIcon className="size-4" />}</button>}
                                    </form>
                                    <button type="button" onClick={react} aria-pressed={story.reacted} aria-label={story.reacted ? 'Quitar me gusta' : 'Me gusta'} className={ICON_BUTTON}>
                                        <HeartIcon className={cn('size-6', story.reacted && 'fill-like text-like')} />
                                    </button>
                                </>
                            )}
                        </footer>
                    </StoryStage>

                    <button type="button" onClick={() => go(1)} aria-label="Historia siguiente" className={cn(ICON_BUTTON, 'hidden sm:flex')}><ChevronRightIcon className="size-6" /></button>

                    {panel === 'viewers' && <StoryViewersSheet storyId={story.id} onClose={() => setPanel(null)} />}
                    <ConfirmDialog open={panel === 'delete'} onOpenChange={open => { if (!open) setPanel(null); }} title="¿Eliminar esta historia?" confirmLabel="Eliminar" onConfirm={remove} busy={busy}>
                        Dejará de verse de inmediato. No se puede deshacer.
                    </ConfirmDialog>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
