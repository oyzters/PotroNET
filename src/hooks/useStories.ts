import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';

export interface TextMention {
    userId: string;
    displayName: string;
}

/** x, y: centro del texto en porcentaje del lienzo 9:16. */
export interface TextOverlay {
    id: string;
    text: string;
    x: number;
    y: number;
    color: string;
    mentions: TextMention[];
}

export interface Story {
    id: string;
    user_id: string;
    media_url: string;
    media_type: 'image' | 'video';
    created_at: string;
    expires_at: string;
    viewed: boolean;
    reacted: boolean;
    text_overlays: TextOverlay[] | null;
}

export interface StoryUser { id: string; full_name: string; avatar_url: string | null }

export interface StoryGroup {
    user_id: string;
    user: StoryUser;
    stories: Story[];
    all_viewed: boolean;
    is_own: boolean;
}

export function useStories() {
    const { session, user } = useAuth();
    const token = session?.access_token;
    const userId = user?.id;
    const [groups, setGroups] = useState<StoryGroup[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!token || !userId) return;
        let active = true;
        api<{ stories: StoryGroup[] }>('/stories/feed', { token })
            .then(data => { if (active) setGroups(data.stories); })
            .catch(() => { /* la barra se queda solo con «Tu historia» y el feed sigue */ })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- renovar el token no debe recargar las historias
    }, [userId]);

    const updateStory = useCallback((storyId: string, changes: Partial<Story>) => {
        setGroups(prev => prev.map(group => {
            if (!group.stories.some(s => s.id === storyId)) return group;
            const stories = group.stories.map(s => s.id === storyId ? { ...s, ...changes } : s);
            return { ...group, stories, all_viewed: stories.every(s => s.viewed) };
        }));
    }, []);

    const markViewed = useCallback((storyId: string) => {
        updateStory(storyId, { viewed: true });
        // Si falla, la próxima carga la muestra otra vez como nueva
        api(`/stories/${storyId}/view`, { method: 'POST', token }).catch(() => {});
    }, [token, updateStory]);

    const addStory = useCallback((story: Story, author: StoryUser) => {
        setGroups(prev => prev.some(g => g.is_own)
            ? prev.map(g => g.is_own ? { ...g, stories: [...g.stories, story] } : g)
            : [{ user_id: author.id, user: author, stories: [story], all_viewed: true, is_own: true }, ...prev]);
    }, []);

    const removeStory = useCallback((storyId: string) => {
        setGroups(prev => prev
            .map(g => ({ ...g, stories: g.stories.filter(s => s.id !== storyId) }))
            .filter(g => g.stories.length > 0));
    }, []);

    return { groups, loading, markViewed, updateStory, addStory, removeStory };
}
