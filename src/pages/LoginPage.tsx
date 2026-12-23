import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout, authLink } from '@/components/auth/AuthLayout';
import { toEmail } from '@/components/auth/email';
import { EmailField, FormError, GoogleButton, PasswordField } from '@/components/auth/fields';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';

/** Google regresa aquí con el error en la dirección cuando la cuenta no es institucional. */
function googleError(search: string, hash: string) {
    const failed = [search, hash.replace(/^#/, '?')].some(part => new URLSearchParams(part).has('error'));
    return failed ? 'No pudimos entrar con esa cuenta de Google. Usa la de tu correo @potros.itson.edu.mx.' : '';
}

export function LoginPage() {
    const { signIn, resendVerification } = useAuth();
    const navigate = useNavigate();
    const { search, hash } = useLocation();
    const [params] = useSearchParams();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(() => googleError(search, hash));
    const [loading, setLoading] = useState(false);
    const [unverified, setUnverified] = useState(false);
    const [resent, setResent] = useState('');
    const email = toEmail(username);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await signIn(email, password);
            navigate('/feed');
        } catch (err) {
            const message = err instanceof Error ? err.message : 'No se pudo iniciar sesión';
            if (message === 'EMAIL_NOT_VERIFIED') setUnverified(true);
            else setError(message);
        } finally {
            setLoading(false);
        }
    };

    const resend = async () => {
        setError('');
        setLoading(true);
        try {
            setResent(await resendVerification(email));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo reenviar el correo');
        } finally {
            setLoading(false);
        }
    };

    if (unverified) {
        return (
            <AuthLayout title="Falta confirmar tu correo" description={<>Te mandamos un enlace a <strong className="break-all text-foreground">{email}</strong>. Ábrelo para activar tu cuenta.</>}>
                <div className="flex flex-col gap-4">
                    <FormError>{error}</FormError>
                    {resent
                        ? <p role="status">{resent}</p>
                        : <Button size="lg" variant="outline" onClick={resend} disabled={loading}>{loading ? <Spinner label="Enviando" /> : 'Reenviar el enlace'}</Button>}
                    <Button size="lg" onClick={() => { setUnverified(false); setResent(''); }}>Ya lo confirmé, entrar</Button>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title="Entra a tu cuenta"
            description={params.get('verified') === 'true' ? 'Tu correo quedó confirmado. Ya puedes entrar.' : undefined}
            back={{ to: '/', label: 'Inicio' }}
            footer={<>¿Aún no tienes cuenta? <Link to="/register" className={authLink}>Crea una</Link></>}
        >
            <form onSubmit={submit}>
                <FieldGroup className="gap-5">
                    <FormError>{error}</FormError>
                    <EmailField value={username} onChange={setUsername} />
                    <PasswordField value={password} onChange={setPassword} action={<Link to="/forgot-password" className={`text-sm ${authLink}`}>¿La olvidaste?</Link>} />
                    <Button type="submit" size="lg" disabled={loading || !username || !password}>{loading ? <Spinner label="Entrando" /> : 'Entrar'}</Button>
                    <GoogleButton onError={setError} />
                </FieldGroup>
            </form>
        </AuthLayout>
    );
}
