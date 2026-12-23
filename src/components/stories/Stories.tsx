import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useComposer, useOnStoryCreated } from '@/contexts/ComposerContext';
import { useToast } from '@/contexts/ToastContext';
import { useStories, type Story } from '@/hooks/useStories';
import { StoriesBar } from './StoriesBar';
import { StoryViewer } from './StoryViewer';

/** Barra de historias con su visor. Crear una abre directo la galería. */
export function Stories() {
    const { profile } = useAuth();
    const { openStory } = useComposer();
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
    useOnStoryCreated(useCallback((story: Story) => { if (profile) addStory(story, profile); }, [profile, addStory]));

    return (
        <>
            <StoriesBar groups={groups} loading={loading} onOpen={setOpenUserId} onCreate={openStory} />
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
        </>
    );
}
