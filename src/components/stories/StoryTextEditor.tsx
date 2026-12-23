import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar } from '@/components/ui/Avatar';
import type { StoryUser, TextMention, TextOverlay } from '@/hooks/useStories';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

const MAX_LENGTH = 200;
const COLORS = [
    { value: '#ffffff', name: 'Blanco' },
    { value: '#000000', name: 'Negro' },
    { value: '#ffd60a', name: 'Amarillo' },
    { value: '#ff5c7a', name: 'Rosa' },
    { value: '#4ade80', name: 'Verde' },
    { value: '#60a5fa', name: 'Azul' },
    { value: '#fb923c', name: 'Naranja' },
];

const fold = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

interface StoryTextEditorProps {
    initial: TextOverlay | null;
    onDone: (value: Pick<TextOverlay, 'text' | 'color' | 'mentions'>) => void;
}

export function StoryTextEditor({ initial, onDone }: StoryTextEditorProps) {
    const { session } = useAuth();
    const [text, setText] = useState(initial?.text ?? '');
    const [color, setColor] = useState(initial?.color ?? '#ffffff');
    const [mentions, setMentions] = useState<TextMention[]>(initial?.mentions ?? []);
    const [query, setQuery] = useState<string | null>(null);
    const [friends, setFriends] = useState<StoryUser[] | null>(null);

    const change = (value: string) => {
        setText(value);
        const match = /(?:^|\s)@([^\s@]*)$/.exec(value);
        setQuery(match ? match[1] : null);
        if (match && !friends) {
            api<{ friends: StoryUser[] }>('/follows/friends', { token: session?.access_token })
                .then(data => setFriends(data.friends))
                .catch(() => setFriends([]));
        }
    };

    const mention = (friend: StoryUser) => {
        setText(text.replace(/@[^\s@]*$/, `@${friend.full_name} `));
        setMentions(prev => [...prev.filter(m => m.userId !== friend.id), { userId: friend.id, displayName: friend.full_name }]);
        setQuery(null);
    };

    const done = () => onDone({ text: text.trim(), color, mentions: mentions.filter(m => text.includes(`@${m.displayName}`)) });
    const matches = query === null ? [] : (friends ?? []).filter(f => fold(f.full_name).includes(fold(query))).slice(0, 4);

    return (
        <div className="absolute inset-0 z-20 flex flex-col items-center gap-4 bg-black/85 px-4 pt-4">
            <div className="flex w-full justify-end">
                <button type="button" onClick={done} className="h-9 rounded-full bg-white px-4 text-sm font-semibold text-black">Listo</button>
            </div>
            <textarea
                value={text}
                onChange={e => change(e.target.value)}
                autoFocus
                maxLength={MAX_LENGTH}
                rows={3}
                placeholder="Escribe algo"
                aria-label="Texto de la historia"
                className={cn('w-full resize-none rounded-lg p-3 text-center text-xl font-bold leading-snug outline-none', color === '#000000' ? 'bg-white/85 placeholder:text-black/60' : 'bg-black/50 placeholder:text-white/70')}
                style={{ color }}
            />
            <div role="radiogroup" aria-label="Color del texto" className="flex gap-1">
                {COLORS.map(({ value, name }) => (
                    <button key={value} type="button" role="radio" aria-checked={color === value} aria-label={name} onClick={() => setColor(value)} className="flex size-10 items-center justify-center">
                        <span className={cn('size-7 rounded-full border-2', color === value ? 'border-white outline-2 outline-offset-2 outline-white' : 'border-white/50')} style={{ backgroundColor: value }} />
                    </button>
                ))}
            </div>
            {query === null
                ? <p className="text-sm text-white/80">Escribe @ para mencionar a tus amigos</p>
                : matches.length > 0
                    ? (
                        <ul className="w-full overflow-hidden rounded-xl bg-popover text-popover-foreground">
                            {matches.map(friend => (
                                <li key={friend.id}>
                                    <button type="button" onClick={() => mention(friend)} className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm font-medium hover:bg-accent">
                                        <Avatar name={friend.full_name} url={friend.avatar_url} size="sm" />
                                        {friend.full_name}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )
                    : friends && <p className="text-sm text-white/80">Solo puedes mencionar a tus amigos</p>}
        </div>
    );
}
