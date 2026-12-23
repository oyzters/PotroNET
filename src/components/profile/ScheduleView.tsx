import { useCallback, useEffect, useState } from 'react';
import { CalendarIcon, CloudOffIcon, LockIcon, PlusIcon, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Sheet } from '@/components/ui/Sheet';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { ScheduleBlockSheet } from './ScheduleBlockSheet';
import { COLORS, DAYS, shortTime, toMinutes, WEEKDAYS, type ScheduleBlock, type ScheduleDraft } from './scheduleTypes';

type Visibility = 'public' | 'followers' | 'private';
const WHO: Record<Visibility, string> = { public: 'Lo ve cualquiera en PotroNET', followers: 'Lo ve quien te sigue', private: 'Solo lo ves tú' };
const HOUR_HEIGHT = 52;

interface Loaded { blocks: ScheduleBlock[]; visibility: Visibility; blocked: boolean }

export function ScheduleView({ userId, isOwnProfile, token }: { userId: string; isOwnProfile: boolean; token: string }) {
    const [loaded, setLoaded] = useState<Loaded | null>(null);
    const [failed, setFailed] = useState(false);
    /** Clase abierta, o el hueco donde se agrega una nueva. */
    const [open, setOpen] = useState<{ block: ScheduleBlock | null; day: number; start: string } | null>(null);

    const load = useCallback(() => {
        api<{ schedules: ScheduleBlock[]; visibility: Visibility; blocked: boolean }>(`/schedules?user_id=${userId}`, { token })
            .then(data => { setLoaded({ blocks: data.schedules, visibility: data.visibility, blocked: data.blocked }); setFailed(false); })
            .catch(() => setFailed(true));
    }, [userId, token]);
    useEffect(load, [load]);

    if (failed) return <EmptyState icon={CloudOffIcon} title="No se pudo cargar" description="Revisa tu conexión." action={<Button variant="outline" onClick={load}>Reintentar</Button>} />;
    if (!loaded) return <ListSkeleton count={4} />;
    if (loaded.blocked) return <Locked icon={LockIcon} followers={loaded.visibility === 'followers'} />;

    const { blocks } = loaded;
    const add = (day = 1, start = '07:00') => setOpen({ block: null, day, start });
    const close = () => setOpen(null);
    const setBlocks = (change: (blocks: ScheduleBlock[]) => ScheduleBlock[]) => { setLoaded(prev => prev && { ...prev, blocks: change(prev.blocks) }); close(); };

    const save = async (draft: ScheduleDraft) => {
        const id = open?.block?.id;
        const { schedule } = await api<{ schedule: ScheduleBlock }>(id ? `/schedules/${id}` : '/schedules', { method: id ? 'PATCH' : 'POST', token, body: JSON.stringify(draft) });
        setBlocks(prev => [...prev.filter(b => b.id !== schedule.id), schedule]);
    };
    const remove = async (id: string) => {
        await api(`/schedules/${id}`, { method: 'DELETE', token });
        setBlocks(prev => prev.filter(b => b.id !== id));
    };
    const show = (block: ScheduleBlock) => setOpen({ block, day: block.day_of_week, start: block.start_time });

    if (blocks.length === 0 && !open) return isOwnProfile
        ? <EmptyState icon={CalendarIcon} title="Arma tu horario" description="Agrega tus clases y encuentra a tus amigos en las horas libres." action={<Button onClick={() => add()}><PlusIcon /> Agregar clase</Button>} />
        : <EmptyState icon={CalendarIcon} title="Sin horario" description="Aún no ha agregado sus clases." />;

    return (
        <>
            {isOwnProfile && (
                <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
                    <p className="text-sm text-muted-foreground">{WHO[loaded.visibility]}. Cámbialo en Editar perfil.</p>
                    <Button size="sm" onClick={() => add()}><PlusIcon /> Agregar</Button>
                </div>
            )}
            <div className="sm:hidden"><DayList blocks={blocks} onOpen={show} /></div>
            <div className="hidden sm:block"><WeekGrid blocks={blocks} onOpen={show} onAdd={isOwnProfile ? add : undefined} /></div>

            {open && isOwnProfile && <ScheduleBlockSheet {...open} onClose={close} onSave={save} onDelete={open.block ? () => remove(open.block!.id) : undefined} />}
            {open?.block && !isOwnProfile && (
                <Sheet open onOpenChange={next => { if (!next) close(); }} title={open.block.subject_name} size="sm">
                    <dl className="divide-y px-4 text-sm">
                        {[
                            ['Cuándo', `${DAYS[open.block.day_of_week]}, de ${shortTime(open.block.start_time)} a ${shortTime(open.block.end_time)}`],
                            ['Salón', open.block.classroom], ['Profesor', open.block.professor], ['Nota', open.block.notes],
                        ].filter(([, value]) => value).map(([label, value]) => (
                            <div key={label} className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">{label}</dt><dd className="text-right font-medium [overflow-wrap:anywhere]">{value}</dd></div>
                        ))}
                    </dl>
                </Sheet>
            )}
        </>
    );
}

