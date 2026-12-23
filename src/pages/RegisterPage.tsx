import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout, authLink } from '@/components/auth/AuthLayout';
import { toEmail } from '@/components/auth/email';
import { EmailField, FormError, GoogleButton, PasswordField } from '@/components/auth/fields';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { isValidPassword } from '@/lib/password';

export function RegisterPage() {
    const { signUp } = useAuth();
    const [fullName, setFullName] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [accepted, setAccepted] = useState(false);
    const [error, setError] = useState('');
    const [done, setDone] = useState(false);
    const [loading, setLoading] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!isValidPassword(password)) return setError('Tu contraseña todavía no cumple las tres reglas.');
        if (!accepted) return setError('Para crear tu cuenta acepta los términos y el aviso de privacidad.');
        setError('');
        setLoading(true);
        try {
            await signUp(toEmail(username), password, fullName.trim());
            setDone(true);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta');
        } finally {
            setLoading(false);
        }
    };

    if (done) {
        return (
            <AuthLayout title="Revisa tu correo" description={<>Mandamos un enlace a <strong className="break-all text-foreground">{toEmail(username)}</strong>. Ábrelo para activar tu cuenta. Si no lo ves, busca en correo no deseado.</>}>
                <Button asChild size="lg" className="w-full"><Link to="/login">Ya lo confirmé, entrar</Link></Button>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title="Crea tu cuenta"
            description="Solo necesitas tu correo de ITSON."
            back={{ to: '/', label: 'Inicio' }}
            footer={<>¿Ya tienes cuenta? <Link to="/login" className={authLink}>Entra</Link></>}
        >
            <form onSubmit={submit}>
                <FieldGroup className="gap-5">
                    <FormError>{error}</FormError>
                    <Field className="gap-2">
                        <FieldLabel htmlFor="name">Nombre completo</FieldLabel>
                        <Input id="name" name="name" autoComplete="name" value={fullName} onChange={e => setFullName(e.target.value)} maxLength={80} required className="h-11 md:text-base" />
                    </Field>
                    <EmailField value={username} onChange={setUsername} />
                    <PasswordField value={password} onChange={setPassword} isNew />
                    <label className="flex cursor-pointer items-start gap-3 text-sm">
                        <input type="checkbox" checked={accepted} onChange={e => setAccepted(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-primary" />
                        <span>
                            Acepto los <Link to="/terms" target="_blank" className={authLink}>términos</Link> y el{' '}
                            <Link to="/privacy" target="_blank" className={authLink}>aviso de privacidad</Link>.
                        </span>
                    </label>
                    <Button type="submit" size="lg" disabled={loading || !fullName.trim() || !username || !password}>{loading ? <Spinner label="Creando cuenta" /> : 'Crear cuenta'}</Button>
                    <GoogleButton onError={setError} />
                </FieldGroup>
            </form>
        </AuthLayout>
    );
}
