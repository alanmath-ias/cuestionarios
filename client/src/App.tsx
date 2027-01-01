import { lazy, Suspense, useEffect } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import QuizList from "@/pages/quiz-list";
import ActiveQuiz from "@/pages/active-quiz";
import QuizResults from "@/pages/quiz-results";
import FreeQuizzes from "@/pages/free-quizzes";
import CertificateView from "@/pages/CertificateView";
import ProfilePage from "@/pages/profile";
import UserReports from "@/pages/user-reports";
import AuthPage from "@/pages/auth-page";
import WelcomePage from "@/pages/welcome";
import HistoryPage from "@/pages/history";
import SocialPage from "@/pages/social";
import { PageLayout } from "@/components/layout/page-layout";
import { useQuery } from "@tanstack/react-query";
import { User } from "@/types/types";
import { AdminBreadcrumbs } from "@/components/admin/AdminBreadcrumbs";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

{/*chat gpt entrenamiento*/ }
import TrainingPage from "@/pages/training/[categoryId]";
import TrainingPageSub from "@/pages/training2/[categoryId]/[subcategoryId]";

import EncuestaPage from '@/pages/EncuestaPage';
import PublicActiveQuiz from '@/pages/PublicActiveQuiz';
import PublicQuizResults from '@/pages/PublicQuizResults';
import PreviewQuiz from '@/pages/PreviewQuiz';
import LiveQuizSpectator from '@/pages/LiveQuizSpectator';
import ForgotPasswordPage from '@/pages/forgot-password';
import ResetPasswordPage from '@/pages/reset-password';

import LandingPage from "@/pages/landing-page";
import SubscriptionPage from "@/pages/subscription";
import PaymentSuccessPage from "@/pages/payment-success";
import PaymentFailurePage from "@/pages/payment-failure";
import JoinClassroomPage from "@/pages/JoinClassroom";
import JoinSchoolPage from "@/pages/JoinSchool";

// Code-splitting por rol (reduce significativamente el bundle inicial para estudiantes)
const CategoriesAdmin = lazy(() => import("@/pages/admin/categories"));
const QuizzesAdmin = lazy(() => import("@/pages/admin/quizzes"));
const QuestionsAdmin = lazy(() => import("@/pages/admin/questions"));
const UsersAdmin = lazy(() => import("@/pages/admin/users"));
const AdminDashboard = lazy(() => import("@/pages/admin/AdminDashboard"));
const AdminChallengeManager = lazy(() => import("@/pages/admin/AdminChallengeManager"));
const AllUsersCategoriesAdmin = lazy(() => import("./pages/admin/AllUsersCategoriesAdmin"));
const AdminQuizReview = lazy(() => import("./pages/admin/AdminQuizReview"));
const AdminReports = lazy(() => import("./pages/admin/reports"));
const SendEmail = lazy(() => import("./pages/admin/SendEmail"));
const Calificar = lazy(() => import("@/pages/admin/Calificar"));
const subcategories = lazy(() => import("./pages/admin/subcategories"));
const RegistrarPadres = lazy(() => import("@/pages/admin/RegistrarPadres"));
const AiQuizzesAdmin = lazy(() => import("@/pages/admin/ai-quizzes"));
const AdminSchoolsPage = lazy(() => import("@/pages/admin/schools"));
const AdminTeachersPage = lazy(() => import("@/pages/admin/teachers"));
const ParentDashboard = lazy(() => import("@/pages/parent/parentDashboard"));
const TeacherDashboard = lazy(() => import("@/pages/teacher/TeacherDashboard"));
const TeacherClassrooms = lazy(() => import("@/pages/teacher/TeacherClassrooms"));
const TeacherClassroomDetail = lazy(() => import("@/pages/teacher/TeacherClassroomDetail"));
const TeacherMapsExplorer = lazy(() => import("@/pages/teacher/TeacherMapsExplorer"));
const TeacherQuizzes = lazy(() => import("@/pages/teacher/TeacherQuizzes"));
const TeacherClassAssistant = lazy(() => import("@/pages/teacher/TeacherClassAssistant"));
const TeacherSchoolView = lazy(() => import("@/pages/teacher/TeacherSchoolView"));
import { DuelProvider } from "@/hooks/use-duel";
import { VideoProvider } from "@/components/video/FloatingVideoPlayer";
import { DuelOverlay } from "@/components/social/DuelOverlay";
import { ChallengeDialog } from "@/components/social/ChallengeDialog";
import { FloatingChat } from "@/components/chat/FloatingChat";
import { FloatingWhatsApp } from "@/components/ui/FloatingWhatsApp";
import { VersionMonitor } from "@/components/layout/VersionMonitor";
import { recordAppRoute } from "@/lib/smart-back";

