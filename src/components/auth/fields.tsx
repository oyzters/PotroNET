import { useState, type ReactNode } from 'react';
import { CheckIcon, EyeIcon, EyeOffIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { PASSWORD_RULES } from '@/lib/password';
import { cn } from '@/lib/utils';
import { EMAIL_DOMAIN } from './email';

export function FormError({ children }: { children?: ReactNode }) {
    if (!children) return null;
    return <p role="alert" className="border-l-4 border-destructive bg-destructive/10 px-3 py-2.5 text-sm">{children}</p>;
}

/** Solo se escribe la parte de antes de la arroba; si se pega el correo completo, se recorta. */
export function EmailField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    return (
        <Field className="gap-2">
            <FieldLabel htmlFor="email">Correo institucional</FieldLabel>
            <div className="flex h-11 items-center rounded-lg border border-input bg-background transition-[color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                <input
                    id="email"
                    name="username"
                    value={value}
                    onChange={e => onChange(e.target.value.replace(/\s/g, '').split('@')[0].toLowerCase())}
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-describedby="email-domain"
                    placeholder="nombre.apellido"
                    required
                    className="h-full min-w-0 flex-1 bg-transparent pl-3 text-base outline-none placeholder:text-muted-foreground"
                />
                <span id="email-domain" className="shrink-0 pl-1 pr-3 text-sm text-muted-foreground">{EMAIL_DOMAIN}</span>
            </div>
        </Field>
    );
}

interface PasswordFieldProps {
    value: string;
    onChange: (value: string) => void;
    label?: string;
    /** Contraseña nueva: muestra las reglas y le avisa al gestor de contraseñas. */
    isNew?: boolean;
    action?: ReactNode;
}

export function PasswordField({ value, onChange, label = 'Contraseña', isNew, action }: PasswordFieldProps) {
    const [visible, setVisible] = useState(false);
    return (
        <Field className="gap-2">
            <div className="flex items-center justify-between">
                <FieldLabel htmlFor="password">{label}</FieldLabel>
                {action}
            </div>
            <div className="relative">
                <Input
                    id="password"
                    name="password"
                    type={visible ? 'text' : 'password'}
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    autoComplete={isNew ? 'new-password' : 'current-password'}
                    aria-describedby={isNew ? 'password-rules' : undefined}
                    required
                    className="h-11 pr-11 md:text-base"
                />
                <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1" onClick={() => setVisible(v => !v)} aria-pressed={visible} aria-label="Mostrar contraseña">
                    {visible ? <EyeOffIcon /> : <EyeIcon />}
                </Button>
            </div>
            {isNew && (
                <ul id="password-rules" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {PASSWORD_RULES.map(rule => {
                        const ok = rule.ok(value);
                        return (
                            <li key={rule.label} className={cn('flex items-center gap-1.5', ok ? 'text-foreground' : 'text-muted-foreground')}>
                                {/* El nodo del trazo se llena al cumplirse */}
                                <span className={cn('flex size-4 items-center justify-center rounded-full border-2', ok ? 'border-primary bg-primary text-primary-foreground' : 'border-input')}>
                                    {ok && <CheckIcon className="size-3" strokeWidth={3.5} aria-hidden="true" />}
                                </span>
                                {rule.label}
                                {ok && <span className="sr-only">, listo</span>}
                            </li>
                        );
                    })}
                </ul>
            )}
        </Field>
    );
}

export function GoogleButton({ onError }: { onError: (message: string) => void }) {
    const { signInWithGoogle } = useAuth();
    return (
        <>
            <div className="flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">o</div>
            <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => signInWithGoogle().catch(() => onError('No se pudo abrir Google. Intenta de nuevo.'))}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Google con tu correo de ITSON
            </Button>
        </>
    );
}
