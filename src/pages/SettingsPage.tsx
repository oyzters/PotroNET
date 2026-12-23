import { useNavigate } from 'react-router-dom';
import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react';
import { NotificationSettings } from '@/components/settings/NotificationSettings';
import { Button } from '@/components/ui/button';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SettingGroup, SettingLink, SettingRow } from '@/components/ui/SettingRow';
import { Skeleton } from '@/components/ui/Skeleton';
import { Switch } from '@/components/ui/Switch';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings, type UserSettings } from '@/contexts/SettingsContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useRole } from '@/hooks/useRole';
import { cn } from '@/lib/utils';

const THEMES = [
    { value: 'light', label: 'Claro', icon: SunIcon },
    { value: 'dark', label: 'Oscuro', icon: MoonIcon },
    { value: 'system', label: 'Automático', icon: MonitorIcon },
] as const;

export function SettingsPage() {
    const { profile, signOut } = useAuth();
    const { preference, setPreference } = useTheme();
    const { isModerator, isSudo } = useRole();
    const { settings, failed, updateSettings, refreshSettings } = useSettings();
    const navigate = useNavigate();

    return (
        <>
            <SectionHeader title="Ajustes" />

            <SettingGroup title="Apariencia">
                <div role="radiogroup" aria-label="Tema" className="mt-3 grid grid-cols-3 gap-2">
                    {THEMES.map(({ value, label, icon: Icon }) => (
                        <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={preference === value}
                            onClick={() => setPreference(value)}
                            className={cn('corner-cut flex h-20 flex-col items-center justify-center gap-1.5 border text-sm font-semibold transition-colors', preference === value ? 'border-primary bg-tint text-primary' : 'hover:bg-accent')}
                        >
                            <Icon className="size-5" aria-hidden="true" />{label}
                        </button>
                    ))}
                </div>
            </SettingGroup>

            {!settings && (failed
                ? <SettingGroup title="Notificaciones y privacidad"><p className="mb-3 text-muted-foreground">No se pudieron cargar tus ajustes.</p><Button variant="outline" onClick={refreshSettings}>Reintentar</Button></SettingGroup>
                : <div className="space-y-4 border-b py-6"><Skeleton className="h-5 w-40" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>)}

            {settings && (
                <>
                    <NotificationSettings />
                    <SettingGroup title="Privacidad">
                        <SettingRow label="Quién puede escribirme" description="Quien ya recibió un mensaje tuyo siempre puede contestarte." htmlFor="dm-privacy">
                            <Select value={settings.dm_privacy} onValueChange={value => updateSettings({ dm_privacy: value as UserSettings['dm_privacy'] })}>
                                <SelectTrigger id="dm-privacy" className="w-auto shrink-0"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="everyone">Cualquiera</SelectItem>
                                    <SelectItem value="followers">Quien me sigue</SelectItem>
                                    <SelectItem value="friends">Mis amigos</SelectItem>
                                </SelectContent>
                            </Select>
                        </SettingRow>
                        <SettingRow label="Ver a quién le gusta lo que publico" description="Si lo apagas solo verás cuántas personas son." htmlFor="show-likes">
                            <Switch id="show-likes" checked={settings.show_likes_to_owner} onCheckedChange={value => updateSettings({ show_likes_to_owner: value })} />
                        </SettingRow>
                    </SettingGroup>
                </>
            )}

            {isModerator && (
                <SettingGroup title="Equipo">
                    <SettingLink to="/moderation" label="Moderación" />
                    {isSudo && <SettingLink to="/sudo-tools" label="Administración" />}
                    <SettingLink to="https://admin.potronet.com" label="Panel de PotroNET" />
                </SettingGroup>
            )}

            <SettingGroup title="Acerca de">
                <SettingLink to="/guidelines" label="Normas de la comunidad" />
                <SettingLink to="/terms" label="Términos y condiciones" />
                <SettingLink to="/privacy" label="Aviso de privacidad" />
                <SettingLink to="mailto:soporte@potronet.com" label="Escribir a soporte" />
            </SettingGroup>

            <div className="py-6">
                <p className="mb-3 text-sm text-muted-foreground">Entraste como <span className="break-all text-foreground">{profile?.email}</span></p>
                <Button variant="outline" onClick={async () => { await signOut(); navigate('/'); }}>Cerrar sesión</Button>
            </div>
        </>
    );
}
