import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useStories } from '@/hooks/useStories';
import { CreateStoryModal } from './CreateStoryModal';
import { StoriesBar } from './StoriesBar';
import { StoryViewer } from './StoryViewer';

/** Barra de historias con su visor y su editor. */
export function Stories() {
    const { profile } = useAuth();
    const toast = useToast();
    const { groups, loading, markViewed, updateStory, addStory, removeStory } = useStories();
    // Un aviso puede abrir la historia de alguien: /feed?story=<persona>
    const [params, setParams] = useSearchParams();
    const requested = params.get('story');
    const [openUserId, setOpenUserId] = useState<string | null>(null);
    const available = !loading && groups.some(g => g.user_id === requested);
    const shownUserId = openUserId ?? (available ? requested : null);

    useEffect(() => {
        if (!requested || loading || available) return;
        toast.error('Esa historia ya no está disponible');
        setParams({}, { replace: true });
    }, [requested, loading, available, toast, setParams]);

    const close = () => {
        setOpenUserId(null);
        if (requested) setParams({}, { replace: true });
    };
    const [creating, setCreating] = useState(false);

    return (
        <>
            <StoriesBar groups={groups} loading={loading} onOpen={setOpenUserId} onCreate={() => setCreating(true)} />
            {shownUserId && (
                <StoryViewer
                    groups={groups}
                    startUserId={shownUserId}
                    onClose={close}
                    onViewed={markViewed}
                    onChange={updateStory}
                    onDeleted={removeStory}
                />
            )}
            <CreateStoryModal
                open={creating}
                onClose={() => setCreating(false)}
                onCreated={story => {
                    if (profile) addStory(story, profile);
                    toast.success('Historia compartida');
                }}
            />
        </>
    );
}
