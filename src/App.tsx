import { lazy, Suspense, useEffect, type ComponentType, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ComposerProvider } from '@/contexts/ComposerContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { UnreadProvider } from '@/contexts/UnreadContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { Spinner } from '@/components/ui/Spinner';
import { useRole } from '@/hooks/useRole';
import { backgroundOf } from '@/lib/overlay';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { FeedPage } from '@/pages/FeedPage';

/* El resto de las pantallas se descarga al entrar, no en la primera carga. */
function page<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
    return lazy(() => load().then(module => ({ default: module[name] })));
}
const RegisterPage = page(() => import('@/pages/RegisterPage'), 'RegisterPage');
const PostPage = page(() => import('@/pages/PostPage'), 'PostPage');
const PostOverlay = page(() => import('@/pages/PostPage'), 'PostOverlay');
const ReelsPage = page(() => import('@/pages/ReelsPage'), 'ReelsPage');
const ReelsOverlay = page(() => import('@/pages/ReelsPage'), 'ReelsOverlay');
const ProfilePage = page(() => import('@/pages/ProfilePage'), 'ProfilePage');
const TermsPage = page(() => import('@/pages/TermsPage'), 'TermsPage');
const PrivacyPage = page(() => import('@/pages/PrivacyPage'), 'PrivacyPage');
const GuidelinesPage = page(() => import('@/pages/GuidelinesPage'), 'GuidelinesPage');
const RankingPage = page(() => import('@/pages/RankingPage'), 'RankingPage');
const SearchPage = page(() => import('@/pages/SearchPage'), 'SearchPage');
const ProfessorsPage = page(() => import('@/pages/ProfessorsPage'), 'ProfessorsPage');
const ProfessorDetailPage = page(() => import('@/pages/ProfessorDetailPage'), 'ProfessorDetailPage');
const TutoringPage = page(() => import('@/pages/TutoringPage'), 'TutoringPage');
const ResourcesPage = page(() => import('@/pages/ResourcesPage'), 'ResourcesPage');
const RoadmapPage = page(() => import('@/pages/RoadmapPage'), 'RoadmapPage');
const FriendsPage = page(() => import('@/pages/FriendsPage'), 'FriendsPage');
const MessagesPage = page(() => import('@/pages/MessagesPage'), 'MessagesPage');
const NotificationsPage = page(() => import('@/pages/NotificationsPage'), 'NotificationsPage');
const SettingsPage = page(() => import('@/pages/SettingsPage'), 'SettingsPage');
const OnboardingPage = page(() => import('@/pages/OnboardingPage'), 'OnboardingPage');
const ForgotPasswordPage = page(() => import('@/pages/ForgotPasswordPage'), 'ForgotPasswordPage');
const ResetPasswordPage = page(() => import('@/pages/ResetPasswordPage'), 'ResetPasswordPage');
const VerifyEmailPage = page(() => import('@/pages/VerifyEmailPage'), 'VerifyEmailPage');
const ModerationPage = page(() => import('@/pages/ModerationPage'), 'ModerationPage');
const SudoToolsPage = page(() => import('@/pages/SudoToolsPage'), 'SudoToolsPage');

function ScrollToTop() {
    const location = useLocation();
    const { pathname } = location;
    const overlay = !!backgroundOf(location);
    const navigationType = useNavigationType();

    // Al volver atrás el navegador conserva la posición; solo se sube al entrar a algo nuevo.
    // Lo que se abre encima no mueve la pantalla de abajo.
    useEffect(() => {
        if (navigationType !== 'POP' && !overlay) window.scrollTo(0, 0);
    }, [pathname, navigationType, overlay]);

    return null;
}

function FullScreenSpinner() {
    return (
        <div className="flex min-h-dvh items-center justify-center text-muted-foreground">
            <Spinner className="size-6" />
        </div>
    );
}

function RequireSession() {
    const { user, profile, loading } = useAuth();
    const { pathname } = useLocation();

    if (loading) return <FullScreenSpinner />;
    if (!user) return <Navigate to="/login" replace />;
    if (profile && !profile.career_id && pathname !== '/onboarding') return <Navigate to="/onboarding" replace />;
    return <Outlet />;
}

function RequireGuest() {
    const { user, loading } = useAuth();
    if (loading) return <FullScreenSpinner />;
    if (user) return <Navigate to="/feed" replace />;
    return <Outlet />;
}

function RequireRole({ role, children }: { role: 'moderator' | 'sudo'; children: ReactNode }) {
    const { isModerator, isSudo } = useRole();
    const { profile } = useAuth();
    if (!profile) return null;
    if (role === 'sudo' ? !isSudo : !isModerator) return <Navigate to="/feed" replace />;
    return <>{children}</>;
}

function AppRoutes() {
    const location = useLocation();
    const background = backgroundOf(location);
    return (
        <>
        <Suspense fallback={<FullScreenSpinner />}>
            <Routes location={background ?? location}>
                <Route element={<RequireGuest />}>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                </Route>
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/guidelines" element={<GuidelinesPage />} />

                <Route element={<RequireSession />}>
                    <Route path="/onboarding" element={<OnboardingPage />} />
                    <Route element={<AppLayout />}>
                        <Route path="/messages" element={<MessagesPage />} />
                        <Route path="/messages/:userId" element={<MessagesPage />} />
                        <Route path="/post/:id" element={<PostPage />} />
                        <Route path="/feed" element={<FeedPage />} />
                        <Route path="/profile/:id" element={<ProfilePage />} />
                        <Route path="/reels" element={<ReelsPage />} />
                        <Route path="/search" element={<SearchPage />} />
                        <Route path="/professors" element={<ProfessorsPage />} />
                        <Route path="/professors/:id" element={<ProfessorDetailPage />} />
                        <Route path="/tutoring" element={<TutoringPage />} />
                        <Route path="/roadmap" element={<RoadmapPage />} />
                        <Route path="/roadmap/:userId" element={<RoadmapPage />} />
                        <Route path="/friends" element={<FriendsPage />} />
                        <Route path="/notifications" element={<NotificationsPage />} />
                        <Route path="/resources" element={<ResourcesPage />} />
                        <Route path="/rankings" element={<RankingPage />} />
                        <Route path="/settings" element={<SettingsPage />} />
                        {/* Los correos enlazan aquí */}
                        <Route path="/settings/notifications" element={<Navigate to="/settings" replace />} />
                        <Route path="/moderation" element={<RequireRole role="moderator"><ModerationPage /></RequireRole>} />
                        <Route path="/sudo-tools" element={<RequireRole role="sudo"><SudoToolsPage /></RequireRole>} />
                    </Route>
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </Suspense>
        {/* Aparte, para que cargarla no esconda la pantalla de abajo */}
        {background && (
            <Suspense fallback={null}>
                <Routes>
                    <Route element={<RequireSession />}>
                        <Route path="/post/:id" element={<PostOverlay />} />
                        <Route path="/reels" element={<ReelsOverlay />} />
                    </Route>
                </Routes>
            </Suspense>
        )}
        </>
    );
}

export function App() {
    return (
        <BrowserRouter>
            <ScrollToTop />
            <ThemeProvider>
                <ToastProvider>
                    <AuthProvider>
                        <SettingsProvider>
                            <UnreadProvider>
                                <ComposerProvider>
                                    <AppRoutes />
                                </ComposerProvider>
                            </UnreadProvider>
                        </SettingsProvider>
                    </AuthProvider>
                </ToastProvider>
            </ThemeProvider>
        </BrowserRouter>
    );
}

export default App;
