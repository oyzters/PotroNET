import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { toEmail } from '@/components/auth/email';
import { EmailField, FormError } from '@/components/auth/fields';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';

export function ForgotPasswordPage() {
    const { forgotPassword } = useAuth();
    const [username, setUsername] = useState('');
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState('');

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await forgotPassword(toEmail(username));
            setSent(true);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo enviar el correo');
        } finally {
            setLoading(false);
        }
    };

    if (sent) {
        return (
            <AuthLayout title="Revisa tu correo" description={<>Si hay una cuenta con <strong className="break-all text-foreground">{toEmail(username)}</strong>, te llegará un enlace para elegir otra contraseña. Vence en 1 hora.</>}>
                <Button asChild size="lg" variant="outline" className="w-full"><Link to="/login">Volver a entrar</Link></Button>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="Recupera tu contraseña" description="Te mandamos un enlace para elegir otra." back={{ to: '/login', label: 'Entrar' }}>
            <form onSubmit={submit}>
                <FieldGroup className="gap-5">
                    <FormError>{error}</FormError>
                    <EmailField value={username} onChange={setUsername} />
                    <Button type="submit" size="lg" disabled={loading || !username}>{loading ? <Spinner label="Enviando" /> : 'Enviar enlace'}</Button>
                </FieldGroup>
            </form>
        </AuthLayout>
    );
}
