import { Link } from 'react-router-dom';
import { Traces } from '@/components/brand/Traces';
import { Wordmark } from '@/components/brand/Wordmark';
import { Button } from '@/components/ui/button';

const CAREERS = [
    'Administración', 'Empresas Turísticas', 'Administración Estratégica', 'Arquitectura', 'Ciencias de la Educación', 'Ejercicio Físico',
    'Comunicación y Medios Digitales', 'Contaduría Pública', 'Contaduría Mixta', 'Cultura Física y Deporte', 'Diseño Gráfico', 'Derecho',
    'Economía y Finanzas', 'Educación Artística', 'Educación Infantil', 'Educación Inicial', 'Emprendimiento e Innovación', 'Enfermería',
    'Gastronomía', 'Mercadotecnia', 'Nutrición', 'Psicología', 'Tecnología de Alimentos', 'Biosistemas', 'Biotecnología', 'Ciencias Ambientales',
    'Civil', 'Electromecánica', 'Electrónica', 'Industrial y de Sistemas', 'Logística', 'Manufactura', 'Mecatrónica', 'Química', 'Software',
    'Veterinaria y Zootecnia', 'Desarrollo Infantil',
];

const FEATURES = [
    {
        image: 'feed',
        alt: 'Inicio de PotroNET con historias y publicaciones',
        title: 'Lo que pasa hoy en el campus',
        text: 'Pide apuntes antes del examen, avisa del evento de tu carrera o sube una historia que solo ven tus amigos y se borra en 24 horas.',
    },
    {
        image: 'profes',
        alt: 'Lista de profesores con su calificación',
        title: 'Conoce al profe antes de inscribirte',
        text: 'Lee cómo enseña y cómo evalúa, según quienes ya llevaron la clase. Cuando te toque reseñar, tu nombre no aparece.',
    },
    {
        image: 'mapa',
        alt: 'Mapa curricular con las materias por semestre',
        title: 'Mira cuánto te falta para acabar',
        text: 'Marca las materias que ya pasaste y ten claro qué sigue. También guarda tu horario para compartirlo con quien tú quieras.',
    },
];

const MORE = [
    { title: 'Tutorías', text: 'Encuentra a quien ya pasó la materia que se te atoró, u ofrece ayuda con las que dominas.' },
    { title: 'Recursos', text: 'Apuntes, guías y enlaces ordenados por materia.' },
    { title: 'Mensajes', text: 'Escríbele a tus compañeros sin andar pidiendo números.' },
];

const INSTALL = [
    { title: 'Abre potronet.com', text: 'En Safari si usas iPhone, en Chrome si usas Android.' },
    { title: 'Toca compartir', text: 'En Android está en el menú de los tres puntos.' },
    { title: 'Agrega a inicio', text: 'Queda con su ícono, como cualquier otra app.' },
];

const onBrand = 'corner-cut inline-flex h-12 items-center px-6 font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-electric';

