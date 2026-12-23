import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CirclePlusIcon, ImageIcon, PenLineIcon, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { CreatePost } from '@/components/feed/CreatePost';
import { StoryEditor } from '@/components/stories/StoryEditor';
import { Sheet } from '@/components/ui/Sheet';
import type { Story } from '@/hooks/useStories';
import { ACCEPTED_MIME, validateMedia } from '@/lib/upload';
import type { Publication } from '@/types/feed';

const CREATED_EVENT = 'potronet:publication-created';
const REMOVED_EVENT = 'potronet:publication-removed';
const STORY_CREATED_EVENT = 'potronet:story-created';

interface ComposerValue {
    /** Menú para elegir qué crear. */
    openComposer: () => void;
    /** Abre la galería y, al elegir, el editor de historias. */
    openStory: () => void;
}

const ComposerContext = createContext<ComposerValue | undefined>(undefined);

/** Crear desde cualquier pantalla: publicación o historia. */
export function ComposerProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const toast = useToast();
    const [step, setStep] = useState<'menu' | 'post' | null>(null);
    const [files, setFiles] = useState<File[]>([]);
    const [busy, setBusy] = useState(false);
    const [story, setStory] = useState<{ file: File; url: string } | null>(null);
    const postInput = useRef<HTMLInputElement>(null);
    const storyInput = useRef<HTMLInputElement>(null);

    useEffect(() => () => { if (story) URL.revokeObjectURL(story.url); }, [story]);

    const openComposer = useCallback(() => setStep('menu'), []);
    const openStory = useCallback(() => storyInput.current?.click(), []);
    const value = useMemo(() => ({ openComposer, openStory }), [openComposer, openStory]);

    const compose = (picked: File[]) => { setFiles(picked); setStep('post'); };
    const pickStory = (file?: File) => {
        if (!file) return;
        const problem = validateMedia(file);
        if (problem) return toast.error(problem);
        setStep(null);
        setStory({ file, url: URL.createObjectURL(file) });
    };

    return (
        <ComposerContext.Provider value={value}>
            {children}
            {user && (
                <>
                    {/* Viven fuera de la hoja: así la galería abre directo desde cualquier botón */}
                    <input ref={postInput} type="file" multiple accept={ACCEPTED_MIME.join(',')} aria-label="Fotos o videos para publicar" className="hidden" onChange={e => { const picked = [...(e.target.files ?? [])]; e.target.value = ''; if (picked.length > 0) compose(picked); }} />
                    <input ref={storyInput} type="file" accept={ACCEPTED_MIME.join(',')} aria-label="Foto o video para tu historia" className="hidden" onChange={e => { const file = e.target.files?.[0]; pickStory(file); e.target.value = ''; }} />

                    <Sheet open={step === 'menu'} onOpenChange={open => setStep(open ? 'menu' : null)} title="Crear" size="sm">
                        <div className="p-2">
                            <CreateOption icon={ImageIcon} title="Publicación" detail="Fotos o videos de tu galería" onClick={() => postInput.current?.click()} />
                            <CreateOption icon={CirclePlusIcon} title="Historia" detail="La ven tus amigos durante 24 horas" onClick={openStory} />
                            <CreateOption icon={PenLineIcon} title="Texto" detail="Una pregunta, un aviso, una idea" onClick={() => compose([])} />
                        </div>
                    </Sheet>
                    <Sheet open={step === 'post'} onOpenChange={open => setStep(open ? 'post' : null)} title="Nueva publicación" busy={busy}>
                        <div className="p-4">
                            <CreatePost
                                autoFocus
                                initialFiles={files}
                                onBusyChange={setBusy}
                                onCreated={() => { setStep(null); toast.success('Publicación compartida'); }}
                            />
                        </div>
                    </Sheet>
                    {story && (
                        <StoryEditor
                            file={story.file}
                            previewUrl={story.url}
                            onDiscard={() => setStory(null)}
                            onPublished={created => {
                                window.dispatchEvent(new CustomEvent<Story>(STORY_CREATED_EVENT, { detail: created }));
                                setStory(null);
                                toast.success('Historia compartida');
                            }}
                        />
                    )}
                </>
            )}
        </ComposerContext.Provider>
    );
}

function CreateOption({ icon: Icon, title, detail, onClick }: { icon: LucideIcon; title: string; detail: string; onClick: () => void }) {
    return (
        <button type="button" onClick={onClick} className="flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-accent active:bg-accent">
            <span className="flex size-11 shrink-0 items-center justify-center corner-cut bg-tint text-primary"><Icon className="size-5" aria-hidden="true" /></span>
            <span>
                <span className="block font-semibold">{title}</span>
                <span className="block text-sm text-muted-foreground">{detail}</span>
            </span>
        </button>
    );
}

export function useComposer() {
    const context = useContext(ComposerContext);
    if (!context) throw new Error('useComposer must be used within ComposerProvider');
    return context;
}

function useAppEvent<T>(name: string, handler: (detail: T) => void) {
    useEffect(() => {
        const listener = (e: Event) => handler((e as CustomEvent<T>).detail);
        window.addEventListener(name, listener);
        return () => window.removeEventListener(name, listener);
    }, [name, handler]);
}

export function announcePublication(publication: Publication) {
    window.dispatchEvent(new CustomEvent<Publication>(CREATED_EVENT, { detail: publication }));
}

export function announceRemoval(publicationId: string) {
    window.dispatchEvent(new CustomEvent<string>(REMOVED_EVENT, { detail: publicationId }));
}

/** Avisa a las listas abiertas que hay una publicación nueva. */
export const useOnPublicationCreated = (handler: (publication: Publication) => void) => useAppEvent(CREATED_EVENT, handler);
/** Avisa a las listas abiertas que una publicación ya no existe. */
export const useOnPublicationRemoved = (handler: (publicationId: string) => void) => useAppEvent(REMOVED_EVENT, handler);
export const useOnStoryCreated = (handler: (story: Story) => void) => useAppEvent(STORY_CREATED_EVENT, handler);
