# 🚀 Checkpoint de Implementación — Nuevas Funcionalidades de Alto Valor (AlanMath)

> **Instrucción de reanudación para futuras sesiones (cualquier cuenta o modelo):**
> 1. Lee este archivo primero completo.
> 2. Ejecuta `git status -s` para confirmar el estado actual del repositorio.
> 3. Toma la primera fase marcada como `[ ] PENDIENTE`.
> 4. Implementa exactamente según la especificación técnica de esa fase (sin re-explorar desde cero).
> 5. Verifica con `npx tsc --noEmit` y `npx vite build` (código de salida `0`).
> 6. Marca la fase como `[x] COMPLETADA` en este mismo archivo, indicando archivos tocados y fecha.
> 7. **No hagas `git commit` ni `git push` sin confirmación del usuario.**

---

## 📊 Estado Global

- [x] **Fase 1A (Punto 3):** Tutor IA Contextual en `quiz-results.tsx` (diagnóstico del error + mini-chat de 3 repreguntas en `ExplanationModal`). *(Completada 2026-12-28 — `server/routes.ts`, `client/src/pages/explicacion.tsx`, `client/src/pages/quiz-results.tsx` · `tsc` + `vite build` OK)*
- [x] **Fase 1B (Punto 2):** Generador de Parciales / Simulacros tocando nodos en el Super Mapa (Banco Real AlanMath + Cuestionario Mágico IA prellenado + desglose por tema en resultados). *(Completada 2026-12-28 — `server/routes.ts`, `client/src/components/roadmap/MapExamBuilderDialog.tsx`, `client/src/components/roadmap/SkillTreeView.tsx`, `client/src/pages/quiz-results.tsx` · `tsc` + `vite build` OK)*
- [x] **Fase 2 (Punto 1):** Repasito Diario Inteligente (curva del olvido + errores activos) + Cuaderno de Errores ("Zona de Revancha"). *(Completada 2026-12-28 — `server/storage.ts`, `server/database-storage.ts`, `server/routes.ts`, `client/src/components/dashboard/ErrorNotebookDialog.tsx`, `client/src/pages/dashboard.tsx` · `tsc` + `vite build` OK)*
- [x] **Fase 3 (Punto 5C):** Racha Global Diaria unificada + Protector de Racha canjeable con créditos. *(Completada 2026-12-28 — `server/storage.ts`, `server/database-storage.ts`, `server/routes.ts`, `server/duel-server.ts`, `client/src/components/dashboard/StreakBadge.tsx`, `client/src/pages/dashboard.tsx`, `client/src/pages/parent/parentDashboard.tsx` · `tsc` server+client + `vite build` OK)*
- [x] **Fase 4 (Punto 5B):** Certificados Verificables de Maestría (tabla `certificates`, página pública `/certificado/:code`, QR, descarga PDF y envío automático por correo al completar el mapa). *(Completada 2026-12-28 — `shared/schema.ts`, `server/email-utils.ts`, `server/routes.ts`, `client/src/pages/CertificateView.tsx`, `client/src/App.tsx`, `client/src/components/dashboard/AwardsDialog.tsx` · `tsc` server+client + `vite build` OK)*
- [x] **Fase 5 (Punto 5A):** Resumen Semanal Automático para Padres (SMTP dominical 18:00 COT, interruptor en `/admin/users` — apagado para padres existentes, encendido por defecto para nuevos padres —, interruptor en `parentDashboard`, botón de prueba en `SendEmail`). *(Completada 2026-12-28 — `shared/schema.ts`, `server/email-utils.ts`, `server/weekly-report-service.ts`, `server/index.ts`, `server/routes.ts`, `client/src/pages/admin/users.tsx`, `client/src/pages/parent/parentDashboard.tsx`, `client/src/pages/admin/SendEmail.tsx` · `tsc` server+client + `vite build` OK)*
- [ ] **Por definir con el usuario:** Punto 4 (revisar pantalla post-login actual y conexión con Test de Nivelación).
- [ ] **Tarea de Contenido (cuando haya cuota Gemini Pro):** Completar `questions.explanation` en la BD para las **720** preguntas con imagen sin explicación cacheada (todas con URL `https://imagenes.alanmath.com/...`): Álgebra (`291`), Aritmética (`227`), Cálculo Diferencial (`143`), Test de Nivelación (`26`), Estadística (`20`), Cálculo Integral (`13`). Con esto las 8,436 preguntas con imagen quedarán 100% cubiertas sin llamar a Gemini Vision en vivo.

---

## 🔧 Especificaciones Técnicas de Cada Fase

### Fase 1A (Punto 3) — Tutor IA Contextual en `quiz-results.tsx`
- **Backend:** `server/routes.ts` → `POST /api/tutor/followup` (justo después de `POST /api/explain-answer`).
  - Auth + Premium (`role === 'admin' || role === 'teacher' || subscriptionStatus === 'active'`).
  - Body: `{ question, correctAnswer, studentAnswer, isCorrect, baseExplanation, quizTitle, history, userMessage }`.
  - Máximo 3 turnos (6 mensajes en `history`), `userMessage` max 500 chars.
  - DeepSeek (`deepseek-chat`, temp `0.35`, `max_tokens: 450`, timeout `20s`).
  - Notación LaTeX simétrica `¡...¡` / `¡¡...¡¡` (sin `$`, sin `$$`, sin `!` de puntuación).
  - Devuelve `{ reply }`.
