import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRightIcon, ExternalLinkIcon, HistoryIcon, UsersIcon } from 'lucide-react';
import { ActionItem } from '@/components/moderation/ActionItem';
import type { ModerationAction } from '@/components/moderation/actions';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { PagedList } from '@/components/ui/PagedList';
import { PageHeader } from '@/components/ui/PageHeader';
import { RoleBadge } from '@/components/ui/RoleBadge';
import { SearchField } from '@/components/ui/SearchField';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { Tabs } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useDebounced } from '@/hooks/useDebounced';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';

type Role = 'user' | 'admin' | 'sudo';
interface Account { id: string; full_name: string; email: string; avatar_url: string | null; role: Role; is_banned: boolean; reputation: number }

const ROLES: Record<Role, { label: string; description: string }> = {
    user: { label: 'Estudiante', description: 'Usa la app como cualquiera.' },
    admin: { label: 'Moderación', description: 'Atiende reportes, retira contenido y envía advertencias.' },
    sudo: { label: 'Administración', description: 'Todo lo anterior, más suspender cuentas y cambiar roles.' },
};
const TABS = [{ id: 'accounts', label: 'Cuentas' }, { id: 'log', label: 'Bitácora' }, { id: 'notice', label: 'Aviso' }] as const;
type Tab = typeof TABS[number]['id'];

export function SudoToolsPage() {
    const [tab, setTab] = useState<Tab>('accounts');
    return (
        <>
            <PageHeader title="Administración">
                <Button variant="outline" asChild><a href="https://admin.potronet.com" target="_blank" rel="noopener noreferrer">Panel completo <ExternalLinkIcon /></a></Button>
            </PageHeader>
            <Tabs label="Administración" tabs={[...TABS]} value={tab} onChange={setTab} />
            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                {tab === 'accounts' && <Accounts />}
                {tab === 'log' && <Log />}
                {tab === 'notice' && <div className="p-4"><NoticeForm /></div>}
            </div>
        </>
    );
}

function Accounts() {
    const { user } = useAuth();
    const [search, setSearch] = useState('');
    const term = useDebounced(search.trim());
    const list = usePagedList<Account>(`/admin/users?limit=20${term ? `&search=${encodeURIComponent(term)}` : ''}`, 'users');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const selected = list.items?.find(a => a.id === selectedId);

    return (
        <>
            <div className="border-b p-4"><SearchField value={search} onChange={setSearch} label="Buscar por nombre o correo" /></div>
            <PagedList list={list} label="Cuentas" empty={<EmptyState icon={UsersIcon} title="Nadie con ese nombre" />}>
                {account => (
                    <li key={account.id}>
                        <button type="button" onClick={() => setSelectedId(account.id)} className="flex w-full items-center gap-3 border-b px-4 py-3 text-left transition-colors hover:bg-accent">
                            <Avatar name={account.full_name} url={account.avatar_url} />
                            <span className="min-w-0 flex-1">
                                <span className="flex items-center gap-2"><span className="truncate font-medium">{account.full_name}</span><RoleBadge role={account.role} />{account.is_banned && <Suspended />}</span>
                                <span className="block truncate text-sm text-muted-foreground">{account.email}</span>
                            </span>
                            <ChevronRightIcon className="size-5 text-muted-foreground" aria-hidden="true" />
                        </button>
                    </li>
                )}
            </PagedList>
            {selected && <AccountSheet account={selected} isMe={selected.id === user?.id} onClose={() => setSelectedId(null)} onChange={change => list.update(selected.id, change)} />}
        </>
    );
}

const Suspended = () => <span className="shrink-0 rounded-md bg-destructive px-1.5 py-0.5 text-xs font-medium text-destructive-foreground">Suspendida</span>;

