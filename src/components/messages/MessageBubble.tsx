import { useRef, useState, type TouchEvent } from 'react';
import { ReplyIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { clockTime } from '@/lib/time';
import { cn } from '@/lib/utils';
import type { Message } from '@/types/messages';

const SWIPE_TO_REPLY = 56;
const LINK = /(https?:\/\/[^\s]+)/g;

interface MessageBubbleProps {
    message: Message;
    mine: boolean;
    /** Último de una tanda seguida de la misma persona: lleva la esquina cortada y la hora. */
    last: boolean;
    replyAuthor: string;
    /** Último mío que ya vieron. */
    seen: boolean;
    onReply: () => void;
    onRetry: () => void;
    onDiscard: () => void;
    onOpenImage: (url: string) => void;
}

export function MessageBubble({ message, mine, last, replyAuthor, seen, onReply, onRetry, onDiscard, onOpenImage }: MessageBubbleProps) {
    const { media, reply, pending } = message;
    const [offset, setOffset] = useState(0);
    const start = useRef<{ x: number; y: number } | null>(null);

    const onTouchMove = (e: TouchEvent) => {
        if (!start.current) return;
        const dx = e.touches[0].clientX - start.current.x;
        const dy = Math.abs(e.touches[0].clientY - start.current.y);
        // Más vertical que horizontal: se está desplazando la conversación
        if (offset === 0 && dy > Math.abs(dx)) start.current = null;
        else setOffset(Math.min(Math.max(dx - 12, 0), SWIPE_TO_REPLY + 16));
    };
    const endSwipe = () => {
        if (offset >= SWIPE_TO_REPLY) onReply();
        start.current = null;
        setOffset(0);
    };

    return (
        <div className={cn('flex flex-col', mine ? 'items-end' : 'items-start', last ? 'mb-3' : 'mb-0.5')}>
            <div
                className={cn('group flex max-w-[85%] items-center gap-1 md:max-w-[75%]', mine && 'flex-row-reverse')}
                onTouchStart={e => { if (!pending) start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
                onTouchMove={onTouchMove}
                onTouchEnd={endSwipe}
                onTouchCancel={endSwipe}
                style={offset ? { transform: `translateX(${offset}px)` } : undefined}
            >
                <div
                    className={cn(
                        'min-w-0 overflow-hidden rounded-2xl',
                        mine ? 'bg-primary text-primary-foreground' : 'bg-secondary',
                        last && (mine ? 'rounded-br-[12px] [corner-bottom-right-shape:bevel]' : 'rounded-bl-[12px] [corner-bottom-left-shape:bevel]'),
                        pending === 'sending' && 'opacity-60',
                    )}
                >
                    {reply && (
                        <p className={cn('mx-2 mt-2 border-l-[3px] px-2 py-0.5 text-sm', mine ? 'border-primary-foreground/60' : 'border-primary')}>
                            <span className="block font-semibold">{replyAuthor}</span>
                            <span className="line-clamp-2 [overflow-wrap:anywhere]">{reply.preview}</span>
                        </p>
                    )}
                    {media?.type === 'image' && (
                        <button type="button" onClick={() => onOpenImage(media.url)} aria-label="Ver la foto completa" className="block">
                            <img src={media.url} alt="Foto" className="max-h-80 min-h-24 min-w-24 max-w-full object-cover" />
                        </button>
                    )}
                    {media?.type === 'video' && <video src={media.url} controls playsInline preload="metadata" className="max-h-80 max-w-full" />}
                    {!media && (
                        <p className="whitespace-pre-wrap px-3.5 py-2 [overflow-wrap:anywhere]">
                            {message.content.split(LINK).map((part, i) => i % 2
                                ? <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2">{part}</a>
                                : part)}
                        </p>
                    )}
                </div>
                {!pending && (
                    <Button variant="ghost" size="icon-sm" onClick={onReply} aria-label="Responder a este mensaje" className="text-muted-foreground opacity-0 focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:sr-only">
                        <ReplyIcon />
                    </Button>
                )}
            </div>
            {pending === 'failed' ? (
                <p className="mt-1 text-sm text-destructive">
                    No se envió. <button type="button" onClick={onRetry} className="font-semibold underline">Reintentar</button> o{' '}
                    <button type="button" onClick={onDiscard} className="font-semibold underline">descartar</button>
                </p>
            ) : last && (
                <p className="mt-1 px-1 text-xs text-muted-foreground">
                    {pending ? 'Enviando' : clockTime(message.created_at)}{seen && ' · Visto'}
                </p>
            )}
        </div>
    );
}