function AppHistoryTracker() {
  const [location] = useLocation();
  useEffect(() => {
    if (typeof window !== "undefined") {
      recordAppRoute(window.location.pathname + window.location.search);
    }
  }, [location]);
  return null;
}


//Protectroute que permite el ingreso a cuestionarios publicos (encuesta + diagnósticos de nivelación):
const PUBLIC_QUIZZES = [68, 69, 72, 73, 278, 279, 280, 281, 282, 283, 285, 286]; // IDs de los cuestionarios públicos

function ImpersonationBanner() {
  const { data: user } = useQuery<User>({ queryKey: ['/api/user'] });

  const stopImpersonationMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/admin/stop-impersonating");
    },
    onSuccess: () => {
      window.location.href = "/admin/users";
    },
  });

  if (!user?.isImpersonating) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-4 bg-red-600 text-white px-6 py-3 rounded-full shadow-2xl border-2 border-white/20 animate-in slide-in-from-bottom-5">
      <div className="flex flex-col">
        <span className="font-bold text-sm">Modo Vista de Usuario</span>
        <span className="text-xs opacity-90">Viendo como: {user.username}</span>
      </div>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => stopImpersonationMutation.mutate()}
        className="bg-white text-red-600 hover:bg-white/90 font-bold border-0"
      >
        <LogOut className="mr-2 h-4 w-4" />
        Salir
      </Button>
    </div>
  );
}

function ProtectedRoute({ component: Component, ...rest }: { component: any, path: string }) {
  const { data: user, isLoading } = useQuery<User>({
    queryKey: ['/api/user'],
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const [_, navigate] = useLocation();

  useEffect(() => {
    if (!isLoading) {
      const isPublicQuiz = rest.path.startsWith('/quiz/') && PUBLIC_QUIZZES.includes(parseInt(rest.path.split('/quiz/')[1]));

      if (!user && !isPublicQuiz) {
        navigate('/auth'); // Redirige a la página de inicio de sesión si no está autenticado y no es un cuestionario público
      } else if (user?.role === 'admin' && rest.path === '/') {
        navigate('/admin'); // Redirige a /admin si el usuario es administrador
      } else if (user?.role === 'teacher' && (rest.path === '/' || rest.path === '/dashboard')) {
        if (typeof window !== 'undefined' && localStorage.getItem('pendingSchoolJoinCode')) {
          navigate('/welcome');
        } else {
          navigate('/teacher');
        }
      } else if (user?.role === 'parent') {
        // Allow parents to access specific routes like quiz, results, and category
        const allowedParentRoutes = ['/parent-dashboard', '/quiz/', '/results/', '/category/', '/profile'];
        const isAllowed = allowedParentRoutes.some(route => rest.path.startsWith(route));

        if (!isAllowed) {
          navigate('/parent-dashboard'); // Redirect to parent dashboard only if not on an allowed route
        }
      }
    }
  }, [user, isLoading, navigate, rest.path]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-4 text-white">Cargando...</h2>
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
        </div>
      </div>
    );
  }

  // Si no está cargando y no hay usuario, y no es una ruta pública,
  // mostrar la pantalla de carga MIENTRAS se ejecuta el redireccionamiento del useEffect
  const isPublicQuiz = rest.path.startsWith('/quiz/') && PUBLIC_QUIZZES.includes(parseInt(rest.path.split('/quiz/')[1]));
  if (!user && !isPublicQuiz) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-4 text-white">Redirigiendo...</h2>
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500 mx-auto"></div>
        </div>
      </div>
    );
  }

  // En caso de roles incorrectos que están esperando el redireccionamiento del useEffect
  // Usamos el mismo spinner para que el usuario sepa que la app está trabajando
  if ((user?.role === 'admin' && rest.path === '/') || (user?.role === 'teacher' && (rest.path === '/' || rest.path === '/dashboard'))) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (user?.role === 'parent' && !['/parent-dashboard', '/quiz/', '/results/', '/category/', '/profile'].some(route => rest.path.startsWith(route))) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return <PageLayout><Component {...rest} /></PageLayout>;
}

