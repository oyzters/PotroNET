import { MoonIcon, SunIcon } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { Button } from './button';

/** Para pantallas sin sesión; con sesión el tema se cambia en Ajustes. */
export function ThemeToggle() {
    const { theme, setPreference } = useTheme();
    const next = theme === 'dark' ? 'light' : 'dark';
    return (
        <Button variant="ghost" size="icon" onClick={() => setPreference(next)} aria-label={next === 'dark' ? 'Usar tema oscuro' : 'Usar tema claro'}>
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </Button>
    );
}
