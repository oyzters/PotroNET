import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BanIcon, CalendarDaysIcon, CameraIcon, EllipsisIcon, FlagIcon, GraduationCapIcon, Grid3x3Icon, SettingsIcon, TriangleAlertIcon, UserXIcon } from 'lucide-react';
import { Traces } from '@/components/brand/Traces';
import { useAuth } from '@/contexts/AuthContext';
import { useComposer, useOnPublicationCreated } from '@/contexts/ComposerContext';
import { useToast } from '@/contexts/ToastContext';
import { PostGrid } from '@/components/feed/PostGrid';
import { ReportSheet } from '@/components/feed/ReportSheet';
import { WarnUserModal } from '@/components/moderation/WarnUserModal';
import { AcademicProgress } from '@/components/profile/AcademicProgress';
import { AvatarCropModal } from '@/components/profile/AvatarCropModal';
import { EditProfileSheet } from '@/components/profile/EditProfileSheet';
import { ScheduleView } from '@/components/profile/ScheduleView';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/EmptyState';
import { RoleBadge } from '@/components/ui/RoleBadge';
import { ProfileSkeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { Tabs } from '@/components/ui/Tabs';
import { usePagedList } from '@/hooks/usePagedList';
import { useRole } from '@/hooks/useRole';
import { useShare } from '@/hooks/useShare';
import { api } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import type { Publication } from '@/types/feed';
import type { Profile } from '@/types/profile';

const PAGE_SIZE = 24;
const MAX_AVATAR_MB = 8;
const TABS = [
    { id: 'posts', label: 'Publicaciones', icon: Grid3x3Icon },
    { id: 'schedule', label: 'Horario', icon: CalendarDaysIcon },
    { id: 'info', label: 'Información', icon: GraduationCapIcon },
] as const;

type Tab = typeof TABS[number]['id'];
type FollowStatus = 'none' | 'following' | 'follows_you' | 'friends';
type OpenPanel = 'edit' | 'report' | 'warn' | 'ban' | 'unfollow' | null;

function reputationLabel(points: number): string {
    if (points >= 100) return 'Potro Leyenda';
    if (points >= 50) return 'Potro Oro';
    if (points >= 20) return 'Potro Plata';
    if (points >= 5) return 'Potro Bronce';
    return 'Potro Novato';
}

/* Cambiar de perfil monta la pantalla de nuevo: nada del anterior se queda. */
export function ProfilePage() {
    const { id } = useParams<{ id: string }>();
    return id ? <ProfileView key={id} id={id} /> : null;
}

function ProfileView({ id }: { id: string }) {
    const { session, user, refreshProfile } = useAuth();
    const { isModerator, isSudo } = useRole();
    const toast = useToast();
    const share = useShare();
    const token = session?.access_token;
    const isOwn = user?.id === id;

    const [profile, setProfile] = useState<Profile | null>(null);
    const [loadError, setLoadError] = useState('');
    const [followStatus, setFollowStatus] = useState<FollowStatus | null>(null);
    const [tab, setTab] = useState<Tab>('posts');
    const [panel, setPanel] = useState<OpenPanel>(null);
    const [busy, setBusy] = useState(false);
    const [cropSource, setCropSource] = useState<string | null>(null);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [postsTotal, setPostsTotal] = useState<number | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);
    const panelProps = (name: OpenPanel) => ({ open: panel === name, onOpenChange: (open: boolean) => setPanel(open ? name : null) });

    const loadProfile = useCallback(() => {
        if (!token) return;
        Promise.all([
            api<{ profile: Profile }>(`/profiles/${id}`, { token }),
            isOwn ? null : api<{ status: FollowStatus }>(`/follows/status/${id}`, { token }),
        ]).then(([{ profile: data }, follow]) => {
            setProfile(data);
            setFollowStatus(follow?.status ?? null);
            setLoadError('');
        }).catch(e => setLoadError(e instanceof Error ? e.message : 'No se pudo cargar el perfil'));
    }, [id, isOwn, token]);
    useEffect(loadProfile, [loadProfile]);

    if (!profile) {
        if (!loadError) return <ProfileSkeleton />;
        return <EmptyState icon={UserXIcon} title="No se pudo abrir este perfil" description={loadError} action={<Button variant="outline" onClick={loadProfile}>Reintentar</Button>} />;
    }

    const follows = followStatus === 'following' || followStatus === 'friends';

    const setFollowing = async (follow: boolean) => {
        setBusy(true);
        try {
            if (follow) await api('/follows', { method: 'POST', token, body: JSON.stringify({ following_id: id }) });
            else await api(`/follows/${id}`, { method: 'DELETE', token });
            setPanel(null);
            await loadProfile();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo guardar el cambio');
        } finally {
            setBusy(false);
        }
    };

    const setBanned = async (banned: boolean) => {
        setBusy(true);
        try {
            await api('/admin/users', { method: 'PATCH', token, body: JSON.stringify({ user_id: id, is_banned: banned }) });
            setProfile({ ...profile, is_banned: banned });
            setPanel(null);
            toast.success(banned ? 'Cuenta suspendida' : 'Cuenta reactivada');
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo actualizar la cuenta');
        } finally {
            setBusy(false);
        }
    };

    const pickAvatar = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        if (!file.type.startsWith('image/')) return toast.error('Elige una imagen JPG, PNG o WebP.');
        if (file.size > MAX_AVATAR_MB * 1024 * 1024) return toast.error(`La imagen no puede pesar más de ${MAX_AVATAR_MB} MB.`);
        setCropSource(URL.createObjectURL(file));
    };

    const closeCrop = () => {
        if (cropSource) URL.revokeObjectURL(cropSource);
        setCropSource(null);
    };

    const uploadAvatar = async (blob: Blob) => {
        closeCrop();
        setUploadingAvatar(true);
        try {
            const path = `${id}/avatar.webp`;
            const { error } = await supabase.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/webp' });
            if (error) throw error;
            const { data } = supabase.storage.from('avatars').getPublicUrl(path);
            const updated = await api<{ profile: Profile }>(`/profiles/${id}`, {
                method: 'PATCH', token, body: JSON.stringify({ avatar_url: `${data.publicUrl}?t=${Date.now()}` }),
            });
            setProfile(updated.profile);
            void refreshProfile();
        } catch {
            toast.error('No se pudo cambiar tu foto. Inténtalo de nuevo.');
        } finally {
            setUploadingAvatar(false);
        }
    };

    const canModerate = !isOwn && isModerator && profile.role !== 'sudo';

    return (
        <>
            {/* Portada: el trazo sale del id, cada persona tiene el suyo */}
            <div className="relative h-20 overflow-hidden bg-cobalt text-cobalt-line sm:h-32">
                <Traces seed={profile.id} />
            </div>
            <header className="px-4">
                <div className="flex items-end gap-5">
                    <div className="relative -mt-12">
                        <Avatar name={profile.full_name} url={profile.avatar_url} size="xl" className="border-4 border-background" />
                        {isOwn && (
                            <>
                                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploadingAvatar} aria-label="Cambiar foto de perfil" className="absolute -bottom-1 -right-1 flex size-9 items-center justify-center rounded-full border-2 border-background bg-secondary text-foreground transition-colors hover:bg-input">
                                    {uploadingAvatar ? <Spinner label="Subiendo foto" /> : <CameraIcon className="size-4" />}
                                </button>
                                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pickAvatar} />
                            </>
                        )}
                    </div>

                    <div className="grid flex-1 grid-cols-3 pt-3 text-center">
                        <Stat value={postsTotal} label={postsTotal === 1 ? 'publicación' : 'publicaciones'} />
                        <Stat to={`/friends?user=${id}&tab=followers`} value={profile.followers_count} label={profile.followers_count === 1 ? 'seguidor' : 'seguidores'} />
                        <Stat to={`/friends?user=${id}&tab=following`} value={profile.following_count} label="siguiendo" />
                    </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-2">
                    <h1 className="font-display text-xl">{profile.full_name}</h1>
                    <RoleBadge role={profile.role} />
                    {followStatus === 'follows_you' && <span className="rounded-md bg-secondary px-1.5 py-0.5 text-xs text-muted-foreground">Te sigue</span>}
                    {profile.is_banned && <span className="rounded-md bg-destructive px-1.5 py-0.5 text-xs font-medium text-destructive-foreground">Cuenta suspendida</span>}
                </div>
                {profile.career && <p className="text-muted-foreground">{profile.career.name}, semestre {profile.semester}</p>}
                <Link to="/rankings" className="text-sm font-semibold text-primary hover:underline">{reputationLabel(profile.reputation)}, {profile.reputation} puntos</Link>
                {profile.bio && <p className="mt-1 whitespace-pre-wrap break-words">{profile.bio}</p>}
                {!!profile.interests?.length && (
                    <ul aria-label="Intereses" className="mt-3 flex flex-wrap gap-1.5">
                        {profile.interests.map(interest => <li key={interest} className="rounded-md bg-secondary px-2 py-0.5 text-sm">{interest}</li>)}
                    </ul>
                )}
                <div className="mt-4 flex gap-2">
                    {isOwn ? (
                        <>
                            <Button variant="secondary" className="flex-1" onClick={() => setPanel('edit')}>Editar perfil</Button>
                            <Button variant="secondary" className="flex-1" onClick={() => share(`/profile/${id}`)}>Compartir perfil</Button>
                            <Button variant="secondary" size="icon" asChild><Link to="/settings" aria-label="Ajustes"><SettingsIcon /></Link></Button>
                        </>
                    ) : (
                        <>
                            <Button variant={follows ? 'secondary' : 'default'} className="flex-1" disabled={busy} onClick={() => follows ? setPanel('unfollow') : setFollowing(true)}>
                                {busy ? <Spinner /> : follows ? (followStatus === 'friends' ? 'Amigos' : 'Siguiendo') : followStatus === 'follows_you' ? 'Seguir también' : 'Seguir'}
                            </Button>
                            <Button variant="secondary" className="flex-1" asChild><Link to={`/messages/${id}`}>Mensaje</Link></Button>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="secondary" size="icon" aria-label="Más opciones"><EllipsisIcon /></Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-56">
                                    <DropdownMenuItem onSelect={() => setPanel('report')}><FlagIcon /> Reportar</DropdownMenuItem>
                                    {canModerate && <DropdownMenuItem onSelect={() => setPanel('warn')}><TriangleAlertIcon /> Enviar advertencia</DropdownMenuItem>}
                                    {canModerate && isSudo && (
                                        <DropdownMenuItem variant={profile.is_banned ? 'default' : 'destructive'} onSelect={() => setPanel('ban')}>
                                            <BanIcon /> {profile.is_banned ? 'Reactivar cuenta' : 'Suspender cuenta'}
                                        </DropdownMenuItem>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </>
                    )}
                </div>
            </header>

            <div className="h-4" />
            <Tabs label="Secciones del perfil" tabs={[...TABS]} value={tab} onChange={setTab} />

            <div role="tabpanel" id="panel-posts" aria-labelledby="tab-posts" hidden={tab !== 'posts'}>
                <ProfilePosts userId={id} isOwn={isOwn} onTotal={setPostsTotal} />
            </div>
            {tab === 'info' && (
                <div role="tabpanel" id="panel-info" aria-labelledby="tab-info" className="space-y-8 p-4">
                    <dl className="divide-y rounded-xl border">
                        {[
                            ['Miembro desde', new Date(profile.created_at).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })],
                            ['Nivel', `${reputationLabel(profile.reputation)} (${profile.reputation} puntos)`],
                            ...(isOwn && profile.email ? [['Correo', profile.email]] : []),
                        ].map(([label, value]) => (
                            <div key={label} className="flex justify-between gap-4 px-4 py-3 text-sm">
                                <dt className="text-muted-foreground">{label}</dt>
                                <dd className="truncate font-medium">{value}</dd>
                            </div>
                        ))}
                    </dl>
                    {profile.career_id && <AcademicProgress userId={id} careerId={profile.career_id} />}
                </div>
            )}
            {tab === 'schedule' && token && (
                <div role="tabpanel" id="panel-schedule" aria-labelledby="tab-schedule"><ScheduleView userId={id} isOwnProfile={isOwn} token={token} /></div>
            )}

            {cropSource && <AvatarCropModal imageSrc={cropSource} onConfirm={uploadAvatar} onCancel={closeCrop} />}
            {isOwn && panel === 'edit' && (
                <EditProfileSheet {...panelProps('edit')} profile={profile} onSaved={next => { setProfile(next); void refreshProfile(); }} />
            )}
            {!isOwn && (
                <>
                    <ReportSheet {...panelProps('report')} type="user" targetId={id} />
                    <ConfirmDialog {...panelProps('unfollow')} title={`¿Dejar de seguir a ${profile.full_name}?`} confirmLabel="Dejar de seguir" onConfirm={() => setFollowing(false)} busy={busy}>
                        {followStatus === 'friends' ? 'Ya no serán amigos: dejarán de ver sus historias entre ustedes.' : 'Puedes volver a seguir su perfil cuando quieras.'}
                    </ConfirmDialog>
                </>
            )}
            {canModerate && (
                <>
                    <WarnUserModal
                        isOpen={panel === 'warn'}
                        onClose={() => setPanel(null)}
                        userName={profile.full_name}
                        onConfirm={async (category, message) => {
                            await api(`/moderation/users/${id}/warn`, { method: 'POST', token, body: JSON.stringify({ category, message }) });
                            toast.success('Advertencia enviada');
                        }}
                    />
                    <ConfirmDialog
                        {...panelProps('ban')}
                        title={profile.is_banned ? `¿Reactivar a ${profile.full_name}?` : `¿Suspender a ${profile.full_name}?`}
                        confirmLabel={profile.is_banned ? 'Reactivar' : 'Suspender'}
                        destructive={!profile.is_banned}
                        onConfirm={() => setBanned(!profile.is_banned)}
                        busy={busy}
                    >
                        {profile.is_banned ? 'Recuperará el acceso a PotroNET de inmediato.' : 'Perderá el acceso a PotroNET de inmediato.'}
                    </ConfirmDialog>
                </>
            )}
        </>
    );
}

