import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Dialog } from 'radix-ui';
import { ChevronRightIcon, TypeIcon, XIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar } from '@/components/ui/Avatar';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Spinner } from '@/components/ui/Spinner';
import type { Story, TextOverlay } from '@/hooks/useStories';
import { api } from '@/lib/api';
import { mediaKind, uploadMedia, type UploadedMedia } from '@/lib/upload';
import { OverlayText, StoryStage } from './StoryStage';
import { StoryTextEditor } from './StoryTextEditor';

const MAX_OVERLAYS = 5;
const DRAG_THRESHOLD_PX = 5;
const clamp = (n: number) => Math.min(Math.max(n, 5), 95);

interface StoryEditorProps {
    file: File;
    previewUrl: string;
    onDiscard: () => void;
    onPublished: (story: Story) => void;
}

export function StoryEditor({ file, previewUrl, onDiscard, onPublished }: StoryEditorProps) {
    const { session, profile } = useAuth();
    const stageRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef<{ id: string; startX: number; startY: number; x: number; y: number; moved: boolean } | null>(null);
    // Si publicar falla después de subir, el reintento no vuelve a subir el archivo
    const uploadedRef = useRef<UploadedMedia | null>(null);
    const [overlays, setOverlays] = useState<TextOverlay[]>([]);
    const [editing, setEditing] = useState<TextOverlay | 'new' | null>(null);
    const [progress, setProgress] = useState<number | null>(null);
    const [error, setError] = useState('');
    const [confirming, setConfirming] = useState(false);
    const publishing = progress !== null;

    const move = (id: string, x: number, y: number) =>
        setOverlays(prev => prev.map(o => o.id === id ? { ...o, x: clamp(x), y: clamp(y) } : o));

    const startDrag = (e: PointerEvent<HTMLButtonElement>, overlay: TextOverlay) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = { id: overlay.id, startX: e.clientX, startY: e.clientY, x: overlay.x, y: overlay.y, moved: false };
    };

    const drag = (e: PointerEvent<HTMLButtonElement>) => {
        const current = dragRef.current;
        const stage = stageRef.current?.getBoundingClientRect();
        if (!current || !stage) return;
        const dx = e.clientX - current.startX;
        const dy = e.clientY - current.startY;
        if (!current.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
        current.moved = true;
        move(current.id, current.x + (dx / stage.width) * 100, current.y + (dy / stage.height) * 100);
    };

    const nudge = (e: KeyboardEvent, overlay: TextOverlay) => {
        const step = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
        if (!step) return;
        e.preventDefault();
        move(overlay.id, overlay.x + step[0], overlay.y + step[1]);
    };

    // Vaciar el texto lo quita
    const finishText = (value: Pick<TextOverlay, 'text' | 'color' | 'mentions'>) => {
        setOverlays(prev => {
            if (editing === 'new') return value.text ? [...prev, { ...value, id: crypto.randomUUID(), x: 50, y: 50 }] : prev;
            if (!value.text) return prev.filter(o => o.id !== editing?.id);
            return prev.map(o => o.id === editing?.id ? { ...o, ...value } : o);
        });
        setEditing(null);
    };

    const publish = async () => {
        if (!session?.access_token) return;
        setProgress(0);
        setError('');
        try {
            uploadedRef.current ??= await uploadMedia(file, { token: session.access_token, folder: 'stories', onProgress: setProgress });
            const { story } = await api<{ story: Story }>('/stories', {
                method: 'POST',
                token: session.access_token,
                body: JSON.stringify({ media_key: uploadedRef.current.key, media_type: uploadedRef.current.type, text_overlays: overlays }),
            });
            onPublished(story);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo publicar tu historia');
            setProgress(null);
        }
    };

    const requestClose = () => {
        if (publishing) return;
        if (editing) setEditing(null);
        else if (overlays.length > 0) setConfirming(true);
        else onDiscard();
    };

    return (
        <Dialog.Root open onOpenChange={open => { if (!open) requestClose(); }}>
            <Dialog.Portal>
                <Dialog.Content aria-describedby={undefined} onInteractOutside={e => e.preventDefault()} className="fixed inset-0 z-[90] flex items-center justify-center bg-black outline-none">
                    <Dialog.Title className="sr-only">Nueva historia</Dialog.Title>
                    <StoryStage ref={stageRef}>
                        {mediaKind(file) === 'image'
                            ? <img src={previewUrl} alt="Vista previa de tu historia" draggable={false} className="absolute inset-0 size-full object-contain" />
                            : <video src={previewUrl} aria-label="Vista previa de tu historia" autoPlay muted loop playsInline className="absolute inset-0 size-full object-contain" />}

                        {/* Tocar la foto también agrega texto */}
                        {overlays.length < MAX_OVERLAYS && !publishing && <div aria-hidden="true" className="absolute inset-0" onClick={() => setEditing('new')} />}

                        {overlays.map(overlay => (
                            <button
                                key={overlay.id}
                                type="button"
                                disabled={publishing}
                                aria-label={`Texto: ${overlay.text}. Enter para editar, flechas para mover.`}
                                onPointerDown={e => startDrag(e, overlay)}
                                onPointerMove={drag}
                                onPointerUp={() => { setTimeout(() => { dragRef.current = null; }); }}
                                onPointerCancel={() => { dragRef.current = null; }}
                                onClick={() => { if (!dragRef.current?.moved) setEditing(overlay); }}
                                onKeyDown={e => nudge(e, overlay)}
                                className="absolute w-max max-w-[85%] -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none active:cursor-grabbing"
                                style={{ left: `${overlay.x}%`, top: `${overlay.y}%` }}
                            >
                                <OverlayText overlay={overlay} />
                            </button>
                        ))}

                        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
                            <button type="button" onClick={requestClose} disabled={publishing} aria-label="Cerrar" className="flex size-10 items-center justify-center rounded-full bg-black/60 disabled:opacity-50">
                                <XIcon className="size-5" />
                            </button>
                            {overlays.length < MAX_OVERLAYS && (
                                <button type="button" onClick={() => setEditing('new')} disabled={publishing} aria-label="Agregar texto" className="flex size-10 items-center justify-center rounded-full bg-black/60 disabled:opacity-50">
                                    <TypeIcon className="size-5" />
                                </button>
                            )}
                        </div>

                        <div className="absolute inset-x-0 bottom-0 space-y-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                            {error && <p role="alert" className="rounded-lg bg-destructive px-3 py-2 text-center text-sm text-destructive-foreground">{error}</p>}
                            <button type="button" onClick={publish} disabled={publishing} className="flex h-14 w-full items-center gap-3 rounded-full bg-white pl-2 pr-4 text-left text-black disabled:opacity-80">
                                <Avatar name={profile?.full_name} url={profile?.avatar_url} />
                                <span className="min-w-0 flex-1 leading-tight">
                                    <span className="block font-semibold">{publishing ? (progress < 100 ? `Subiendo ${progress}%` : 'Publicando') : 'Tu historia'}</span>
                                    <span className="block text-sm text-black/70">La ven tus amigos por 24 horas</span>
                                </span>
                                {publishing ? <Spinner label="Publicando" /> : <ChevronRightIcon className="size-5" aria-hidden="true" />}
                            </button>
                        </div>

                        {editing && <StoryTextEditor initial={editing === 'new' ? null : editing} onDone={finishText} />}
                    </StoryStage>
                    <ConfirmDialog open={confirming} onOpenChange={setConfirming} title="¿Descartar esta historia?" confirmLabel="Descartar" onConfirm={onDiscard}>
                        Perderás la foto o el video y el texto que agregaste.
                    </ConfirmDialog>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
