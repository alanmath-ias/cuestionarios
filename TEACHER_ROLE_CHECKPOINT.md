# Checkpoint — Ecosistema de Profesores y Colegios (B2T / B2B)

Implementación completa de las **5 fases** en **AlanMath** (sin commit ni push automático, pendiente de revisión manual).

## Decisiones clave aplicadas
- **Autorregistro de Profesor Independiente (Opción A):** 14 días de prueba gratis con límites de **5 estudiantes únicos**, **2 grupos activos** y **2 materias asignables** + alerta por correo al administrador.
- **Coordinador de Colegio:** rol `is_school_coordinator = true` con vista institucional en solo lectura (`/teacher/school`) y exportación CSV.
- **Cupos por estudiantes únicos + materias:** los docentes pueden **explorar** los 15 Súper Mapas, pero solo **asignar** hasta `max_categories` (o `allowed_category_ids`). Los colegios admiten valores `NULL` (ilimitado/negociado).
- **Sombrilla Premium dinámica:** nunca sobrescribe `users.subscription_status`. Prioridad efectiva: `admin` → `personal` → `school` → `teacher`. Quitar un estudiante libera su cupo inmediatamente conservando cuenta e historial.
- **Redirección de profesores:** desde `/` y `/dashboard` hacia `/teacher`, manteniendo acceso a `/category/:id`, `/quiz/:id`, `/results/:id`, `/profile`, `/subscription`.

## Base de datos (PostgreSQL en vivo)
Tablas creadas y verificadas:
- `schools`
- `teacher_profiles`
- `classrooms`
- `classroom_members`
- `classroom_assignments`
- `classroom_map_configs`

## Resumen por fases
### Fase 1 — Núcleo multi-tenant, Sombrilla Premium y Admin
- `shared/schema.ts`, `shared/subscription-utils.ts`
- `server/types/express.d.ts` (rol `teacher`)
- `server/teacher-service.ts`, `server/subscription-service.ts`, `server/email-utils.ts`
- `server/routes.ts` (montaje de `registerTeacherRoutes`, enriquecimiento de sesión `/auth/me`, `/me`, `/user`, origen en `/admin/users`, autorización docente en `/progress`, `/results/:progressId`, `/api/quiz-feedback`)
- `server/live-quiz-server.ts` (`resolveEffectivePremium`)
- `client/src/hooks/useSession.ts`, `client/src/pages/profile.tsx`, `client/src/pages/subscription.tsx`
- `client/src/pages/admin/schools.tsx` (`/admin/schools`)
- `client/src/pages/admin/teachers.tsx` (`/admin/teachers`)
- `client/src/pages/admin/AdminDashboard.tsx` (tarjetas B2B Colegios y B2T Profesores)
- `client/src/pages/admin/users.tsx` (filtros por origen, insignias y acción "Convertir en Profesor")

### Fase 2 — Incorporación, invitaciones, QR y paneles docentes
- `client/src/pages/JoinClassroom.tsx` (`/join/:code`)
- `client/src/pages/JoinSchool.tsx` (`/join-school/:code`)
- `client/src/pages/auth-page.tsx` (selector Estudiante / Padre / Profesor + banners de invitación + `registerIntentRole` para Google)
- `client/src/components/dialogs/UsernameSetupDialog.tsx` (modo Profesor Independiente → `/api/teacher/request-trial`)
- `client/src/pages/welcome.tsx` (auto-vinculación de `pendingSchoolJoinCode` y `pendingJoinCode`)
- `client/src/pages/dashboard.tsx` (botón discreto "Unirme a una clase" + modal de grupos inscritos e ingreso por código `ALM-`)
- `client/src/pages/teacher/TeacherDashboard.tsx` (`/teacher`)
- `client/src/pages/teacher/TeacherClassrooms.tsx` (`/teacher/classrooms`, QR con descarga PNG)
- `client/src/pages/teacher/TeacherSchoolView.tsx` (`/teacher/school`, vista de coordinador + CSV)