function Stat({ to, value, label }: { to?: string; value: number | null; label: string }) {
    const content = (
        <>
            <span className="block font-display text-xl leading-tight tabular-nums">{value ?? ' '}</span>
            <span className="block text-xs text-muted-foreground">{label}</span>
        </>
    );
    return to ? <Link to={to} className="hover:text-primary">{content}</Link> : <div>{content}</div>;
}

function ProfilePosts({ userId, isOwn, onTotal }: { userId: string; isOwn: boolean; onTotal: (total: number) => void }) {
    const list = usePagedList<Publication>(`/publications?user_id=${userId}&limit=${PAGE_SIZE}`, 'publications');
    const { openComposer } = useComposer();
    const { total, prepend } = list;
    useEffect(() => { if (total !== null) onTotal(total); }, [total, onTotal]);
    useOnPublicationCreated(useCallback((publication: Publication) => { if (publication.author.id === userId) prepend(publication); }, [userId, prepend]));

    return (
        <PostGrid
            list={list}
            label="Publicaciones"
            empty={<EmptyState icon={CameraIcon} title="Aún no hay publicaciones" description={isOwn ? 'Lo que publiques aparecerá aquí.' : undefined} action={isOwn ? <Button onClick={openComposer}>Crear la primera</Button> : undefined} />}
        />
    );
}
