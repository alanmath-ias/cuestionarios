import nodemailer from "nodemailer";

/**
 * Sends a welcome email to a newly registered user.
 * @param email - The user's email address.
 * @param name - The user's name or username.
 */
export async function sendWelcomeEmail(email: string, name: string) {
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.warn("⚠️ SMTP not configured. Skipping welcome email.");
        return;
    }

    try {
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: parseInt(process.env.SMTP_PORT || "587"),
            secure: parseInt(process.env.SMTP_PORT || "587") === 465,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });

        const bannerUrl = "https://imagenes.alanmath.com/nueva-actividad.jpg";

        await transporter.sendMail({
            from: `"AlanMath" <${process.env.SMTP_USER}>`,
            to: email,
            subject: "¡Bienvenido a la familia AlanMath! 🚀",
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="text-align: center; margin-bottom: 20px;">
                  <img src="${bannerUrl}" alt="Bienvenido a AlanMath" style="max-width: 250px; height: auto; border-radius: 8px;">
                </div>
                
                <h1 style="color: #4F46E5; text-align: center;">¡Hola ${name}!</h1>
                
                <p style="font-size: 16px; line-height: 1.5; color: #374151;">
                  Estamos muy felices de que te hayas unido a <strong>AlanMath</strong>. 
                  Aquí encontrarás un espacio diseñado para potenciar tu aprendizaje de una manera divertida y efectiva.
                </p>

                <div style="background-color: #F3F4F6; padding: 25px; border-radius: 12px; margin: 25px 0; border: 1px solid #E5E7EB;">
                  <h3 style="color: #111827; margin-top: 0; font-size: 18px;">Tu Aventura en AlanMath incluye:</h3>
                  <ul style="color: #4B5563; padding-left: 20px; font-size: 15px;">
                    <li style="margin-bottom: 12px;">🧠 <strong>Cuestionarios de Nivel:</strong> Practica con exámenes reales tipo universidad y colegio.</li>
                    <li style="margin-bottom: 12px;">🤖 <strong>IA Personalizada:</strong> Crea tus propios cuestionarios justo de lo que necesitas. ¡Nuestra IA los genera para ti al instante! 🎯</li>
                    <li style="margin-bottom: 12px;">✅ <strong>Aprende de tus Errores:</strong> No solo sabrás si fallaste; te daremos una <strong>explicación paso a paso</strong> para que domines el proceso.</li>
                    <li style="margin-bottom: 12px;">💡 <strong>Pistas Inteligentes:</strong> El empujón exacto que necesitas cuando te atasques en un ejercicio.</li>
                    <li style="margin-bottom: 12px;">🎓 <strong>Refuerzo por WhatsApp:</strong> Chat directo con expertos para resolver tus dudas más difíciles.</li>
                    <li style="margin-bottom: 12px;">📺 <strong>Videoteca Exclusiva:</strong> Contenido en video para profundizar en cada tema matemático.</li>
                  </ul>
                </div>

                <p style="text-align: center; font-weight: bold; color: #4F46E5; font-size: 18px;">
                  ¡Tu camino hacia el dominio de las matemáticas comienza hoy!
                </p>

                <div style="text-align: center; margin: 30px 0;">
                  <a href="https://app.alanmath.com/auth" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; margin-right: 10px;">Ir a la App</a>
                  <a href="https://alanmath.com/" style="background-color: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Visitar Sitio Web</a>
                </div>
                
                <hr style="border: none; border-top: 1px solid #E5E7EB; margin: 30px 0;">
                <p style="font-size: 12px; color: #6B7280; text-align: center;">Este es un mensaje automático del sistema AlanMath.</p>
              </div>
            `,
        });

        console.log(`📧 Welcome email sent to ${email}`);
    } catch (error) {
        console.error(`❌ Error sending welcome email to ${email}:`, error);
    }
}

export interface CertificateEmailData {
    studentName: string;
    title: string;
    code: string;
    averageScore: number;
    totalQuizzes: number;
    verifyUrl: string;
}

/**
 * Sends a congratulatory email with the verifiable mastery certificate link & code.
 */
export async function sendCertificateEmail(email: string, data: CertificateEmailData) {
    if (!email) return;
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.warn("⚠️ SMTP not configured. Skipping certificate email.");
        return;
    }

    try {
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: parseInt(process.env.SMTP_PORT || "587"),
            secure: parseInt(process.env.SMTP_PORT || "587") === 465,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });

        await transporter.sendMail({
            from: `"AlanMath" <${process.env.SMTP_USER}>`,
            to: email,
            subject: `🏆 ¡Tu Certificado Oficial de ${data.title} está listo!`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; background-color: #0f172a; color: #f8fafc; border-radius: 16px; overflow: hidden; border: 2px solid #f59e0b;">
                <div style="background: linear-gradient(135deg, #1e1b4b, #0f172a); padding: 32px 24px; text-align: center; border-bottom: 1px solid rgba(245,158,11,0.35);">
                  <div style="display: inline-block; background-color: rgba(245,158,11,0.18); color: #fcd34d; padding: 6px 14px; border-radius: 999px; font-size: 11px; font-weight: bold; letter-spacing: 2px; text-transform: uppercase;">
                    Certificado Verificado · AlanMath
                  </div>
                  <h1 style="color: #ffffff; margin: 16px 0 8px; font-size: 26px;">¡Felicitaciones, ${data.studentName}! 🏆</h1>
                  <p style="color: #cbd5e1; margin: 0; font-size: 15px;">Has completado el dominio completo de:</p>
                  <h2 style="color: #fcd34d; margin: 10px 0 0; font-size: 22px;">${data.title}</h2>
                </div>

                <div style="padding: 28px 24px; background-color: #111827;">
                  <table role="presentation" style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
                    <tr>
                      <td style="width: 33%; text-align: center; padding: 12px; background-color: #1e293b; border-radius: 10px;">
                        <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px;">Promedio</div>
                        <div style="font-size: 20px; font-weight: bold; color: #34d399; margin-top: 4px;">${Number(data.averageScore).toFixed(1)} / 10</div>
                      </td>
                      <td style="width: 4%;"></td>
                      <td style="width: 30%; text-align: center; padding: 12px; background-color: #1e293b; border-radius: 10px;">
                        <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px;">Evaluaciones</div>
                        <div style="font-size: 20px; font-weight: bold; color: #93c5fd; margin-top: 4px;">${data.totalQuizzes}</div>
                      </td>
                      <td style="width: 4%;"></td>
                      <td style="width: 29%; text-align: center; padding: 12px; background-color: #1e293b; border-radius: 10px;">
                        <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px;">Código</div>
                        <div style="font-size: 14px; font-family: monospace; font-weight: bold; color: #fcd34d; margin-top: 6px;">${data.code}</div>
                      </td>
                    </tr>
                  </table>

                  <p style="font-size: 14px; color: #cbd5e1; line-height: 1.6; text-align: center; margin: 0 0 24px;">
                    Tu diploma oficial incluye un código QR verificable. Puedes abrirlo, descargarlo en PDF o compartir el enlace en WhatsApp, Instagram o LinkedIn.
                  </p>

                  <div style="text-align: center; margin-bottom: 12px;">
                    <a href="${data.verifyUrl}" style="display: inline-block; background: linear-gradient(90deg, #f59e0b, #fbbf24); color: #0f172a; padding: 14px 28px; text-decoration: none; border-radius: 10px; font-weight: bold; font-size: 15px;">
                      Ver y Descargar Certificado →
                    </a>
                  </div>
                </div>

                <div style="padding: 14px 24px; text-align: center; font-size: 11px; color: #64748b; background-color: #0b1120;">
                  Enlace de verificación: <a href="${data.verifyUrl}" style="color: #93c5fd;">${data.verifyUrl}</a>
                </div>
              </div>
            `,
        });

        console.log(`🎓 Certificate email (${data.code}) sent to ${email}`);
    } catch (error) {
        console.error(`❌ Error sending certificate email to ${email}:`, error);
    }
}

