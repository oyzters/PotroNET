import { LegalLayout } from '@/components/legal/LegalLayout';

export function PrivacyPage() {
    return (
        <LegalLayout
            title="Aviso de privacidad"
            updated="Versión 1.0, marzo de 2026. Ciudad Obregón, Sonora, México."
            intro="Qué datos guardamos, para qué los usamos y cómo puedes pedir que los corrijamos o los borremos."
        >

            <section>
                <h2>1. Responsable del Tratamiento de Datos</h2>
                <p>
                    PotroNET es un proyecto independiente desarrollado por estudiantes, sin afiliación institucional alguna. Los Desarrolladores de PotroNET son los responsables del tratamiento de los datos personales recabados a través de la Plataforma, de conformidad con la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP) y su Reglamento.
                </p>
            </section>

            <section>
                <h2>2. Datos Personales Recabados</h2>
                <p>PotroNET recaba las siguientes categorías de datos personales:</p>
                <h3>2.1. Datos de Identificación</h3>
                <ul>
                    <li>Nombre completo y nombre de usuario.</li>
                    <li>Dirección de correo electrónico institucional (@potros.itson.edu.mx).</li>
                    <li>Fotografía de perfil (opcional).</li>
                </ul>
                <h3>2.2. Datos Académicos</h3>
                <ul>
                    <li>Carrera universitaria.</li>
                    <li>Semestre actual.</li>
                    <li>Materias cursadas y progreso académico registrado voluntariamente.</li>
                </ul>
                <h3>2.3. Datos de Uso</h3>
                <ul>
                    <li>Contenido publicado en la Plataforma (publicaciones, comentarios, evaluaciones).</li>
                    <li>Mensajes enviados a otros usuarios.</li>
                    <li>Datos de navegación: dirección IP, tipo de dispositivo, navegador y sistema operativo.</li>
                    <li>Cookies estrictamente necesarias para el funcionamiento de la sesión.</li>
                </ul>
            </section>

            <section>
                <h2>3. Finalidad del Tratamiento</h2>
                <p>Los datos personales recabados serán utilizados para las siguientes finalidades:</p>
                <h3>3.1. Finalidades Primarias (necesarias)</h3>
                <ul>
                    <li>Crear, administrar y autenticar la cuenta del usuario.</li>
                    <li>Verificar que el usuario es estudiante del ITSON mediante su correo institucional.</li>
                    <li>Proveer las funcionalidades de la Plataforma: red social, mensajería, evaluaciones de profesores, tutorías y mapa curricular.</li>
                    <li>Enviar notificaciones relacionadas con la actividad del usuario en la Plataforma.</li>
                </ul>
                <h3>3.2. Finalidades Secundarias (opcionales)</h3>
                <ul>
                    <li>Generar estadísticas anónimas de uso para mejorar la Plataforma.</li>
                    <li>Enviar comunicaciones sobre actualizaciones o nuevas funcionalidades.</li>
                </ul>
            </section>

            <section>
                <h2>4. Protección de los Datos</h2>
                <p>PotroNET implementa las siguientes medidas de seguridad para proteger los datos personales:</p>
                <ul>
                    <li><strong>Cifrado en tránsito:</strong> Todas las comunicaciones entre el usuario y la Plataforma se realizan mediante conexiones HTTPS cifradas.</li>
                    <li><strong>Mensajería privada:</strong> Los mensajes entre usuarios son privados y solo accesibles por los participantes de la conversación.</li>
                    <li><strong>Evaluaciones anónimas:</strong> Las calificaciones y reseñas de profesores se realizan de forma anónima, sin revelar la identidad del evaluador.</li>
                    <li><strong>Acceso restringido:</strong> Solo usuarios verificados con correo institucional pueden acceder a la Plataforma.</li>
                    <li><strong>Row-Level Security:</strong> Las políticas de seguridad a nivel de base de datos garantizan que cada usuario solo pueda acceder a la información que le corresponde.</li>
                </ul>
            </section>

            <section>
                <h2>5. Transferencia de Datos</h2>
                <p>
                    Los Desarrolladores se comprometen a <strong>no vender, alquilar, ceder ni compartir</strong> los datos personales de los usuarios con terceros para fines comerciales o publicitarios. Los datos podrán ser compartidos únicamente cuando sea requerido por autoridad competente mediante orden judicial o resolución administrativa debidamente fundada y motivada.
                </p>
            </section>

            <section>
                <h2>6. Derechos ARCO</h2>
                <p>
                    De conformidad con la LFPDPPP, el usuario tiene derecho a ejercer en todo momento sus derechos de:
                </p>
                <ul>
                    <li><strong>Acceso:</strong> Conocer qué datos personales tenemos sobre usted y cómo los tratamos.</li>
                    <li><strong>Rectificación:</strong> Solicitar la corrección de datos personales inexactos o incompletos.</li>
                    <li><strong>Cancelación:</strong> Solicitar la eliminación de sus datos personales de nuestros registros.</li>
                    <li><strong>Oposición:</strong> Oponerse al tratamiento de sus datos para finalidades específicas.</li>
                </ul>
                <p>
                    Para ejercer sus derechos ARCO, el usuario podrá enviar una solicitud al correo electrónico <a href="mailto:soporte@potronet.com">soporte@potronet.com</a>, indicando su nombre completo, nombre de usuario, el derecho que desea ejercer y una descripción clara de su solicitud. Se dará respuesta en un plazo máximo de 20 días hábiles.
                </p>
            </section>

            <section>
                <h2>7. Uso de Cookies</h2>
                <p>
                    PotroNET utiliza cookies estrictamente necesarias para mantener la sesión del usuario y garantizar el funcionamiento correcto de la Plataforma. No se utilizan cookies de rastreo, publicidad ni analítica de terceros.
                </p>
            </section>

            <section>
                <h2>8. Conservación de Datos</h2>
                <p>
                    Los datos personales serán conservados mientras la cuenta del usuario permanezca activa. En caso de que el usuario solicite la cancelación de su cuenta o ejerza su derecho de cancelación, los datos serán eliminados de forma definitiva en un plazo máximo de 30 días naturales, salvo aquellos que deban conservarse por obligación legal.
                </p>
            </section>

            <section>
                <h2>9. Modificaciones al Aviso de Privacidad</h2>
                <p>
                    Los Desarrolladores se reservan el derecho de modificar el presente Aviso de Privacidad en cualquier momento. Las modificaciones serán publicadas en la Plataforma y entrarán en vigor a partir de su publicación. El uso continuado de PotroNET constituirá la aceptación de los cambios realizados.
                </p>
            </section>

            <section>
                <h2>10. Legislación Aplicable</h2>
                <p>
                    El presente Aviso de Privacidad se rige por la Ley Federal de Protección de Datos Personales en Posesión de los Particulares, su Reglamento, y demás legislación aplicable vigente en los Estados Unidos Mexicanos. Para cualquier controversia, las partes se someten a la jurisdicción de los tribunales competentes de Ciudad Obregón, Sonora, México.
                </p>
            </section>
            <p>Si tiene preguntas sobre este aviso, escríbanos a <a href="mailto:soporte@potronet.com">soporte@potronet.com</a>.</p>
        </LegalLayout>
    );
}
