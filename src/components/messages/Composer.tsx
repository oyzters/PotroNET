import { lazy, Suspense, useRef, useState, type KeyboardEvent } from 'react';
import { ImageIcon, SendIcon, SmileIcon, XIcon } from 'lucide-react';
import { Popover } from 'radix-ui';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/Spinner';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { ACCEPTED_MIME, validateMedia } from '@/lib/upload';

const EmojiPicker = lazy(() => import('emoji-picker-react'));
const MAX_LENGTH = 1000;

interface ComposerProps {
    replyingTo: { author: string; preview: string } | null;
    onCancelReply: () => void;
    onTyping: () => void;
    onSend: (message: { text?: string; file?: File }) => void;
}

export function Composer({ replyingTo, onCancelReply, onTyping, onSend }: ComposerProps) {
    const { theme } = useTheme();
    const toast = useToast();
    const [text, setText] = useState('');
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    const submit = () => {
        if (!text.trim()) return;
        onSend({ text: text.trim() });
        setText('');
        inputRef.current?.focus();
    };

    const onKeyDown = (e: KeyboardEvent) => {
        // En el celular Enter hace un renglón nuevo; se envía con el botón
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(pointer: fine)').matches) {
            e.preventDefault();
            submit();
        }
    };

    return (
        <form
            onSubmit={e => { e.preventDefault(); submit(); }}
            className="shrink-0 border-t bg-background px-2 pt-2"
            style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
        >
            {replyingTo && (
                <div className="mb-2 flex items-center gap-2 border-l-[3px] border-primary bg-tint py-1 pl-3 text-sm">
                    <p className="min-w-0 flex-1">
                        <span className="block font-semibold">Respondes a {replyingTo.author}</span>
                        <span className="block truncate">{replyingTo.preview}</span>
                    </p>
                    <Button type="button" variant="ghost" size="icon-lg" onClick={onCancelReply} aria-label="Cancelar respuesta"><XIcon /></Button>
                </div>
            )}
            <div className="flex items-end gap-1">
                <input
                    ref={fileRef}
                    type="file"
                    accept={ACCEPTED_MIME.join(',')}
                    className="hidden"
                    onChange={e => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        const problem = validateMedia(file);
                        if (problem) toast.error(problem);
                        else onSend({ file });
                    }}
                />
                <Button type="button" variant="ghost" size="icon" className="size-11 text-primary" onClick={() => fileRef.current?.click()} aria-label="Enviar foto o video"><ImageIcon className="size-5" /></Button>
                <Popover.Root>
                    <Popover.Trigger asChild>
                        <Button type="button" variant="ghost" size="icon" className="size-11 text-primary pointer-coarse:hidden" aria-label="Elegir emoji"><SmileIcon className="size-5" /></Button>
                    </Popover.Trigger>
                    <Popover.Portal>
                        <Popover.Content side="top" align="start" sideOffset={8} className="z-50 rounded-lg border bg-popover shadow-overlay">
                            <Suspense fallback={<div className="flex h-96 w-80 items-center justify-center"><Spinner className="size-6" /></div>}>
                                <EmojiPicker theme={theme as never} height={400} width={320} previewConfig={{ showPreview: false }} searchPlaceholder="Buscar" onEmojiClick={({ emoji }) => setText(t => (t + emoji).slice(0, MAX_LENGTH))} />
                            </Suspense>
                        </Popover.Content>
                    </Popover.Portal>
                </Popover.Root>
                <textarea
                    ref={inputRef}
                    value={text}
                    rows={1}
                    maxLength={MAX_LENGTH}
                    onChange={e => { setText(e.target.value); if (e.target.value) onTyping(); }}
                    onKeyDown={onKeyDown}
                    placeholder="Mensaje"
                    aria-label="Escribe un mensaje"
                    className="field-sizing-content max-h-36 min-h-11 min-w-0 flex-1 resize-none rounded-2xl border border-input bg-background px-4 py-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
                <Button type="submit" size="icon" className="size-11" disabled={!text.trim()} aria-label="Enviar"><SendIcon className="size-5" /></Button>
            </div>
        </form>
    );
}