function AdminProtectedRoute({ component: Component, ...rest }: { component: any, path: string }) {
  const { data: user, isLoading } = useQuery<User>({
    queryKey: ['/api/user'],
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });

  const [_, navigate] = useLocation();

  useEffect(() => {
    {/* Verificar si el usuario no está autenticado o no es admin*/ }
    if (!isLoading) {
      if (!user) {
        navigate('/auth');
      } else if (user.role !== 'admin') {
        navigate('/');
      }
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen bg-slate-950">
      <div className="text-center">
        <h2 className="text-2xl font-semibold mb-4 text-white">Cargando...</h2>
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
      </div>
    </div>;
  }

  if (!user || user.role !== 'admin') {
    return null;
  }

  return (
    <PageLayout>
      <AdminBreadcrumbs />
      <Component {...rest} />
    </PageLayout>
  );
}

function TeacherProtectedRoute({ component: Component, ...rest }: { component: any, path: string }) {
  const { data: user, isLoading } = useQuery<User>({
    queryKey: ['/api/user'],
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const [_, navigate] = useLocation();

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        navigate('/auth');
      } else if (user.role !== 'teacher' && user.role !== 'admin') {
        navigate('/');
      }
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-4 text-white">Cargando...</h2>
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500 mx-auto"></div>
        </div>
      </div>
    );
  }

  if (!user || (user.role !== 'teacher' && user.role !== 'admin')) {
    return null;
  }

  return (
    <PageLayout>
      <Component {...rest} />
    </PageLayout>
  );
}

const TeacherGradePage = () => <Calificar mode="teacher" />;
const TeacherReviewPage = () => <AdminQuizReview mode="teacher" />;
const TeacherChallengesPage = () => <AdminChallengeManager mode="teacher" />;

function RootRoute() {
  const { data: user, isLoading } = useQuery<User>({
    queryKey: ['/api/user'],
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
  const [_, navigate] = useLocation();

  useEffect(() => {
    if (!isLoading && user) {
      const hasPendingInvite =
        !!localStorage.getItem('pendingSchoolJoinCode') || !!localStorage.getItem('pendingJoinCode');
      if (hasPendingInvite) {
        navigate('/welcome');
      } else if (user.role === 'teacher') {
        navigate('/teacher');
      } else {
        navigate('/dashboard');
      }
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-4 text-white">Cargando...</h2>
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return <LandingPage />;
}

function Router() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-slate-950">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500" />
        </div>
      }
    >
    <Switch>
      <Route path="/auth">
        {() => <AuthPage />}
      </Route>
      <Route path="/welcome">
        {() => <WelcomePage />}
      </Route>
      <Route path="/forgot-password">
        {() => <ForgotPasswordPage />}
      </Route>
      <Route path="/reset-password">
        {() => <ResetPasswordPage />}
      </Route>

      <Route path="/EncuestaPage">
        {() => <EncuestaPage />}
      </Route>

      {/* Agregar estas rutas */}
      <Route path="/public-quiz/:quizId">
        {(params) => <PublicActiveQuiz />}
      </Route>
      <Route path="/public-quiz-results">
        {() => <PublicQuizResults />}
      </Route>

      {/* Vista previa pública — sin autenticación requerida */}
      <Route path="/preview/:quizId">
        {() => <PreviewQuiz />}
      </Route>

      {/* Transmisión en vivo — Modo Espectador (sin autenticación obligatoria) */}
      <Route path="/quiz/live/:shareCode">
        {() => <LiveQuizSpectator />}
      </Route>

      {/* Certificados verificables públicos — sin autenticación */}
      <Route path="/certificado/:code">
        {() => <CertificateView />}
      </Route>

      {/* Invitaciones públicas de clases y colegios */}
      <Route path="/join/:code">
        {() => <JoinClassroomPage />}
      </Route>
      <Route path="/join-school/:code">
        {() => <JoinSchoolPage />}
      </Route>


      {/* Rutas de estudiante */}
      <Route path="/">
        {() => <RootRoute />}
      </Route>
      <Route path="/dashboard">
        {() => <ProtectedRoute component={Dashboard} path="/dashboard" />}
      </Route>
      <Route path="/category/:categoryId">
        {(params) => <ProtectedRoute component={QuizList} path={`/category/${params.categoryId}`} />}
      </Route>
      <Route path="/quiz/:quizId">
        {(params) => <ProtectedRoute component={ActiveQuiz} path={`/quiz/${params.quizId}`} />}
      </Route>
      <Route path="/quiz/chiqui/:categoryId">
        {(params) => <ProtectedRoute component={ActiveQuiz} path={`/quiz/chiqui/${params.categoryId}`} />}
      </Route>
      <Route path="/results/:progressId">
        {(params) => <ProtectedRoute component={QuizResults} path={`/results/${params.progressId}`} />}
      </Route>
      <Route path="/profile">
        {() => <ProtectedRoute component={ProfilePage} path="/profile" />}
      </Route>
      <Route path="/user/reports">
        {() => <ProtectedRoute component={UserReports} path="/user/reports" />}
      </Route>
      <Route path="/free-quizzes">
        {() => <PageLayout><FreeQuizzes /></PageLayout>}
      </Route>
      <Route path="/history">
        {() => <ProtectedRoute component={HistoryPage} path="/history" />}
      </Route>
      <Route path="/social">
        {() => <ProtectedRoute component={SocialPage} path="/social" />}
      </Route>
      <Route path="/subscription">
        {() => <ProtectedRoute component={SubscriptionPage} path="/subscription" />}
      </Route>
      <Route path="/payment-success">
        {() => <ProtectedRoute component={PaymentSuccessPage} path="/payment-success" />}
      </Route>
      <Route path="/payment-failure">
        {() => <ProtectedRoute component={PaymentFailurePage} path="/payment-failure" />}
      </Route>

      {/* Rutas administrativas */}
      <Route path="/admin">
        {() => <AdminProtectedRoute component={AdminDashboard} path="/admin/AdminDashboard" />}
      </Route>
      <Route path="/admin/categories">
        {() => <AdminProtectedRoute component={CategoriesAdmin} path="/admin/categories" />}
      </Route>
      <Route path="/admin/quizzes">
        {() => <AdminProtectedRoute component={QuizzesAdmin} path="/admin/quizzes" />}
      </Route>
      <Route path="/admin/ai-quizzes">
        {() => <AdminProtectedRoute component={AiQuizzesAdmin} path="/admin/ai-quizzes" />}
      </Route>
      <Route path="/admin/users">
        {() => <AdminProtectedRoute component={UsersAdmin} path="/admin/users" />}
      </Route>
      <Route path="/admin/quizzes/:quizId/questions">
        {(params) => <AdminProtectedRoute component={QuestionsAdmin} path={`/admin/quizzes/${params.quizId}/questions`} />}
      </Route>
      <Route path="/admin/calificar">
        {() => <AdminProtectedRoute component={Calificar} path="/admin/calificar" />}
      </Route>
      <Route path="/admin/review/:progressId">
        {() => <AdminProtectedRoute component={AdminQuizReview} path="/admin/review/:progressId" />}
      </Route>
      <Route path="/admin/reports">
        {() => <AdminProtectedRoute component={AdminReports} path="/admin/reports" />}
      </Route>
      <Route path="/admin/send-email">
        {() => <AdminProtectedRoute component={SendEmail} path="/admin/send-email" />}
      </Route>
      <Route path="/admin/challenge-manager">
        {() => <AdminProtectedRoute component={AdminChallengeManager} path="/admin/challenge-manager" />}
      </Route>
      <Route path="/admin/schools">
        {() => <AdminProtectedRoute component={AdminSchoolsPage} path="/admin/schools" />}
      </Route>
      <Route path="/admin/teachers">
        {() => <AdminProtectedRoute component={AdminTeachersPage} path="/admin/teachers" />}
      </Route>

      {/* Rutas de Profesor (B2T / B2B) */}
      <Route path="/teacher">
        {() => <TeacherProtectedRoute component={TeacherDashboard} path="/teacher" />}
      </Route>
      <Route path="/teacher/classrooms">
        {() => <TeacherProtectedRoute component={TeacherClassrooms} path="/teacher/classrooms" />}
      </Route>
      <Route path="/teacher/classrooms/:id">
        {(params) => <TeacherProtectedRoute component={TeacherClassroomDetail} path={`/teacher/classrooms/${params.id}`} />}
      </Route>
      <Route path="/teacher/maps">
        {() => <TeacherProtectedRoute component={TeacherMapsExplorer} path="/teacher/maps" />}
      </Route>
      <Route path="/teacher/grade">
        {() => <TeacherProtectedRoute component={TeacherGradePage} path="/teacher/grade" />}
      </Route>
      <Route path="/teacher/review/:progressId">
        {() => <TeacherProtectedRoute component={TeacherReviewPage} path="/teacher/review/:progressId" />}
      </Route>
      <Route path="/teacher/quizzes">
        {() => <TeacherProtectedRoute component={TeacherQuizzes} path="/teacher/quizzes" />}
      </Route>
      <Route path="/teacher/class-assistant">
        {() => <TeacherProtectedRoute component={TeacherClassAssistant} path="/teacher/class-assistant" />}
      </Route>
      <Route path="/teacher/challenges">
        {() => <TeacherProtectedRoute component={TeacherChallengesPage} path="/teacher/challenges" />}
      </Route>
      <Route path="/teacher/school">
        {() => <TeacherProtectedRoute component={TeacherSchoolView} path="/teacher/school" />}
      </Route>

      <Route path="/admin/AdminDashboard">
        {() => <AdminProtectedRoute component={AdminDashboard} path="/admin/AdminDashboard" />}
      </Route>

      {/*chat gpt calificar ruta para el boton que lleva a quiz-results*/}
      <Route path="/admin/quiz-results/:progressId">
        {() => <AdminProtectedRoute component={QuizResults} path="/admin/quiz-results/:progressId" />}
      </Route>
      {/*chat gpt*/}


      {/* Nueva ruta para administración de categorías por usuario */}

      <Route path="/admin/urlusercategories">
        <AdminProtectedRoute
          component={AllUsersCategoriesAdmin}
          path="/admin/urlusercategories"
        />
      </Route>

      {/*Ruta para subcategorias*/}
      <Route path="/admin/subcategories">
        <AdminProtectedRoute
          component={subcategories}
          path="/admin/subcategories"
        />
      </Route>



      {/*chat gpt entrenamiento viejo funciona perfecto pero muy simple*/}
      <Route path="/training/:categoryId">
        {(params) => <TrainingPage categoryId={params.categoryId} />}
      </Route>

      <Route path="/training2/:categoryId/:subcategoryId">
        <TrainingPageSub /> {/* Sin pasar props manualmente */}
      </Route>

      <Route path="/results/training/:categoryId">
        {(params) => <ProtectedRoute component={QuizResults} path={`/results/training/${params.categoryId}`} />}
      </Route>

      <Route path="/admin/RegistrarPadres">
        <AdminProtectedRoute
          component={RegistrarPadres}
          path="/admin/RegistrarPadres"
        />
      </Route>

      <Route path="/parent-dashboard">
        {() => <ProtectedRoute component={ParentDashboard} path="/parent-dashboard" />}
      </Route>

      {/* Ruta de 404 */}
      <Route>
        {() => <PageLayout><NotFound /></PageLayout>}
      </Route>
    </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <DuelProvider>
        <VideoProvider>
        <AppHistoryTracker />
        <Router />
        <ImpersonationBanner />
        <Toaster />
        <DuelOverlay />
        <ChallengeDialog />
        <FloatingChat />
        <FloatingWhatsApp 
          message="Hola, me gustaría saber más sobre las clases y servicios de AlanMath."
          tooltip="Soporte y Clases"
        />
        <VersionMonitor />
        </VideoProvider>
      </DuelProvider>
    </QueryClientProvider>
  );
}


export default App;