- **Frontend:**
  - `client/src/pages/explicacion.tsx`: props opcionales `studentAnswer?: string | null`, `isCorrect?: boolean`. Tarjeta roja "Tu respuesta" cuando falla + sección interactiva "Tutor IA AlanMath" con 3 botones rápidos, hilo de conversación y contador `X/3`.
  - `client/src/pages/quiz-results.tsx`: pasar `studentAnswer` e `isCorrect` desde ambos botones de explicación (acierto y fallo) hacia `ExplanationModal`.

---

### Fase 1B (Punto 2) — Generador de Parciales / Simulacros desde el Super Mapa
- **Backend:** `server/routes.ts` → `POST /api/quizzes/create-from-nodes` (`requireAuth`, justo después de `POST /api/ai/generate-quiz`).
  - Body: `{ categoryId, title?, topics: [{ nodeId, label, subcategoryIds[], quizIds[] }], questionCount, timeLimitMinutes }`.
  - `storage.synchronizeSequences()` obligatorio antes de insertar.
  - Selecciona preguntas no-IA (`isAiGenerated = false`) de cada tema, deduplica por `question.id` y muestrea de forma **proporcional (round-robin)** entre temas con pool disponible (`5..25` preguntas, `5..90` min).
  - Clona el cuestionario como privado (`subcategoryId: null`, `isPublic: false`, `isAiGenerated: false`, `createdByUserId: userId`, `sortOrder: 999`) para **no contaminar el mapa**.
  - Clona cada pregunta conservando `imageUrl`, `hint1..3`, `explanation` y guardando `variables.sourceTopic = topic.label`.
  - Devuelve `201 { quizId, totalQuestions, message }`.
- **Frontend:**
  - Nuevo `client/src/components/roadmap/MapExamBuilderDialog.tsx`: permite elegir entre **Banco Real AlanMath** (gratis, instantáneo, con imágenes y pistas reales) o **Cuestionario Mágico IA** (reutiliza `POST /api/ai/generate-quiz` prellenado con todos los nodos seleccionados).
  - `client/src/components/roadmap/SkillTreeView.tsx`: botón `"Armar Parcial / Simulacro"` debajo del buscador en el panel derecho, modo selección de `1 a 6` nodos (con anillo de selección + check `CheckCircle2`) y dock inferior flotante.
  - `client/src/pages/quiz-results.tsx`: tarjeta automática **"Desglose por Tema"** cuando alguna pregunta trae `variables.sourceTopic` (`Dominado ≥ 80%`, `En progreso 60–79%`, `Reforzar < 60%`).

---

### Fase 2 (Punto 1) — Repasito Diario Inteligente + Cuaderno de Errores ("Zona de Revancha")
- **Archivos a modificar/crear:**
  - `server/database-storage.ts`: mejorar `getChiquiQuestions(userId, categoryId)` para:
    - Determinar por cada pregunta el historial más reciente en `student_answers` unido a `student_progress`.
    - Considerar **error activo** cuando el último intento fue `isCorrect = false` (o no tiene 2 aciertos consecutivos posteriores).
    - Componer las 5 preguntas con: **2–3 errores activos** + **2–3 preguntas "en enfriamiento"** (de cuestionarios completados hace más de 7 días), rellenando con aleatorias de completados si faltan.
  - `server/routes.ts`:
    - `GET /api/user/error-notebook?categoryId=...` (`requireAuth`): devuelve la lista de errores activos agrupados por materia (id de pregunta, enunciado, `imageUrl`, `categoryId`, `categoryName`, `quizTitle`, `lastAttemptAt`).
    - `POST /api/quizzes/create-error-review` (`requireAuth`): body `{ categoryId?, questionCount?: 5..10 }`. Clona errores activos en un quiz privado (`subcategoryId: null`, `isPublic: false`, `createdByUserId: userId`) y devuelve `{ quizId }`. Usar `storage.synchronizeSequences()` antes de insertar.
  - Nuevo `client/src/components/dashboard/ErrorNotebookDialog.tsx`: modal filtrable por materia mostrando errores pendientes y botón **"Practicar mis errores ahora"**.
  - `client/src/pages/dashboard.tsx`: botón `"Mis Errores"` con contador badge de errores activos.

---

### Fase 3 (Punto 5C) — Racha Global Diaria + Protector de Racha
- **Estrategia sin migración destructiva:** guardar en `users.tourStatus.globalStreak`:
  ```ts
  {
    current: number;
    longest: number;
    lastActivityDate: string | null; // "YYYY-MM-DD" en zona America/Bogota
    freezes: number;                 // máx 2
    rewardedMilestones: number[];    // [3, 7, 14, 30]
  }
  ```