function Locked({ icon, followers }: { icon: LucideIcon; followers: boolean }) {
    return <EmptyState icon={icon} title={followers ? 'Solo para seguidores' : 'Horario privado'} description={followers ? 'Sigue a esta persona para ver sus clases.' : 'Esta persona prefiere no mostrarlo.'} />;
}

const ofDay = (blocks: ScheduleBlock[], day: number) => blocks.filter(b => b.day_of_week === day).sort((a, b) => toMinutes(a.start_time) - toMinutes(b.start_time));

function DayList({ blocks, onOpen }: { blocks: ScheduleBlock[]; onOpen: (block: ScheduleBlock) => void }) {
    const today = new Date().getDay();
    return WEEKDAYS.map(day => {
        const items = ofDay(blocks, day);
        if (items.length === 0) return null;
        return (
            <section key={day} aria-label={DAYS[day]} className="px-4 pt-5 last:pb-6">
                <h3 className="font-display text-lg">{DAYS[day]}{day === today && <span className="ml-2 font-sans text-sm font-medium not-italic text-primary">Hoy</span>}</h3>
                <ul className="mt-1 divide-y">
                    {items.map(block => (
                        <li key={block.id}>
                            <button type="button" onClick={() => onOpen(block)} className="flex w-full items-stretch gap-3 py-2.5 text-left">
                                <span className="w-12 shrink-0 text-sm tabular-nums"><span className="block font-semibold">{shortTime(block.start_time)}</span><span className="text-muted-foreground">{shortTime(block.end_time)}</span></span>
                                <span className={cn('w-1 shrink-0 rounded-full', COLORS[block.color].className)} aria-hidden="true" />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium">{block.subject_name}</span>
                                    <span className="block truncate text-sm text-muted-foreground">{[block.classroom, block.professor].filter(Boolean).join(' · ') || 'Sin salón'}</span>
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            </section>
        );
    });
}

function WeekGrid({ blocks, onOpen, onAdd }: { blocks: ScheduleBlock[]; onOpen: (block: ScheduleBlock) => void; onAdd?: (day: number, start: string) => void }) {
    // De la primera a la última clase, con al menos una mañana completa a la vista
    const from = Math.min(8, ...blocks.map(b => Math.floor(toMinutes(b.start_time) / 60)));
    const to = Math.max(14, ...blocks.map(b => Math.ceil(toMinutes(b.end_time) / 60)));
    const hours = Array.from({ length: to - from }, (_, i) => from + i);
    const top = (time: string) => ((toMinutes(time) - from * 60) / 60) * HOUR_HEIGHT;

    return (
        <div className="grid grid-cols-[3rem_repeat(5,minmax(0,1fr))] pb-6 pr-4">
            <span />
            {WEEKDAYS.map(day => <h3 key={day} className={cn('border-b py-2 text-center text-sm font-semibold', day === new Date().getDay() && 'text-primary')}>{DAYS[day]}</h3>)}
            <div className="relative" style={{ height: hours.length * HOUR_HEIGHT }} aria-hidden="true">
                {hours.map((hour, i) => <span key={hour} className="absolute right-2 -translate-y-1/2 text-xs tabular-nums text-muted-foreground" style={{ top: i * HOUR_HEIGHT || 8 }}>{hour}:00</span>)}
            </div>
            {WEEKDAYS.map(day => (
                <div key={day} className="relative border-l last:border-r" style={{ height: hours.length * HOUR_HEIGHT }}>
                    {hours.map((hour, i) => {
                        const start = `${String(hour).padStart(2, '0')}:00`;
                        const cell = 'absolute inset-x-0 border-b';
                        const style = { top: i * HOUR_HEIGHT, height: HOUR_HEIGHT };
                        // Con el teclado se agrega desde el botón: 60 paradas de tabulador estorban
                        return onAdd
                            ? <button key={hour} type="button" tabIndex={-1} aria-label={`Agregar clase el ${DAYS[day].toLowerCase()} a las ${start}`} onClick={() => onAdd(day, start)} className={cn(cell, 'transition-colors hover:bg-tint')} style={style} />
                            : <span key={hour} className={cell} style={style} />;
                    })}
                    {ofDay(blocks, day).map(block => (
                        <button
                            key={block.id}
                            type="button"
                            onClick={() => onOpen(block)}
                            className={cn('absolute inset-x-0.5 overflow-hidden rounded-md px-1.5 py-1 text-left text-xs text-white', COLORS[block.color].className)}
                            style={{ top: top(block.start_time) + 1, height: Math.max(top(block.end_time) - top(block.start_time) - 2, 20) }}
                        >
                            <span className="line-clamp-2 font-semibold leading-tight">{block.subject_name}</span>
                            <span className="block tabular-nums">{shortTime(block.start_time)}<span className="sr-only"> a {shortTime(block.end_time)}</span></span>
                            {block.classroom && <span className="block truncate">{block.classroom}</span>}
                        </button>
                    ))}
                </div>
            ))}
        </div>
    );
}
