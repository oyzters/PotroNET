import { useEffect, useState } from 'react';
import { EyeIcon, HeartIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { Sheet } from '@/components/ui/Sheet';
import { ListSkeleton } from '@/components/ui/Skeleton';
import type { StoryUser } from '@/hooks/useStories';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/time';

interface Viewer extends StoryUser { viewed_at: string; reacted: boolean }

export function StoryViewersSheet({ storyId, onClose }: { storyId: string; onClose: () => void }) {
    const { session } = useAuth();
    const token = session?.access_token;
    const [viewers, setViewers] = useState<Viewer[] | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        api<{ viewers: Viewer[] }>(`/stories/${storyId}/viewers`, { token })
            .then(data => { if (active) setViewers(data.viewers); })
            .catch(() => { if (active) setFailed(true); });
        return () => { active = false; };
    }, [storyId, token]);

    return (
        <Sheet open onOpenChange={open => { if (!open) onClose(); }} title={viewers?.length ? `La vieron ${viewers.length}` : 'Quién la vio'} size="sm">
            <div className="min-h-40">
                {failed && <p role="alert" className="p-6 text-center text-sm text-muted-foreground">No se pudo cargar la lista.</p>}
                {!failed && !viewers && <ListSkeleton count={3} />}
                {viewers?.length === 0 && <EmptyState icon={EyeIcon} title="Nadie la ha visto todavía" />}
                <ul>
                    {viewers?.map(viewer => (
                        <li key={viewer.id} className="flex items-center gap-3 px-4 py-2.5">
                            <Avatar name={viewer.full_name} url={viewer.avatar_url} />
                            <span className="min-w-0 flex-1 truncate font-medium">{viewer.full_name}</span>
                            {viewer.reacted && <HeartIcon className="size-4 fill-like text-like" aria-label="Le gustó" />}
                            <span className="text-sm text-muted-foreground">{timeAgo(viewer.viewed_at)}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </Sheet>
    );
}