export function LandingPage() {
    return (
        <div className="overflow-x-clip">
            <section className="relative flex min-h-[min(100svh,60rem)] flex-col overflow-hidden bg-cobalt text-white">
                <Traces seed="portada-red" height={360} className="text-cobalt-line max-md:hidden" />
                <Traces seed="entrada-potro" height={900} className="top-1/2 h-1/2 text-cobalt-line md:hidden" />
                <header className="relative z-10 mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-5 sm:px-8">
                    <Wordmark onBrand className="h-7 sm:h-8" />
                    <Link to="/login" className={`${onBrand} h-11 px-5 hover:bg-white hover:text-ink`}>Entrar</Link>
                </header>
                <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pt-8 sm:px-8 md:my-auto md:pb-24 md:pt-0">
                    <h1 className="max-w-[9ch] font-display text-[clamp(3.25rem,8.5vw,7.5rem)] leading-[0.95]">La red de los potros</h1>
                    <p className="mt-6 max-w-[34ch] text-lg text-pretty text-white/90 md:text-xl">Tus compañeros, tus profes y tus materias en un solo lugar. Solo entra quien tiene correo de ITSON.</p>
                    <Link to="/register" className={`${onBrand} mt-8 bg-white text-ink hover:bg-electric`}>Crear mi cuenta</Link>
                </div>
                <img src="/brand/potro.svg" alt="" fetchPriority="high" className="pointer-events-none relative mt-6 w-[135%] max-w-none self-start max-md:-mb-32 md:absolute md:-bottom-[16%] md:-right-[4%] md:w-[min(56rem,58vw)]" />
            </section>

            <section aria-labelledby="careers" className="border-b">
                <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-24">
                    <h2 id="careers" className="font-display text-3xl md:text-4xl">{CAREERS.length} carreras, una sola red</h2>
                    <ul className="mt-8 font-display text-lg leading-relaxed text-primary md:text-2xl md:leading-relaxed">
                        {CAREERS.map(career => (
                            <li key={career} className="inline after:mx-2.5 after:inline-block after:size-2.5 after:rounded-full after:border-2 after:border-signal last:after:hidden md:after:mx-3.5">{career}{' '}</li>
                        ))}
                    </ul>
                </div>
            </section>

            <section aria-label="Qué puedes hacer" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-28">
                <ol className="flex flex-col gap-20 md:gap-32">
                    {FEATURES.map(feature => (
                        <li key={feature.image} className="group grid items-center gap-8 md:grid-cols-2 md:gap-16">
                            <div className="md:group-even:order-2">
                                <h2 className="max-w-[14ch] font-display text-4xl text-balance md:text-6xl">{feature.title}</h2>
                                <p className="mt-5 max-w-[46ch] text-lg text-pretty text-muted-foreground">{feature.text}</p>
                            </div>
                            <div className="corner-cut-lg relative overflow-hidden bg-cobalt px-10 pt-10 text-cobalt-line md:px-20 md:pt-16">
                                <Traces seed={`app-${feature.image}`} height={420} />
                                <picture>
                                    <source srcSet={`/brand/app-${feature.image}-oscuro.webp`} media="(prefers-color-scheme: dark)" />
                                    <img src={`/brand/app-${feature.image}.webp`} alt={feature.alt} width={780} height={1000} loading="lazy" className="relative mx-auto block h-auto w-full max-w-sm rounded-t-2xl border border-b-0 border-ink/20" />
                                </picture>
                            </div>
                        </li>
                    ))}
                </ol>
            </section>

            <section aria-label="También en PotroNET" className="border-y">
                <div className="mx-auto grid max-w-7xl px-5 sm:px-8 md:grid-cols-3 md:divide-x">
                    {MORE.map(item => (
                        <div key={item.title} className="py-8 max-md:border-b max-md:last:border-b-0 md:px-8 md:py-14 md:first:pl-0">
                            <h2 className="font-display text-2xl">{item.title}</h2>
                            <p className="mt-2 text-pretty text-muted-foreground">{item.text}</p>
                        </div>
                    ))}
                </div>
            </section>

            <section aria-labelledby="install" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-28">
                <h2 id="install" className="font-display text-3xl md:text-5xl">Llévala en tu celular</h2>
                <p className="mt-3 text-lg text-muted-foreground">Se instala desde el navegador, sin tienda de aplicaciones.</p>
                {/* Una línea del circuito: cada paso es un nodo */}
                <ol className="mt-10 grid gap-8 max-md:border-l-[3px] max-md:border-signal max-md:pl-7 md:grid-cols-3 md:gap-10 md:border-t-[3px] md:border-signal">
                    {INSTALL.map(step => (
                        <li key={step.title} className="relative md:pt-7">
                            <span className="absolute size-5 rounded-full border-[3px] border-signal bg-background max-md:-left-[39.5px] max-md:top-1 md:-top-[11.5px] md:left-0" aria-hidden="true" />
                            <h3 className="font-display text-xl">{step.title}</h3>
                            <p className="mt-1 text-pretty text-muted-foreground">{step.text}</p>
                        </li>
                    ))}
                </ol>
                <Button asChild size="lg" className="mt-12 h-12 px-6 text-base"><Link to="/register">Crear mi cuenta</Link></Button>
            </section>

            <footer className="relative overflow-hidden bg-ink text-white">
                <Traces seed="pie" height={200} className="text-ink-line" />
                <div className="relative mx-auto max-w-7xl px-5 pt-14 sm:px-8">
                    <nav aria-label="Legal" className="-mx-2 flex flex-wrap gap-x-2 text-sm font-medium">
                        <Link to="/guidelines" className="flex h-11 items-center px-2 hover:text-electric">Normas</Link>
                        <Link to="/terms" className="flex h-11 items-center px-2 hover:text-electric">Términos</Link>
                        <Link to="/privacy" className="flex h-11 items-center px-2 hover:text-electric">Privacidad</Link>
                        <a href="mailto:soporte@potronet.com" className="flex h-11 items-center px-2 hover:text-electric">soporte@potronet.com</a>
                    </nav>
                    <p className="mt-3 max-w-[60ch] text-sm text-white/75">Hecho por estudiantes. PotroNET es un proyecto independiente, sin relación oficial con el Instituto Tecnológico de Sonora.</p>
                    <Wordmark onBrand className="-mb-[3%] mt-12 h-auto w-full" />
                </div>
            </footer>
        </div>
    );
}
