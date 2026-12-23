import {
    BellIcon, BookOpenIcon, FileTextIcon, GraduationCapIcon, HouseIcon, MapIcon, MessageCircleIcon,
    SearchIcon, SettingsIcon, ShieldAlertIcon, ShieldIcon, TrophyIcon, UsersIcon, type LucideIcon,
} from 'lucide-react';

export interface NavItem {
    to: string;
    icon: LucideIcon;
    label: string;
    badge?: 'messages' | 'notifications';
}

/** Única lista de secciones: la usan el menú lateral y el menú móvil. */
export const PRIMARY_NAV: NavItem[] = [
    { to: '/feed', icon: HouseIcon, label: 'Inicio' },
    { to: '/search', icon: SearchIcon, label: 'Explorar' },
    { to: '/notifications', icon: BellIcon, label: 'Notificaciones', badge: 'notifications' },
    { to: '/messages', icon: MessageCircleIcon, label: 'Mensajes', badge: 'messages' },
];

export const CAMPUS_NAV: NavItem[] = [
    { to: '/professors', icon: GraduationCapIcon, label: 'Profesores' },
    { to: '/tutoring', icon: BookOpenIcon, label: 'Tutorías' },
    { to: '/resources', icon: FileTextIcon, label: 'Recursos' },
    { to: '/roadmap', icon: MapIcon, label: 'Mapa curricular' },
    { to: '/friends', icon: UsersIcon, label: 'Mi red' },
    { to: '/rankings', icon: TrophyIcon, label: 'Ranking' },
];

export const SETTINGS_NAV: NavItem = { to: '/settings', icon: SettingsIcon, label: 'Ajustes' };

export function staffNav(isModerator: boolean, isSudo: boolean): NavItem[] {
    return [
        ...(isModerator ? [{ to: '/moderation', icon: ShieldIcon, label: 'Moderación' }] : []),
        ...(isSudo ? [{ to: '/sudo-tools', icon: ShieldAlertIcon, label: 'Administración' }] : []),
    ];
}
