import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/utils';

interface StoryRingProps {
    name: string;
    avatarUrl?: string | null;
    /** none: sin historias. unseen: hay nuevas. seen: ya las viste todas. */
    status: 'none' | 'unseen' | 'seen';
}

export function StoryRing({ name, avatarUrl, status }: StoryRingProps) {
    return (
        <span className={cn(
            'relative block rounded-full border-[2.5px] p-0.5',
            status === 'none' && 'border-transparent',
            status === 'unseen' && 'border-signal',
            status === 'seen' && 'border-input',
        )}>
            <Avatar name={name} url={avatarUrl} size="lg" className="flex" />
            {/* El nodo del trazo: aquí hay algo nuevo */}
            {status === 'unseen' && <span className="absolute bottom-0.5 right-0.5 size-3.5 rounded-full border-[2.5px] border-background bg-signal" />}
        </span>
    );
}
