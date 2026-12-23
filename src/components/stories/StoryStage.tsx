import type { ReactNode, Ref } from 'react';
import type { TextMention, TextOverlay } from '@/hooks/useStories';
import { cn } from '@/lib/utils';

/**
 * Lienzo 9:16. Editor y visor comparten la misma proporción y el texto se mide
 * contra su ancho, así cada texto cae en el mismo lugar en cualquier pantalla.
 */
export function StoryStage({ ref, className, children }: { ref?: Ref<HTMLDivElement>; className?: string; children: ReactNode }) {
    return (
        <div
            ref={ref}
            className={cn('@container relative aspect-[9/16] w-[min(100vw,calc(100dvh*9/16))] select-none overflow-hidden bg-black text-white sm:w-[min(100vw,calc((100dvh-3rem)*9/16))] sm:rounded-xl', className)}
        >
            {children}
        </div>
    );
}

export function OverlayText({ overlay }: { overlay: Pick<TextOverlay, 'text' | 'color' | 'mentions'> }) {
    const dark = overlay.color.toLowerCase() === '#000000';
    return (
        <span
            className={cn('block whitespace-pre-wrap break-words rounded-lg px-[2.5cqw] py-[1cqw] text-center text-[5.5cqw] font-bold leading-snug', dark ? 'bg-white/85' : 'bg-black/50')}
            style={{ color: overlay.color }}
        >
            {splitMentions(overlay.text, overlay.mentions).map((part, i) => part.mention
                ? <span key={i} className="underline underline-offset-4">{part.text}</span>
                : part.text)}
        </span>
    );
}

function splitMentions(text: string, mentions: TextMention[]): { text: string; mention: boolean }[] {
    // Los nombres más largos primero, para que «@Ana Lucía» no se corte en «@Ana»
    const tags = mentions.map(m => `@${m.displayName}`).sort((a, b) => b.length - a.length);
    if (tags.length === 0) return [{ text, mention: false }];
    const pattern = new RegExp(`(${tags.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
    return text.split(pattern).filter(Boolean).map(part => ({ text: part, mention: tags.includes(part) }));
}
