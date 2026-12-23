import { Link } from 'react-router-dom';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/Spinner';
import { useEmailToken } from '@/hooks/useEmailToken';

export function VerifyEmailPage() {
    const link = useEmailToken('signup');

    if (link === 'loading') {
        return <AuthLayout title="Confirmando tu correo"><Spinner className="size-6" label="Confirmando" /></AuthLayout>;
    }
    if (link === 'invalid') {
        return (
            <AuthLayout title="Este enlace ya no sirve" description="Venció o ya se usó. Si tu cuenta ya está activa, solo entra. Si no, al entrar podrás pedir otro.">
                <Button asChild size="lg" className="w-full"><Link to="/login">Entrar</Link></Button>
            </AuthLayout>
        );
    }
    // El enlace ya inició la sesión: no hace falta volver a escribir la contraseña
    return (
        <AuthLayout title="Tu cuenta está activa" description="Falta un paso: dinos qué estudias para mostrarte a tu gente.">
            <Button asChild size="lg" className="w-full"><Link to="/onboarding">Completar mi perfil</Link></Button>
        </AuthLayout>
    );
}