export interface WeeklyParentReportData {
    parentName: string;
    studentName: string;
    periodLabel: string;
    hasActivity: boolean;
    quizzesCompleted: number;
    studyMinutes: number;
    streakDays: number;
    averageScore: number | null;
    strongTopics: Array<{ title: string; score: number }>;
    weakTopics: Array<{ title: string; score: number }>;
    dashboardUrl: string;
}

/**
 * Sends the Sunday 6pm weekly progress digest email to a parent.
 */
export async function sendWeeklyParentReportEmail(email: string, data: WeeklyParentReportData): Promise<boolean> {
    if (!email) return false;
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.warn("⚠️ SMTP not configured. Skipping weekly parent report email.");
        return false;
    }

    try {
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: parseInt(process.env.SMTP_PORT || "587"),
            secure: parseInt(process.env.SMTP_PORT || "587") === 465,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });

        const subject = data.hasActivity
            ? `📊 Resumen semanal de ${data.studentName} en AlanMath (${data.periodLabel})`
            : `💛 ${data.studentName} te espera en AlanMath (${data.periodLabel})`;

        const strongHtml = data.strongTopics.length > 0
            ? `<div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; padding: 14px 16px; margin-bottom: 12px;">
                 <div style="font-size: 13px; font-weight: bold; color: #065f46; margin-bottom: 6px;">💪 Temas que dominó</div>
                 <ul style="margin: 0; padding-left: 18px; color: #064e3b; font-size: 14px; line-height: 1.5;">
                   ${data.strongTopics.map(t => `<li><strong>${t.title}</strong> (${t.score.toFixed(1)}/10)</li>`).join("")}
                 </ul>
               </div>`
            : "";

        const weakHtml = data.weakTopics.length > 0
            ? `<div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 14px 16px; margin-bottom: 12px;">
                 <div style="font-size: 13px; font-weight: bold; color: #92400e; margin-bottom: 6px;">⚠️ Temas para reforzar</div>
                 <ul style="margin: 0; padding-left: 18px; color: #78350f; font-size: 14px; line-height: 1.5;">
                   ${data.weakTopics.map(t => `<li><strong>${t.title}</strong> (${t.score.toFixed(1)}/10)</li>`).join("")}
                 </ul>
               </div>`
            : "";

        const bodyHtml = data.hasActivity
            ? `
              <table role="presentation" style="width: 100%; border-collapse: collapse; margin-bottom: 18px;">
                <tr>
                  <td style="width: 32%; text-align: center; padding: 12px 8px; background-color: #f1f5f9; border-radius: 10px;">
                    <div style="font-size: 20px; font-weight: bold; color: #0f172a;">✅ ${data.quizzesCompleted}</div>
                    <div style="font-size: 11px; color: #64748b; margin-top: 2px;">Actividades</div>
                  </td>
                  <td style="width: 2%;"></td>
                  <td style="width: 32%; text-align: center; padding: 12px 8px; background-color: #f1f5f9; border-radius: 10px;">
                    <div style="font-size: 20px; font-weight: bold; color: #0f172a;">⏱️ ${data.studyMinutes}m</div>
                    <div style="font-size: 11px; color: #64748b; margin-top: 2px;">De estudio</div>
                  </td>
                  <td style="width: 2%;"></td>
                  <td style="width: 32%; text-align: center; padding: 12px 8px; background-color: #fff7ed; border-radius: 10px;">
                    <div style="font-size: 20px; font-weight: bold; color: #c2410c;">🔥 ${data.streakDays}d</div>
                    <div style="font-size: 11px; color: #9a3412; margin-top: 2px;">Racha</div>
                  </td>
                </tr>
              </table>

              ${data.averageScore !== null ? `
                <div style="text-align: center; background: linear-gradient(135deg, #eef2ff, #e0e7ff); border-radius: 12px; padding: 14px; margin-bottom: 16px;">
                  <span style="font-size: 14px; color: #3730a3;">⭐ Promedio de la semana: </span>
                  <strong style="font-size: 20px; color: #312e81;">${data.averageScore.toFixed(1)} / 10</strong>
                </div>
              ` : ""}

              ${strongHtml}
              ${weakHtml}
            `
            : `
              <div style="background-color: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 20px;">
                <div style="font-size: 28px; margin-bottom: 8px;">💛</div>
                <p style="margin: 0; font-size: 15px; color: #7c2d12; line-height: 1.6;">
                  <strong>${data.studentName}</strong> no practicó esta semana en AlanMath.
                  Invítalo(a) hoy a hacer un <strong>Repasito Diario de 5 minutos</strong> para retomar el ritmo sin estrés.
                </p>
              </div>
            `;

        await transporter.sendMail({
            from: `"AlanMath" <${process.env.SMTP_USER}>`,
            to: email,
            subject,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 580px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
                <div style="background: linear-gradient(135deg, #1e1b4b, #312e81); padding: 24px 20px; text-align: center; color: #ffffff;">
                  <div style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #a5b4fc; font-weight: bold;">AlanMath · Reporte Familiar</div>
                  <h1 style="margin: 8px 0 4px; font-size: 22px;">Resumen semanal de ${data.studentName}</h1>
                  <p style="margin: 0; font-size: 13px; color: #c7d2fe;">${data.periodLabel}</p>
                </div>

                <div style="padding: 24px 20px;">
                  <p style="font-size: 15px; color: #334155; margin-top: 0;">Hola <strong>${data.parentName}</strong>,</p>
                  ${bodyHtml}
                  <div style="text-align: center; margin: 24px 0 8px;">
                    <a href="${data.dashboardUrl}" style="display: inline-block; background-color: #4f46e5; color: #ffffff; padding: 13px 26px; text-decoration: none; border-radius: 10px; font-weight: bold; font-size: 14px;">
                      Ver panel completo en AlanMath →
                    </a>
                  </div>
                </div>

                <div style="padding: 14px 20px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; font-size: 11px; color: #64748b;">
                  Puedes pausar o reactivar este resumen en cualquier momento desde tu Panel de Padres en AlanMath.
                </div>
              </div>
            `,
        });

        console.log(`📨 Weekly parent report sent to ${email} (student: ${data.studentName})`);
        return true;
    } catch (error) {
        console.error(`❌ Error sending weekly parent report to ${email}:`, error);
        return false;
    }
}

/**
 * Notifies the AlanMath admin when an independent teacher signs up for a 14-day trial.
 */
export async function sendTeacherSignupAdminEmail(data: {
    teacherName: string;
    teacherEmail: string;
    username: string;
    institution?: string | null;
}) {
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.warn("⚠️ SMTP not configured. Skipping teacher signup admin alert.");
        return;
    }

    try {
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: parseInt(process.env.SMTP_PORT || "587"),
            secure: parseInt(process.env.SMTP_PORT || "587") === 465,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });

        await transporter.sendMail({
            from: `"AlanMath" <${process.env.SMTP_USER}>`,
            to: process.env.SMTP_USER,
            subject: `👨‍🏫 Nuevo Profesor Independiente (Prueba 14 días): ${data.teacherName}`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 580px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden;">
                <div style="background: linear-gradient(135deg, #0f172a, #1e3a8a); padding: 20px; color: #fff; text-align: center;">
                  <h2 style="margin: 0;">Nuevo Profesor Independiente</h2>
                  <p style="margin: 6px 0 0; font-size: 13px; color: #bfdbfe;">Prueba gratis activada (14 días · 5 alumnos · 2 materias)</p>
                </div>
                <div style="padding: 20px; color: #334155; font-size: 14px;">
                  <p><strong>Nombre:</strong> ${data.teacherName}</p>
                  <p><strong>Usuario:</strong> ${data.username}</p>
                  <p><strong>Correo:</strong> ${data.teacherEmail}</p>
                  <p><strong>Institución / Referencia:</strong> ${data.institution || "Independiente"}</p>
                  <div style="margin-top: 20px; text-align: center;">
                    <a href="https://app.alanmath.com/admin/teachers" style="display: inline-block; background-color: #2563eb; color: #fff; padding: 11px 22px; text-decoration: none; border-radius: 8px; font-weight: bold;">
                      Ver en Panel Admin →
                    </a>
                  </div>
                </div>
              </div>
            `,
        });
    } catch (error) {
        console.error("❌ Error sending teacher signup admin email:", error);
    }
}