- **Archivos a modificar:**
  - `server/database-storage.ts`:
    - `recordDailyActivity(userId)`: calcula `gapDays` entre hoy (`America/Bogota`) y `lastActivityDate`. Si `gapDays === 0` no cambia; si `gapDays === 1` suma +1; si `gapDays === 2` y `freezes > 0` consume 1 freeze y mantiene/suma; si `gapDays >= 2` sin freeze reinicia en 1 y resetea `rewardedMilestones`. Entrega bonos de créditos al alcanzar hitos `3 (+3)`, `7 (+8)`, `14 (+15)`, `30 (+30)`.
    - `buyStreakFreeze(userId)`: cuesta `15` créditos, máx `2` freezes acumulados (transacción segura).
  - `server/routes.ts`:
    - `GET /api/user/streak` (`requireAuth`).
    - `POST /api/user/streak/buy-freeze` (`requireAuth`).
    - Llamar `recordDailyActivity(userId)` (envuelto en `try/catch` para no romper flujos) al completar cuestionario normal, ChiquiTest, Entrenamiento y Duelo.
  - `client/src/pages/dashboard.tsx`: pill `🔥 X días` visible arriba + popover/modal para ver mejor racha, hitos y comprar Protector de Racha.
  - `client/src/pages/parent/parentDashboard.tsx`: mostrar la racha global activa del hijo.

---

### Fase 4 (Punto 5B) — Certificados Verificables de Maestría
- **Base de datos (`shared/schema.ts` + migración segura `CREATE TABLE IF NOT EXISTS`):**
  - Tabla `certificates`:
    - `id` serial PK
    - `code` varchar(24) unique not null (formato `AM-2026-XXXX`)
    - `userId` integer FK → `users.id` cascade
    - `categoryId` integer FK → `categories.id` cascade
    - `gradeLevel` text nullable
    - `title` text not null
    - `averageScore` real not null
    - `totalQuizzes` integer not null
    - `issuedAt` timestamp defaultNow not null
- **Backend (`server/routes.ts`):**
  - `POST /api/certificates/claim` (`requireAuth`): valida que el usuario haya completado la materia/grado en `tourStatus.completedMaps` (o 100% de cuestionarios), reutiliza certificado existente o crea uno nuevo con código único.
  - `GET /api/user/certificates` (`requireAuth`).
  - `GET /api/public/certificates/:code` (público, sin login): devuelve datos del diploma + nombre del estudiante + sello de verificación (nunca exponer correo ni datos sensibles).
- **Frontend:**
  - Nuevo `client/src/pages/CertificateView.tsx` en ruta pública `/certificado/:code`: diseño horizontal A4 elegante (`@media print` listo para "Descargar PDF / Imprimir"), botón "Copiar enlace", QR verificable (usando SVG QR o librería ligera `qrcode` si se instala / API segura sin dependencias rotas).
  - `client/src/App.tsx`: registrar `<Route path="/certificado/:code" component={CertificateView} />`.
  - `client/src/components/dashboard/AwardsDialog.tsx`: botón **"Ver / Descargar Certificado"** cuando el mapa esté completado.

---

### Fase 5 (Punto 5A) — Resumen Semanal Automático para Padres
- **Base de datos (`shared/schema.ts` + migración segura `ALTER TABLE parents ADD COLUMN IF NOT EXISTS`):**
  - `weeklyReportEnabled`: boolean default `true` not null.
  - `lastWeeklyReportAt`: timestamp nullable.
- **Backend:**
  - `server/email-utils.ts`: añadir `sendWeeklyParentReportEmail(to, data)` usando el mismo transporter SMTP existente y estética AlanMath.
  - Nuevo `server/weekly-report-service.ts`:
    - `buildWeeklyStudentReport(childId)`: últimos 7 días en `student_progress`, `chiqui_history`, `training_history` → cuestionarios completados, tiempo invertido, promedio semanal, racha global, top 2 temas dominados y hasta 2 temas por reforzar (`score < 7`). Si no tuvo actividad, genera mensaje amable de reactivación.
    - `dispatchDueWeeklyReports()`: revisa padres con `weeklyReportEnabled = true` y `lastWeeklyReportAt` nulo o > 6 días.
    - `startWeeklyReportScheduler()`: `setInterval` cada hora; dispara únicamente los **domingos >= 18:00 hora `America/Bogota`**.
  - `server/index.ts`: iniciar `startWeeklyReportScheduler()` al arrancar (protegido con `try/catch`).
  - `server/routes.ts`:
    - `PATCH /api/parent/weekly-report-preference` (`requireAuth`).
    - `POST /api/admin/weekly-reports/test-send` (`requireAdmin`): envía correo de prueba para un `childId` al correo del admin (o al email indicado).
- **Frontend:**
  - `client/src/pages/parent/parentDashboard.tsx`: Switch `"Recibir resumen semanal por correo"`.
  - `client/src/pages/admin/SendEmail.tsx`: sección rápida para enviar un resumen semanal de prueba.