### Fase 3 — Actividades, Libro de Notas, Radar de Errores y Calificación
- `client/src/pages/teacher/TeacherClassroomDetail.tsx` (`/teacher/classrooms/:id` — pestañas Estudiantes, Actividades, Libro de Notas + CSV UTF-8 BOM `\uFEFF`, Radar de Errores, Personalizar Mapa)
- `client/src/pages/teacher/TeacherMapsExplorer.tsx` (`/teacher/maps`)
- `client/src/pages/admin/Calificar.tsx` (`mode?: 'admin' | 'teacher'`)
- `client/src/pages/admin/AdminQuizReview.tsx` (`mode?: 'admin' | 'teacher'`)

### Fase 4 — Quizzes privados, Retos en vivo por grupo y alta masiva
- `server/teacher-routes.ts` (CRUD completo de quizzes/preguntas privados, `generate-ai`, `create-exam-assignment`, `bulk-students`, `DELETE /teacher/managed-challenges`)
- `server/duel-server.ts` (`handleManagedCreate` restringido a estudiantes accesibles del docente, `handleManagedDelete` valida propiedad, `adminSockets` exclusivo para `admin`)
- `client/src/pages/teacher/TeacherQuizzes.tsx` (`/teacher/quizzes`)
- `client/src/pages/admin/AdminChallengeManager.tsx` (`mode?: 'admin' | 'teacher'` + botón "Agregar grupo completo")
- Alta masiva sin correo con tarjetas imprimibles dentro de `TeacherClassroomDetail.tsx`

### Fase 5 — Mapas personalizados por grupo (Overlay)
- `client/src/data/roadmap-registry.ts` (helper compartido `getMapNodesForCategory` / `getAvailableGradesForCategory`)
- Pestaña **Personalizar Mapa** en `TeacherClassroomDetail.tsx`
- `client/src/pages/quiz-list.tsx` (`GET /api/student/map-overlay/:categoryId?grade=` + quizzes propios al inicio del diálogo del nodo con badge `"Actividad de tu Profe"`)
- `client/src/components/roadmap/SkillTreeView.tsx` (atenuado `opacity-30` con `"No requerido"` y resaltado `"★ Meta del Profe"` sin eliminar nodos ni romper flechas SVG)

### Enrutamiento y navegación
- `client/src/App.tsx` (`TeacherProtectedRoute`, redirecciones docentes y todas las rutas nuevas)
- `client/src/components/layout/header.tsx` (enlaces Admin: Colegios/Profesores; enlaces Docente: Inicio, Mis Grupos, Mapas, Calificar, Retos, Mis Quizzes, Mi Colegio)

## Verificaciones ejecutadas
- `npx tsc --noEmit` → **exit 0**
- `npx tsc -p client/tsconfig.json --noEmit` → **exit 0**
- `npx vite build` → **exit 0** (`dist/client` compilado correctamente)
- Smoke test en vivo sobre PostgreSQL (`COL-KQWB`, `ALM-9GP3`/`4DXB`/`RC9E`):
  - Conteo único en 2 grupos del mismo profesor = `1`
  - Tras retirar del 1° grupo = `1`
  - Tras retirar de ambos grupos = `0` y vuelve a `isPremium: false`
  - Sombrilla Premium por profesor (`teacher`) y por colegio (`school`)
  - `users.subscription_status` intacto (`'free'`)
  - `CLEANUP_COMPLETE` (0 registros residuales)

