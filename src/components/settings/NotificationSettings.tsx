import { useEffect, useState } from 'react';
import { SettingGroup, SettingRow } from '@/components/ui/SettingRow';
import { Switch } from '@/components/ui/Switch';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings, type UserSettings } from '@/contexts/SettingsContext';
import { useToast } from '@/contexts/ToastContext';
import { getCurrentSubscription, getPushPermission, isPushSupported, subscribeToPush, unsubscribeFromPush } from '@/lib/push';

const PUSH_TYPES = [
    { key: 'push_messages', label: 'Mensajes' },
    { key: 'push_follows', label: 'Nuevos seguidores' },
    { key: 'push_likes', label: 'Me gusta' },
    { key: 'push_comments', label: 'Comentarios y menciones' },
    { key: 'push_tutoring', label: 'Tutorías' },
    { key: 'push_system', label: 'Anuncios de PotroNET' },
    { key: 'push_moderation', label: 'Moderación de tu contenido' },
] as const satisfies readonly { key: keyof UserSettings; label: string }[];

export function NotificationSettings() {
    const { session } = useAuth();
    const { settings, updateSettings } = useSettings();
    const toast = useToast();
    const token = session?.access_token;
    const supported = isPushSupported();
    const [onThisDevice, setOnThisDevice] = useState(false);
    const [denied, setDenied] = useState(() => supported && getPushPermission() === 'denied');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (supported && getPushPermission() === 'granted') getCurrentSubscription().then(sub => setOnThisDevice(!!sub)).catch(() => {});
    }, [supported]);

    const active = onThisDevice && !!settings?.push_enabled;

    const toggleDevice = async (next: boolean) => {
        if (!token) return;
        setBusy(true);
        try {
            if (next) {
                await subscribeToPush(token);
                if (!settings?.push_enabled) await updateSettings({ push_enabled: true });
            } else {
                await unsubscribeFromPush(token);
            }
            setOnThisDevice(next);
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudieron activar los avisos');
        } finally {
            setDenied(getPushPermission() === 'denied');
            setBusy(false);
        }
    };

    const description = !supported ? 'En iPhone, primero agrega PotroNET a tu pantalla de inicio.'
        : denied ? 'Las bloqueaste. Actívalas en los permisos de este sitio, en tu navegador.'
        : 'Te llegan aunque PotroNET esté cerrado.';

    return (
        <SettingGroup title="Notificaciones">
            <SettingRow label="Avisos en este dispositivo" description={description} htmlFor="push-device">
                <Switch id="push-device" checked={active} onCheckedChange={toggleDevice} disabled={busy || !supported || denied} />
            </SettingRow>
            {active && settings && (
                <fieldset className="mb-2 border-l-[3px] border-primary pl-4">
                    <legend className="sr-only">Qué avisos recibir en tus dispositivos</legend>
                    {PUSH_TYPES.map(({ key, label }) => (
                        <SettingRow key={key} label={label} htmlFor={key}>
                            <Switch id={key} checked={settings[key]} onCheckedChange={value => updateSettings({ [key]: value })} />
                        </SettingRow>
                    ))}
                </fieldset>
            )}
            {settings && (
                <SettingRow label="Avisos por correo" description="Mensajes que te esperan y anuncios. Lo de tu cuenta llega siempre." htmlFor="notification_email">
                    <Switch id="notification_email" checked={settings.notification_email} onCheckedChange={value => updateSettings({ notification_email: value })} />
                </SettingRow>
            )}
        </SettingGroup>
    );
}
