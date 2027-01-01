import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { UserMenu } from '@/components/ui/user-menu';
import { Menu as MenuIcon, X as CloseIcon, Youtube, Instagram, Globe, HelpCircle, Wand2, Sparkles } from 'lucide-react';
import { FaTiktok, FaFacebook } from 'react-icons/fa';
import logo from '@/assets/images/logo.png';
import { GlobalSearch } from '@/components/ui/global-search';
import { TooltipProvider } from '@/components/ui/tooltip';
import { TeacherHint } from '@/components/teacher/TeacherHint';
import { startTour } from '@/lib/tour';

interface User {
  id: number;
  name: string;
  username: string;
  email?: string;
  role?: string;
  hintCredits: number;
  tourStatus?: Record<string, boolean>;
  teacherProfile?: { isSchoolCoordinator?: boolean } | null;
}

interface HeaderProps {
  user?: User | null;
  pendingCount?: number;
}

export function Header({ user, pendingCount }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [location, setLocation] = useLocation();
  const isAdmin = user?.role === 'admin';
  const isTeacher = user?.role === 'teacher';
  const isCoordinator = Boolean(user?.teacherProfile?.isSchoolCoordinator);
  const homeHref = user ? (isTeacher ? "/teacher" : isAdmin ? "/admin" : "/dashboard") : "/";
  const [showTourHint, setShowTourHint] = useState(false);
  const [teacherHelpOpen, setTeacherHelpOpen] = useState(false);
  const teacherHelpRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!teacherHelpOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (teacherHelpRef.current && !teacherHelpRef.current.contains(e.target as Node)) {
        setTeacherHelpOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [teacherHelpOpen]);

  // Consulta de cuestionarios completados del usuario (aprovecha la caché de react-query)
  const { data: userQuizzes } = useQuery<any[]>({
    queryKey: ["/api/user/quizzes"],
    enabled: !!user && location === '/dashboard',
    staleTime: 60000,
  });

  const completedCount = Array.isArray(userQuizzes)
    ? userQuizzes.filter(q => q.completedAt || q.score !== undefined).length
    : 0;

  const dismissTourHint = () => {
    setShowTourHint(false);
    if (user?.id) {
      localStorage.setItem(`tour_hint_dismissed_${user.id}`, 'true');
      fetch('/api/user/tour-seen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tourType: 'dashboard' })
      }).catch(() => {});
    }
  };

  const socialLinks = {
    youtube: 'https://www.youtube.com/@AlanMath',
    instagram: 'https://www.instagram.com/alanmath.ias/',
    tiktok: 'https://www.tiktok.com/@alanmath.ias',
    facebook: 'https://www.facebook.com/people/AlanMathias/61572215860800/?name=xhp_nt_',
    website: 'https://alanmath.com',
  };

  // Solo mostrar el hint del tour si es un usuario NUEVO (menos de 3 cuestionarios)
  useEffect(() => {
    if (!user || location !== '/dashboard') {
      setShowTourHint(false);
      return;
    }

    const isDismissed = localStorage.getItem(`tour_hint_dismissed_${user.id}`);
    const isExperiencedUser = completedCount >= 3 || user.role === 'admin';
    const hasSeenTour = !!user.tourStatus?.dashboard || !!user.tourStatus?.onboarding;

    if (isDismissed || isExperiencedUser || hasSeenTour) {
      setShowTourHint(false);
      return;
    }

    const timer = setTimeout(() => {
      setShowTourHint(true);
    }, 2500);

    return () => clearTimeout(timer);
  }, [user, location, completedCount]);

  // Close mobile menu whenever the route changes
  useEffect(() => {
    setMenuOpen(false);
  }, [location]);

  return (
    <header className="relative z-50 w-full border-b border-white/10 bg-slate-950 text-white">
      <div className="container mx-auto px-4 py-3 flex justify-between items-center">

        {/* Logo + AlanMath + botón menú móvil */}
        <div className="flex items-center gap-4">
          <Link href={homeHref} onClick={() => setMenuOpen(false)}>
            <div className="flex items-center space-x-2 cursor-pointer group">
              <div className="relative">
                <div className="header-logo-glow absolute inset-0 bg-blue-500/20 rounded-full blur-md group-hover:bg-blue-500/30 transition-all" />
                <img 
                  src={logo} 
                  alt="Logo AlanMath" 
                  className="header-logo-img relative h-10 w-10 rounded-full object-cover border-2 border-white/10 group-hover:border-blue-500/50 transition-colors" 
                />
              </div>
              <span className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 group-hover:to-white transition-all">AlanMath</span>
            </div>
          </Link>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden focus:outline-none text-slate-300 hover:text-white transition-colors"
          >
            {menuOpen ? <CloseIcon size={24} /> : <MenuIcon size={24} />}
          </button>
        </div>

        {/* Backdrop para cerrar menú móvil al hacer clic fuera */}
        {menuOpen && (
          <div
            className="fixed inset-0 top-[65px] bg-black/60 backdrop-blur-sm z-30 md:hidden"
            onClick={() => setMenuOpen(false)}
          />
        )}

        {/* Navegación */}
        <nav className={`fixed inset-x-0 top-[65px] z-40 bg-slate-950/95 backdrop-blur-xl border-b border-white/10 md:static md:top-0 md:bg-transparent md:border-none md:backdrop-blur-none transition-all duration-300 ${menuOpen ? 'block' : 'hidden'} md:block`}>
          <ul className="flex flex-col md:flex-row gap-4 md:gap-6 p-6 md:p-0 items-start md:items-center text-sm md:text-sm font-medium">
            <li>
              <Link href={homeHref} onClick={() => setMenuOpen(false)}>
                <span className="text-slate-300 hover:text-white transition-colors cursor-pointer">Inicio</span>
              </Link>
            </li>
            {user && !isAdmin && !isTeacher && (
              <li>
                <Link href="/social" onClick={() => setMenuOpen(false)}>
                  <span className={`text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5 ${location === '/social' ? 'text-blue-400 font-bold' : ''}`}>
                    Amigos
                    {!!pendingCount && pendingCount > 0 && (
                      <span className="flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-red-500 text-[10px] font-black text-white shadow-lg shadow-red-500/40 animate-bounce">
                        {pendingCount}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            )}

            {isAdmin && (
              <>
                <li>
                  <Link href="/admin/quizzes" onClick={() => setMenuOpen(false)}>
                    <span className="text-slate-300 hover:text-blue-400 transition-colors cursor-pointer">Cuestionarios</span>
                  </Link>
                </li>
                <li>
                  <Link href="/admin/challenge-manager" onClick={() => setMenuOpen(false)}>
                    <span className="text-slate-300 hover:text-blue-400 transition-colors cursor-pointer">Retos</span>
                  </Link>
                </li>
                <li>
                  <Link href="/admin/users" onClick={() => setMenuOpen(false)}>
                    <span className="text-slate-300 hover:text-blue-400 transition-colors cursor-pointer">Usuarios</span>
                  </Link>
                </li>
                <li>
                  <Link href="/admin/schools" onClick={() => setMenuOpen(false)}>
                    <span className="text-slate-300 hover:text-indigo-400 transition-colors cursor-pointer">Colegios</span>
                  </Link>
                </li>
                <li>
                  <Link href="/admin/teachers" onClick={() => setMenuOpen(false)}>
                    <span className="text-slate-300 hover:text-cyan-400 transition-colors cursor-pointer">Profesores</span>
                  </Link>
                </li>
                <li>
                  <Link href="/admin/calificar" onClick={() => setMenuOpen(false)}>
                    <span className="text-slate-300 hover:text-blue-400 transition-colors cursor-pointer">Calificar</span>
                  </Link>
                </li>
                <li>
                  <button 
                    onClick={() => {
                      setMenuOpen(false);
                      (window as any).openMagicQuiz && (window as any).openMagicQuiz();
                    }}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-600/20 to-amber-500/20 border border-amber-500/30 text-amber-400 hover:from-amber-600/30 hover:to-amber-500/30 transition-all group"
                  >
                    <Wand2 className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                    <span className="text-xs font-bold">Magia</span>
                  </button>
                </li>
              </>
            )}

            {isTeacher && (
              <TooltipProvider delayDuration={450}>
                <li>
                  <TeacherHint content="Crea salones, gestiona alumnos y comparte códigos o QR de ingreso." side="bottom" disabled={menuOpen}>
                    <Link href="/teacher/classrooms" onClick={() => setMenuOpen(false)}>
                      <span className="text-slate-300 hover:text-cyan-400 transition-colors cursor-pointer">Mis Grupos</span>
                    </Link>
                  </TeacherHint>
                </li>
                <li>
                  <TeacherHint content="Explora tus mapas, asigna ejercicios o personaliza nodos." side="bottom" disabled={menuOpen}>
                    <Link href="/teacher/maps" onClick={() => setMenuOpen(false)}>
                      <span className="text-slate-300 hover:text-emerald-400 transition-colors cursor-pointer">Mapas</span>
                    </Link>
                  </TeacherHint>
                </li>
                <li>
                  <TeacherHint content="Prepara la guía de tu clase con IA, fórmulas, videos y quizzes." side="bottom" disabled={menuOpen}>
                    <Link href="/teacher/class-assistant" onClick={() => setMenuOpen(false)}>
                      <span className="inline-flex items-center gap-1 text-indigo-300 hover:text-indigo-200 transition-colors cursor-pointer font-semibold">
                        <Sparkles className="w-3.5 h-3.5" />
                        Asistente IA
                      </span>
                    </Link>
                  </TeacherHint>
                </li>
                <li>
                  <TeacherHint content="Revisa respuestas abiertas y entregas pendientes de tus grupos." side="bottom" disabled={menuOpen}>
                    <Link href="/teacher/grade" onClick={() => setMenuOpen(false)}>
                      <span className="text-slate-300 hover:text-amber-400 transition-colors cursor-pointer">Calificar</span>
                    </Link>
                  </TeacherHint>
                </li>
                <li>
                  <TeacherHint content="Lanza duelos y competencias en vivo para tus estudiantes." side="bottom" disabled={menuOpen}>
                    <Link href="/teacher/challenges" onClick={() => setMenuOpen(false)}>
                      <span className="text-slate-300 hover:text-purple-400 transition-colors cursor-pointer">Retos</span>
                    </Link>
                  </TeacherHint>
                </li>
                <li>
                  <TeacherHint content="Crea cuestionarios propios manualmente o con IA." side="bottom" disabled={menuOpen}>
                    <Link href="/teacher/quizzes" onClick={() => setMenuOpen(false)}>
                      <span className="text-slate-300 hover:text-blue-400 transition-colors cursor-pointer">Mis Quizzes</span>
                    </Link>
                  </TeacherHint>
                </li>
                {isCoordinator && (
                  <li>
                    <TeacherHint content="Vista institucional consolidada de profesores y cursos del colegio." side="bottom" disabled={menuOpen}>
                      <Link href="/teacher/school" onClick={() => setMenuOpen(false)}>
                        <span className="text-indigo-300 hover:text-indigo-200 transition-colors cursor-pointer font-semibold">Mi Colegio</span>
                      </Link>
                    </TeacherHint>
                  </li>
                )}
              </TooltipProvider>
            )}

            {/* Redes sociales en versión móvil (Visible para todos) */}
            <li className="md:hidden pt-4 border-t border-white/10 w-full mt-2">
              <div className="flex flex-col gap-3">
                <p className="text-xs text-slate-500 uppercase tracking-wider font-bold">Síguenos</p>
                <div className="flex gap-6">
                  <a href={socialLinks.youtube} onClick={() => setMenuOpen(false)} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-[#FF0000] transition-colors" aria-label="YouTube"><Youtube size={24} /></a>
                  <a href={socialLinks.instagram} onClick={() => setMenuOpen(false)} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-[#E1306C] transition-colors" aria-label="Instagram"><Instagram size={24} /></a>
                  <a href={socialLinks.tiktok} onClick={() => setMenuOpen(false)} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-white transition-colors" aria-label="TikTok"><FaTiktok size={22} /></a>
                  <a href={socialLinks.facebook} onClick={() => setMenuOpen(false)} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-blue-500 transition-colors" aria-label="Facebook"><FaFacebook size={22} /></a>
                  <a href={socialLinks.website} onClick={() => setMenuOpen(false)} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-blue-400 transition-colors" aria-label="Sitio Web"><Globe size={22} /></a>
                </div>
              </div>
            </li>
          </ul>
        </nav>

        {/* Redes sociales (versión desktop) y menú de usuario */}
        <div className="flex items-center gap-3 md:gap-6">

          {/* Botón de Ayuda (Guía docente para profesores, Tour para estudiantes/padres) */}
          {!isAdmin && isTeacher && (
            <div className="relative" ref={teacherHelpRef}>
              <button
                type="button"
                onClick={() => setTeacherHelpOpen((prev) => !prev)}
                className="text-slate-400 hover:text-white transition-colors focus:outline-none cursor-pointer"
                title="Guía rápida docente"
                aria-label="Guía rápida docente"
              >
                <HelpCircle size={20} />
              </button>

              {teacherHelpOpen && (
                <div className="absolute top-10 right-0 w-72 sm:w-80 bg-slate-950/95 border border-cyan-500/30 shadow-2xl rounded-2xl p-4 z-50 backdrop-blur-xl animate-in fade-in slide-in-from-top-2 space-y-3">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                    <span className="text-sm font-extrabold text-white">Guía rápida docente</span>
                    <button
                      type="button"
                      onClick={() => setTeacherHelpOpen(false)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      <CloseIcon size={14} />
                    </button>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-300 leading-snug">
                    <li><strong className="text-cyan-300">Mis Grupos:</strong> crea salones, comparte código/QR o genera cuentas para niños sin correo.</li>
                    <li><strong className="text-emerald-300">Mapas:</strong> revisa temas, asigna ejercicios visualmente o personaliza nodos para un grupo.</li>
                    <li><strong className="text-indigo-300">Asistente IA:</strong> genera tu guía de clase con fórmulas, videos y quizzes listos.</li>
                    <li><strong className="text-purple-300">Retos:</strong> lanza duelos en vivo para motivar al salón.</li>
                  </ul>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        setTeacherHelpOpen(false);
                        localStorage.removeItem('teacher_quickstart_dismissed');
                        window.dispatchEvent(new Event('teacher-show-quickstart'));
                        if (location !== '/teacher') {
                          setLocation('/teacher?guide=1');
                        }
                      }}
                      className="py-1.5 px-2.5 text-[11px] font-bold bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition cursor-pointer"
                    >
                      Primeros pasos
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTeacherHelpOpen(false);
                        setLocation('/teacher/maps');
                      }}
                      className="py-1.5 px-2.5 text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg border border-white/10 transition cursor-pointer"
                    >
                      Ver mis mapas
                    </button>
                  </div>
                  <a
                    href="https://wa.me/573208056799?text=Hola%2C%20tengo%20una%20duda%20con%20mi%20cuenta%20docente%20en%20AlanMath"
                    target="_blank"
                    rel="noreferrer"
                    className="block text-center text-[11px] text-emerald-300 hover:text-emerald-200 font-semibold pt-0.5"
                  >
                    Soporte por WhatsApp →
                  </a>
                </div>
              )}
            </div>
          )}

          {!isAdmin && !isTeacher && (
            <div className="relative">
              <button
                id="tour-trigger-button"
                onClick={() => {
                  setShowTourHint(false);
                  startTour(location);
                }}
                className={`text-slate-400 hover:text-white transition-colors focus:outline-none ${showTourHint ? 'animate-pulse text-white' : ''}`}
                title="Ayuda"
              >
                <HelpCircle size={20} />
              </button>

              {showTourHint && (
                <div className="absolute top-10 right-0 w-64 bg-slate-900 border border-blue-500/30 shadow-2xl rounded-xl p-4 z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="absolute -top-2 right-2 w-4 h-4 bg-slate-900 border-t border-l border-blue-500/30 transform rotate-45" />
                  <div className="relative">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        dismissTourHint();
                      }}
                      className="absolute -top-2 -right-2 text-slate-500 hover:text-white"
                    >
                      <CloseIcon size={14} />
                    </button>
                    <p className="text-sm font-medium text-slate-200 mb-2">💡 ¿Dudas sobre cómo funciona?</p>
                    <p className="text-xs text-slate-400 mb-3">Haz clic aquí para iniciar el tour guiado.</p>
                    <button
                      onClick={() => {
                        dismissTourHint();
                        startTour(location);
                      }}
                      className="w-full py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                    >
                      Comenzar Tour
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Buscador Global */}
          <div className="hidden sm:block">
            <GlobalSearch isAdmin={isAdmin} />
          </div>

          <div className="hidden md:flex items-center gap-4 border-l border-white/10 pl-6">
            {/* Social icons removed as per user request */}
          </div>

          {user ? (
            <div className="pl-2">
              <UserMenu user={user} />
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-3 pl-2">
              <Link href="/auth">
                <button className="text-sm font-medium text-slate-300 hover:text-white transition-colors">
                  Iniciar Sesión
                </button>
              </Link>
              <Link href="/auth">
                <button className="text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full transition-all shadow-lg shadow-blue-500/20">
                  Registrarse
                </button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