function AccountSheet({ account, isMe, onClose, onChange }: { account: Account; isMe: boolean; onClose: () => void; onChange: (change: Partial<Account>) => void }) {
    const { session } = useAuth();
    const toast = useToast();
    const [role, setRole] = useState(account.role);
    const [confirming, setConfirming] = useState<'role' | 'ban' | null>(null);
    const [busy, setBusy] = useState(false);

    const apply = async (change: { role?: Role; is_banned?: boolean }) => {
        setBusy(true);
        try {
            await api('/admin/users', { method: 'PATCH', token: session?.access_token, body: JSON.stringify({ user_id: account.id, ...change }) });
            onChange(change);
            setConfirming(null);
            toast.success('Cambio guardado');
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo guardar');
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <Sheet open onOpenChange={open => { if (!open) onClose(); }} title={account.full_name} description={account.email}>
                <div className="space-y-6 p-4">
                    <div className="flex items-center gap-2"><RoleBadge role={account.role} />{account.is_banned && <Suspended />}<span className="text-sm text-muted-foreground">{account.reputation} de reputación</span><Button variant="link" size="sm" className="ml-auto" asChild><Link to={`/profile/${account.id}`}>Ver perfil</Link></Button></div>
                    {isMe ? <p className="text-sm text-muted-foreground">Es tu cuenta. Tu rol lo cambia otra persona de administración.</p> : (
                        <>
                            <Field className="gap-2">
                                <FieldLabel htmlFor="account-role">Rol</FieldLabel>
                                <div className="flex gap-2">
                                    <NativeSelect id="account-role" className="flex-1" value={role} onChange={e => setRole(e.target.value as Role)}>{(Object.keys(ROLES) as Role[]).map(r => <option key={r} value={r}>{ROLES[r].label}</option>)}</NativeSelect>
                                    <Button className="h-10" disabled={role === account.role} onClick={() => setConfirming('role')}>Cambiar</Button>
                                </div>
                                <FieldDescription>{ROLES[role].description}</FieldDescription>
                            </Field>
                            <Button variant={account.is_banned ? 'outline' : 'destructive'} onClick={() => setConfirming('ban')}>{account.is_banned ? 'Reactivar cuenta' : 'Suspender cuenta'}</Button>
                            <div className="border-t pt-5"><NoticeForm to={account} /></div>
                        </>
                    )}
                </div>
            </Sheet>
            <ConfirmDialog open={confirming === 'role'} onOpenChange={open => { if (!open) setConfirming(null); }} title={`¿Cambiar a ${ROLES[role].label}?`} confirmLabel="Cambiar rol" destructive={false} onConfirm={() => apply({ role })} busy={busy}>
                {account.full_name}: {ROLES[role].description}
            </ConfirmDialog>
            <ConfirmDialog open={confirming === 'ban'} onOpenChange={open => { if (!open) setConfirming(null); }} title={account.is_banned ? '¿Reactivar esta cuenta?' : '¿Suspender esta cuenta?'} confirmLabel={account.is_banned ? 'Reactivar' : 'Suspender'} destructive={!account.is_banned} onConfirm={() => apply({ is_banned: !account.is_banned })} busy={busy}>
                {account.is_banned ? 'Podrá entrar otra vez y su contenido vuelve a verse.' : 'Se cierra su sesión, no podrá entrar y su contenido deja de verse. Puedes reactivarla después.'}
            </ConfirmDialog>
        </>
    );
}

function Log() {
    const list = usePagedList<ModerationAction>('/moderation/log', 'actions');
    return <PagedList list={list} label="Bitácora" empty={<EmptyState icon={HistoryIcon} title="Sin registros" />}>{action => <ActionItem key={action.id} action={action} />}</PagedList>;
}

/** Aviso del equipo: a una cuenta o, sin `to`, a todas. */
function NoticeForm({ to }: { to?: Account }) {
    const { session } = useAuth();
    const toast = useToast();
    const [message, setMessage] = useState('');
    const [confirming, setConfirming] = useState(false);
    const [sending, setSending] = useState(false);

    const send = async () => {
        setSending(true);
        try {
            const { sent } = await api<{ sent: number }>('/admin/notifications', { method: 'POST', token: session?.access_token, body: JSON.stringify({ message: message.trim(), ...(to ? { target_type: 'user', user_id: to.id } : { target_type: 'global' }) }) });
            toast.success(sent === 1 ? 'Aviso enviado a 1 persona' : `Aviso enviado a ${sent} personas`);
            setMessage('');
            setConfirming(false);
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo enviar');
        } finally {
            setSending(false);
        }
    };
    const submit = (e: FormEvent) => { e.preventDefault(); if (to) void send(); else setConfirming(true); };

    return (
        <form onSubmit={submit} className="space-y-3">
            <Field className="gap-2">
                <FieldLabel htmlFor="notice">{to ? 'Enviar aviso' : 'Aviso para toda la comunidad'}</FieldLabel>
                <Textarea id="notice" value={message} onChange={e => setMessage(e.target.value)} maxLength={500} rows={4} />
                <FieldDescription>Llega a sus notificaciones y, a quien no lo haya desactivado, por correo.</FieldDescription>
            </Field>
            <Button type="submit" variant={to ? 'outline' : 'default'} disabled={!message.trim() || sending}>{sending ? <Spinner /> : 'Enviar aviso'}</Button>
            <ConfirmDialog open={confirming} onOpenChange={setConfirming} title="¿Enviar a todas las cuentas?" confirmLabel="Enviar a todas" destructive={false} onConfirm={send} busy={sending}>
                No se puede deshacer. Se enviará: «{message.trim()}»
            </ConfirmDialog>
        </form>
    );
}
