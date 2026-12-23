import { useState } from 'react';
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
    const [openUserId, setOpenUserId] = useState<string | null>(null);
    const [creating, setCreating] = useState(false);

    return (
        <>
            <StoriesBar groups={groups} loading={loading} onOpen={setOpenUserId} onCreate={() => setCreating(true)} />
            {openUserId && (
                <StoryViewer
                    groups={groups}
                    startUserId={openUserId}
                    onClose={() => setOpenUserId(null)}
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
