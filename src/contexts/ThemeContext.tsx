import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, useState, type ReactNode } from 'react';

export type ThemePreference = 'light' | 'dark' | 'system';
type Theme = 'light' | 'dark';

interface ThemeContextType {
    /** Lo que eligió la persona; por defecto, lo que diga el sistema. */
    preference: ThemePreference;
    /** El tema que se está pintando. */
    theme: Theme;
    setPreference: (preference: ThemePreference) => void;
}

/* index.html lee la misma clave antes de pintar para que no haya destello. */
const STORAGE_KEY = 'potronet-theme-preference';
const DARK_QUERY = '(prefers-color-scheme: dark)';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function readPreference(): ThemePreference {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
}

function subscribeToSystem(onChange: () => void) {
    const media = window.matchMedia(DARK_QUERY);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [preference, setPreferenceState] = useState<ThemePreference>(readPreference);
    const systemIsDark = useSyncExternalStore(subscribeToSystem, () => window.matchMedia(DARK_QUERY).matches);
    const theme: Theme = preference === 'system' ? (systemIsDark ? 'dark' : 'light') : preference;

    useEffect(() => {
        document.documentElement.classList.toggle('dark', theme === 'dark');
        const background = getComputedStyle(document.body).backgroundColor;
        document.querySelectorAll('meta[name="theme-color"]').forEach(meta => meta.setAttribute('content', background));
    }, [theme]);

    const setPreference = useCallback((next: ThemePreference) => {
        localStorage.setItem(STORAGE_KEY, next);
        setPreferenceState(next);
    }, []);

    const value = useMemo(() => ({ preference, theme, setPreference }), [preference, theme, setPreference]);

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context) throw new Error('useTheme must be used within ThemeProvider');
    return context;
}
