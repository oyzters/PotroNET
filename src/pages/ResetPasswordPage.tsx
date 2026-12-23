import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { FormError, PasswordField } from '@/components/auth/fields';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/Spinner';
import { useEmailToken } from '@/hooks/useEmailToken';
import { isValidPassword } from '@/lib/password';
import { supabase } from '@/lib/supabase';

export function ResetPasswordPage() {
    const link = useEmailToken('recovery');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [done, setDone] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!isValidPassword(password)) return setError('Tu contraseña todavía no cumple las tres reglas.');
        setError('');
        setLoading(true);
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) {
            setError(updateError.code === 'same_password' ? 'Es la misma contraseña que ya tenías. Elige otra.' : 'No se pudo guardar. Pide un enlace nuevo e intenta otra vez.');
        } else {
            // Cierra también las sesiones de otros dispositivos: quizá la cambia porque alguien más entró
            await supabase.auth.signOut({ scope: 'global' });
            setDone(true);
        }
        setLoading(false);
    };

    if (done) {
        return (
            <AuthLayout title="Contraseña cambiada" description="Cerramos tus sesiones en todos los dispositivos. Entra con la nueva.">
                <Button asChild size="lg" className="w-full"><Link to="/login">Entrar</Link></Button>
            </AuthLayout>
        );
    }
    if (link === 'loading') {
        return <AuthLayout title="Revisando tu enlace"><Spinner className="size-6" label="Revisando" /></AuthLayout>;
    }
    if (link === 'invalid') {
        return (
            <AuthLayout title="Este enlace ya no sirve" description="Venció o ya se usó. Pide otro y ábrelo antes de una hora.">
                <Button asChild size="lg" className="w-full"><Link to="/forgot-password">Pedir otro enlace</Link></Button>
            </AuthLayout>
        );
    }
    return (
        <AuthLayout title="Elige tu contraseña nueva">
            <form onSubmit={submit}>
                <FieldGroup className="gap-5">
                    <FormError>{error}</FormError>
                    <PasswordField value={password} onChange={setPassword} label="Contraseña nueva" isNew />
                    <Button type="submit" size="lg" disabled={loading || !password}>{loading ? <Spinner label="Guardando" /> : 'Guardar contraseña'}</Button>
                </FieldGroup>
            </form>
        </AuthLayout>
    );
}
