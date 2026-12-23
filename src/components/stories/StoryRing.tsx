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
            'block rounded-full border-2 p-0.5',
            status === 'none' && 'border-transparent',
            status === 'unseen' && 'border-brand',
            status === 'seen' && 'border-input',
        )}>
            <Avatar name={name} url={avatarUrl} size="lg" className="flex" />
        </span>
    );
}
