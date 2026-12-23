import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';

export interface UserSettings {
    dm_privacy: 'everyone' | 'followers' | 'friends';
    theme: 'light' | 'dark' | 'system';
    notification_email: boolean;
    push_enabled: boolean;
    push_follows: boolean;
    push_messages: boolean;
    push_likes: boolean;
    push_comments: boolean;
    push_tutoring: boolean;
    push_system: boolean;
    push_moderation: boolean;
    show_likes_to_owner: boolean;
}

interface SettingsContextType {
    settings: UserSettings | null;
    failed: boolean;
    updateSettings: (updates: Partial<UserSettings>) => Promise<void>;
    refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
    const { session } = useAuth();
    const toast = useToast();
    const token = session?.access_token;
    const [stored, setStored] = useState<UserSettings | null>(null);
    const [failed, setFailed] = useState(false);
    const settings = token ? stored : null;

    const refreshSettings = useCallback(async () => {
        if (!token) return;
        try {
            const data = await api<{ settings: UserSettings }>('/settings', { token });
            setStored(data.settings);
            setFailed(false);
        } catch {
            setFailed(true);
        }
    }, [token]);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial
    useEffect(() => { void refreshSettings(); }, [refreshSettings]);

    const updateSettings = useCallback(async (updates: Partial<UserSettings>) => {
        if (!token || !stored) return;
        setStored({ ...stored, ...updates });
        try {
            const data = await api<{ settings: UserSettings }>('/settings', { method: 'PATCH', token, body: JSON.stringify(updates) });
            setStored(data.settings);
        } catch {
            setStored(stored);
            toast.error('No se pudo guardar el cambio');
        }
    }, [token, stored, toast]);

    return (
        <SettingsContext.Provider value={{ settings, failed, updateSettings, refreshSettings }}>
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    const ctx = useContext(SettingsContext);
    if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
    return ctx;
}
