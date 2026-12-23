import { PlusIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Skeleton } from '@/components/ui/Skeleton';
import type { StoryGroup } from '@/hooks/useStories';
import { StoryRing } from './StoryRing';

interface StoriesBarProps {
    groups: StoryGroup[];
    loading: boolean;
    onOpen: (userId: string) => void;
    onCreate: () => void;
}

const ITEM = 'flex w-16 shrink-0 flex-col items-center gap-1';
const NAME = 'w-full truncate text-center text-xs';

export function StoriesBar({ groups, loading, onOpen, onCreate }: StoriesBarProps) {
    const { profile } = useAuth();
    const own = groups.find(group => group.is_own);

    return (
        <section aria-label="Historias" className="scrollbar-hide flex gap-3 overflow-x-auto border-b px-4 py-3">
            <div className={`${ITEM} relative`}>
                <button type="button" onClick={() => own ? onOpen(own.user_id) : onCreate()} aria-label={own ? 'Ver tu historia' : 'Crear una historia'} className="rounded-full">
                    <StoryRing name={profile?.full_name ?? ''} avatarUrl={profile?.avatar_url} status={own ? (own.all_viewed ? 'seen' : 'unseen') : 'none'} />
                </button>
                <button
                    type="button"
                    onClick={onCreate}
                    aria-label="Agregar a tu historia"
                    className="absolute right-0 top-10 flex size-6 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground after:absolute after:-inset-2"
                >
                    <PlusIcon className="size-3.5" strokeWidth={3} aria-hidden="true" />
                </button>
                <span className={NAME}>Tu historia</span>
            </div>

            {loading && Array.from({ length: 4 }, (_, i) => (
                <div key={i} className={ITEM}>
                    <Skeleton className="size-16 rounded-full" />
                    <Skeleton className="h-3 w-12" />
                </div>
            ))}

            {groups.filter(group => !group.is_own).map(group => (
                <button
                    key={group.user_id}
                    type="button"
                    onClick={() => onOpen(group.user_id)}
                    aria-label={`Ver la historia de ${group.user.full_name}${group.all_viewed ? ', ya vista' : ''}`}
                    className={ITEM}
                >
                    <StoryRing name={group.user.full_name} avatarUrl={group.user.avatar_url} status={group.all_viewed ? 'seen' : 'unseen'} />
                    <span className={NAME}>{group.user.full_name.split(' ')[0]}</span>
                </button>
            ))}
        </section>
    );
}