## Revisión de seguridad y correcciones de auditoría
- `adminSockets` en `server/duel-server.ts` permanece exclusivo para `role === 'admin'`.
- `handleManagedDelete` verifica propiedad (`admin` o dueño `ch.adminId === actor.id`).
- `/api/quiz-feedback` (POST y GET) ahora valida sesión, rol y alcance docente (`canTeacherManageStudent`).
- `client/src/App.tsx`: wrappers estables (`TeacherGradePage`, `TeacherReviewPage`, `TeacherChallengesPage`) para evitar desmontajes en re-renders de `TeacherProtectedRoute`.
- `server/routes.ts` (`GET /api/quizzes`): aislamiento de quizzes privados (solo `admin` ve todos; demás ven oficiales + propios) y deduplicación por `id` en `TeacherClassroomDetail.tsx`.
- `client/src/pages/auth-page.tsx`, `client/src/App.tsx` (`RootRoute`) y `client/src/pages/dashboard.tsx`: auto-redirección a `/welcome` cuando un usuario existente inicia sesión con `pendingJoinCode` o `pendingSchoolJoinCode`.
- `server/teacher-service.ts` + `server/routes.ts` (`getAllUsersHandler`): eliminación de consultas N+1 calculando `effectivePremium` / `premiumSource` en memoria.
- `server/teacher-routes.ts` (`GET /api/teacher/students`): deduplicación con `GROUP BY` + `ARRAY_AGG` para que alumnos en varios grupos aparezcan una sola vez.
- `client/src/components/ui/user-menu.tsx`: enlace correcto por rol (`Panel Docente` → `/teacher`, `Panel de Padres` → `/parent-dashboard`, `Dashboard` → `/dashboard`).
- `client/src/pages/JoinClassroom.tsx`, `client/src/pages/welcome.tsx`, `client/src/pages/dashboard.tsx`: uso de `data?.classroomName || data?.classroom?.name` en toasts.

### Blindaje de seguridad, contraseñas, pagos y code-splitting
- **Hashing transparente de contraseñas (`server/password-utils.ts`):** `scrypt` con salt aleatorio por usuario y comparación en tiempo constante (`timingSafeEqual`). Migración automática al hacer login sin romper cuentas existentes (`POST /auth/login`, `/auth/register`, `/auth/reset-password`, `PATCH /user`, alta docente, alta masiva de alumnos y `registerParentWithChild`).
- **Eliminación de escalación de privilegios:** eliminado `POST /api/auth/make-admin`; `POST /api/auth/register` ignora `req.body.role` y exige contraseña ≥ 6 caracteres.
- **Protección de rutas legacy/admin:** `requireAdmin` añadido en `/admin/simulate-complete-map`, `/api/admin/quiz-submissions`, `/api/quiz-submissions`, `/api/admin/dashboard-kpis`, `/api/admin/recent-pending-submissions`, `/api/admin/user-progress-summary`, `/api/admin/students-at-risk`, `/api/admin/student-history/:userId/:subcategoryId`, `/api/admin/recent-activity`, `PUT /api/users/:userId/categories`, `PUT /api/admin/users/:userId/categories`, `PATCH /api/quiz-submissions/:progressId/reviewed` y `DELETE /api/quiz-submissions/:progressId`. Validación de propiedad en `GET /api/users/:userId/categories` y `PATCH /api/quiz-submissions/:progressId/read`. Eliminado duplicado legacy `app.patch('/api/admin/quizzes/:id/promote')`.
- **Rate limiting en auth (`server/rate-limit.ts`):** límites en memoria por IP para `/auth/login`, `/auth/register` y `/auth/forgot-password`.
- **Bono de créditos (`POST /api/user/award-bonus`):** restringido a razones válidas, requiere `nodeId`/`familyId` y aplica tope máximo por evento.
- **Sesiones y logs (`server/index.ts`):** cookie `httpOnly: true`, `secure` condicional en producción (`COOKIE_SECURE !== 'false'`), advertencia si falta `SESSION_SECRET` en producción y ocultamiento de cuerpos JSON en logs de `/api/auth/` y `bulk-students`.
- **Mercado Pago y planes docentes:** eliminado token `TEST-...` hardcodeado en `server/mercadopago.ts`; `backUrls.pending` → `/payment-failure?status=pending` con UI ámbar en `payment-failure.tsx`; `payment-success.tsx` exige verificación real e invalida `/api/user` y `/api/auth/me`; `subscription.tsx` muestra panel de **Planes Docentes / Institucionales** con contacto directo por WhatsApp para profesores.
- **Code-splitting (`client/src/App.tsx`):** rutas Admin, Teacher y Parent convertidas a `React.lazy` + `<Suspense>`.
