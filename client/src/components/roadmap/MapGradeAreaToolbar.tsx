import React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  BarChart2,
  BookOpen,
  ChevronDown,
  Compass,
  Crown,
  Flame,
  Flower2,
  GraduationCap,
  Landmark,
  Layers,
  Lock,
  Rocket,
  Sparkles,
  TrendingUp,
  Triangle,
  Zap,
  type LucideIcon,
} from "lucide-react";

export type MapAreaKey =
  | "arithmetic"
  | "algebra"
  | "trigonometry"
  | "calculus"
  | "geometry"
  | "statistics";

export interface MapNavigationTarget {
  categoryId: number;
  grade: string | null;
  area: MapAreaKey;
  title: string;
  badge: string;
  summary: string;
  highlights: string[];
  statsLabel: string;
}

interface GradeOption {
  id: string;
  shortNum: string;
  label: string;
  subjectHint: string;
  icon: LucideIcon;
}

interface MapGradeAreaToolbarProps {
  area: MapAreaKey;
  selectedGrade: string | null;
  onNavigateTarget: (target: MapNavigationTarget) => void;
  canAccessCategory?: (categoryId: number) => boolean;
  menuZIndexClass?: string;
  isGirlSecondGrade?: boolean;
}

const FULL_MAP_META: Partial<
  Record<MapAreaKey, { categoryId: number; label: string; title: string; Icon: LucideIcon }>
> = {
  arithmetic: {
    categoryId: 1,
    label: "Toda la Aritmética",
    title: "Ver el mapa completo con todo el contenido de Aritmética",
    Icon: Sparkles,
  },
  algebra: {
    categoryId: 2,
    label: "Toda el Álgebra",
    title: "Ver el mapa completo con todo el contenido de Álgebra",
    Icon: Sparkles,
  },
  geometry: {
    categoryId: 22,
    label: "Toda la Geometría",
    title: "Ver el mapa completo con todo el contenido de Geometría",
    Icon: Compass,
  },
  statistics: {
    categoryId: 19,
    label: "Toda la Estadística",
    title: "Ver el mapa completo con todo el contenido de Estadística",
    Icon: BarChart2,
  },
};

const PRIMARY_GRADES: GradeOption[] = [
  { id: "1", shortNum: "1°", label: "Primero", subjectHint: "Aritmética", icon: BookOpen },
  { id: "2", shortNum: "2°", label: "Segundo", subjectHint: "Aritmética", icon: Rocket },
  { id: "3", shortNum: "3°", label: "Tercero", subjectHint: "Aritmética", icon: Compass },
  { id: "4", shortNum: "4°", label: "Cuarto", subjectHint: "Aritmética", icon: Landmark },
  { id: "5", shortNum: "5°", label: "Quinto", subjectHint: "Aritmética", icon: BookOpen },
];

const SECONDARY_GRADES: GradeOption[] = [
  { id: "6", shortNum: "6°", label: "Sexto", subjectHint: "Aritmética", icon: Zap },
  { id: "7", shortNum: "7°", label: "Séptimo", subjectHint: "Aritmética", icon: Flame },
  { id: "8", shortNum: "8°", label: "Octavo", subjectHint: "Álgebra", icon: Layers },
  { id: "9", shortNum: "9°", label: "Noveno", subjectHint: "Álgebra", icon: Sparkles },
];

const MEDIA_GRADES: GradeOption[] = [
  { id: "10", shortNum: "10°", label: "Décimo", subjectHint: "Trigonometría", icon: Triangle },
  { id: "11", shortNum: "11°", label: "Undécimo", subjectHint: "Cálculo Dif.", icon: TrendingUp },
];

const GRADE_LABEL_BY_ID: Record<string, string> = {
  "1": "1° Primero",
  "2": "2° Segundo",
  "3": "3° Tercero",
  "4": "4° Cuarto",
  "5": "5° Quinto",
  "6": "6° Sexto",
  "7": "7° Séptimo",
  "8": "8° Octavo",
  "9": "9° Noveno",
  "10": "10° Décimo",
  "11": "11° Undécimo",
};

const ARITHMETIC_PRIMARY_STYLES: Record<
  string,
  { itemActiveClass: string; itemHoverClass: string; iconClass: string; badgeClass: string }
> = {
  "1": {
    itemActiveClass: "bg-amber-600/30 text-amber-200 font-bold",
    itemHoverClass:
      "hover:bg-amber-500/20 hover:text-amber-200 focus:bg-amber-500/20 focus:text-amber-200 data-[highlighted]:bg-amber-500/20 data-[highlighted]:text-amber-200",
    iconClass: "text-amber-400",
    badgeClass: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  },
  "2": {
    itemActiveClass: "bg-indigo-600/30 text-indigo-200 font-bold",
    itemHoverClass:
      "hover:bg-indigo-500/20 hover:text-indigo-200 focus:bg-indigo-500/20 focus:text-indigo-200 data-[highlighted]:bg-indigo-500/20 data-[highlighted]:text-indigo-200",
    iconClass: "text-indigo-400",
    badgeClass: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  },
  "3": {
    itemActiveClass: "bg-cyan-600/30 text-cyan-200 font-bold",
    itemHoverClass:
      "hover:bg-cyan-500/20 hover:text-cyan-200 focus:bg-cyan-500/20 focus:text-cyan-200 data-[highlighted]:bg-cyan-500/20 data-[highlighted]:text-cyan-200",
    iconClass: "text-cyan-400",
    badgeClass: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
  },
  "4": {
    itemActiveClass: "bg-emerald-600/30 text-emerald-200 font-bold",
    itemHoverClass:
      "hover:bg-emerald-500/20 hover:text-emerald-200 focus:bg-emerald-500/20 focus:text-emerald-200 data-[highlighted]:bg-emerald-500/20 data-[highlighted]:text-emerald-200",
    iconClass: "text-emerald-400",
    badgeClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  },
  "5": {
    itemActiveClass: "bg-blue-600/30 text-blue-200 font-bold",
    itemHoverClass:
      "hover:bg-blue-500/20 hover:text-blue-200 focus:bg-blue-500/20 focus:text-blue-200 data-[highlighted]:bg-blue-500/20 data-[highlighted]:text-blue-200",
    iconClass: "text-blue-400",
    badgeClass: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  },
};

export function detectMapArea(
  categoryId?: string | number | null,
  categoryName?: string | null
): MapAreaKey | null {
  const id = Number(categoryId);
  if (!Number.isNaN(id) && id > 0) {
    if (id === 1) return "arithmetic";
    if (id === 2) return "algebra";
    if (id === 3) return "trigonometry";
    if (id === 4) return "calculus";
    if (id === 22) return "geometry";
    if (id === 19) return "statistics";
    return null;
  }
  const name = (categoryName || "").toLowerCase();
  if (name.includes("aritmética") || name.includes("aritmetica")) return "arithmetic";
  if ((name.includes("álgebra") || name.includes("algebra")) && !name.includes("lineal")) return "algebra";
  if (name.includes("trigonometría") || name.includes("trigonometria")) return "trigonometry";
  if ((name.includes("cálculo diferencial") || name.includes("calculo diferencial"))) return "calculus";
  if ((name.includes("geometría") || name.includes("geometria")) && !name.includes("analítica") && !name.includes("analitica")) return "geometry";
  if (name.includes("estadística") || name.includes("estadistica")) return "statistics";
  return null;
}

export function buildNavigationTarget(
  targetArea: MapAreaKey,
  grade: string | null
): MapNavigationTarget {
  const gLabel = grade ? GRADE_LABEL_BY_ID[grade] || `${grade}° Grado` : null;

  if (targetArea === "trigonometry") {
    return {
      categoryId: 3,
      grade: null,
      area: "trigonometry",
      title: "10° Grado · Super Mapa de Trigonometría",
      badge: "Educación Media (10°) y Preuniversitario",
      summary:
        "En décimo grado darás el gran salto a la Trigonometría: dominarás ángulos, triángulos, círculo unitario, gráficas periódicas, identidades, ecuaciones trigonométricas y coordenadas polares.",
      highlights: [
        "9 dominios completos con 29 temas progresivos",
        "70 cuestionarios con gráficas exactas y guía teórica paso a paso",
        "Puente directo hacia Cálculo Diferencial (11°) y carreras STEM",
      ],
      statsLabel: "70 cuestionarios · 9 dominios",
    };
  }

  if (targetArea === "calculus") {
    return {
      categoryId: 4,
      grade: null,
      area: "calculus",
      title: "11° Grado · Mapa de Cálculo Diferencial",
      badge: "Educación Media (11°) y Universidad",
      summary:
        "En undécimo grado explorarás el Cálculo Diferencial: funciones avanzadas, límites, continuidad, derivadas, análisis gráfico de curvas y optimización aplicada.",
      highlights: [
        "Ruta completa desde funciones hasta derivadas y optimización",
        "Más de 120 cuestionarios con gráficas y ejercicios aplicados",
        "Base indispensable para Cálculo Integral, Física e Ingeniería",
      ],
      statsLabel: "120+ cuestionarios · Nivel 11° y Universitario",
    };
  }

  if (targetArea === "arithmetic") {
    return {
      categoryId: 1,
      grade,
      area: "arithmetic",
      title: gLabel ? `Aritmética · ${gLabel}` : "Mapa Completo de Aritmética",
      badge: grade && Number(grade) <= 5 ? "Primaria (1°–5°)" : "Secundaria (6°–7°)",
      summary: gLabel
        ? `Refuerza y domina las bases de ${gLabel}: operaciones con números naturales, enteros, fracciones, decimales, proporcionalidad y resolución de problemas paso a paso.`
        : "Recorre el camino completo de la Aritmética desde 1° hasta 7° grado para construir bases numéricas invencibles.",
      highlights: [
        "Ideal para repasar fundamentos clave antes de avanzar en Álgebra",
        "Ejercicios visuales interactivos adaptados al nivel escolar",
        "Progreso guiado con pistas y explicaciones detalladas",
      ],
      statsLabel: "Grados 1° a 7° · Base matemática sólida",
    };
  }

  if (targetArea === "algebra") {
    return {
      categoryId: 2,
      grade,
      area: "algebra",
      title: gLabel ? `Álgebra · ${gLabel}` : "Mapa Completo de Álgebra",
      badge: "Secundaria (8°–9°)",
      summary: gLabel
        ? `Domina el Álgebra de ${gLabel}: expresiones algebraicas, polinomios, productos notables, factorización, ecuaciones, sistemas lineales y funciones.`
        : "Explora todo el universo del Álgebra escolar (8° y 9° grado) con progreso guiado y ejercicios de nivel creciente.",
      highlights: [
        "Polinomios, factorización, radicales y ecuaciones lineales/cuadráticas",
        "Más de 200 cuestionarios estructurados por dificultad",
        "Preparación directa para Trigonometría (10°) y Cálculo (11°)",
      ],
      statsLabel: "Grados 8° y 9° · 200+ cuestionarios",
    };
  }

  if (targetArea === "geometry") {
    return {
      categoryId: 22,
      grade,
      area: "geometry",
      title: gLabel ? `Geometría · ${gLabel}` : "Mapa Completo de Geometría",
      badge: gLabel ? `Área complementaria · ${gLabel}` : "Geometría Escolar (1°–9°)",
      summary: gLabel
        ? `Complementa tu año escolar en ${gLabel} con Geometría: figuras planas, ángulos, congruencia, semejanza, teorema de Pitágoras, áreas y volúmenes.`
        : "El universo de las formas, el espacio, las construcciones y los teoremas geométricos de 1° a 9° grado.",
      highlights: [
        "Alineado grado por grado con Aritmética y Álgebra",
        "Visualizaciones geométricas claras para desarrollar intuición espacial",
        "Más de 180 cuestionarios con explicación paso a paso",
      ],
      statsLabel: "180+ cuestionarios · Grados 1° a 9°",
    };
  }

  // statistics
  return {
    categoryId: 19,
    grade,
    area: "statistics",
    title: gLabel ? `Estadística · ${gLabel}` : "Super Mapa de Estadística",
    badge: gLabel ? `Datos y Probabilidad · ${gLabel}` : "Estadística Escolar (1°–11°)",
    summary: gLabel
      ? `Domina Estadística y Probabilidad de ${gLabel}: tablas de frecuencia, gráficos, medidas de tendencia central, dispersión, combinatoria y probabilidad aplicada.`
      : "El universo de los datos, gráficos, medidas estadísticas, combinatoria y probabilidad de 1° a 11° grado.",
    highlights: [
      "Cobertura completa de 1° a 11° grado (incluyendo Educación Media)",
      "Más de 210 cuestionarios con interpretación de tablas y gráficos reales",
      "Clave para pruebas estandarizadas (ICFES / Saber 11) y ciencia de datos",
    ],
    statsLabel: "210+ cuestionarios · Grados 1° a 11°",
  };
}

export function MapGradeAreaToolbar({
  area,
  selectedGrade,
  onNavigateTarget,
  canAccessCategory,
  menuZIndexClass = "z-50",
  isGirlSecondGrade = false,
}: MapGradeAreaToolbarProps) {
  const isMediaSubject = area === "trigonometry" || area === "calculus";
  const effectiveGrade =
    area === "trigonometry" ? "10" : area === "calculus" ? "11" : selectedGrade;
  const fullMeta = FULL_MAP_META[area];
  const FullIcon = fullMeta?.Icon;
  const showBackToFullMap = !isMediaSubject && Boolean(selectedGrade) && Boolean(fullMeta);

  const isUnlocked = (catId: number) =>
    canAccessCategory ? canAccessCategory(catId) : true;

  // Determine the target area when selecting a grade from the unified 1°-11° dropdown
  const resolveTargetForGrade = (gradeId: string): MapNavigationTarget => {
    const gNum = Number(gradeId);
    if (area === "statistics") {
      return buildNavigationTarget("statistics", gradeId);
    }
    if (area === "geometry" && gNum <= 9) {
      return buildNavigationTarget("geometry", gradeId);
    }
    if (gNum <= 7) return buildNavigationTarget("arithmetic", gradeId);
    if (gNum <= 9) return buildNavigationTarget("algebra", gradeId);
    if (gNum === 10) return buildNavigationTarget("trigonometry", null);
    return buildNavigationTarget("calculus", null);
  };

  const renderGradeItem = (g: GradeOption) => {
    const target = resolveTargetForGrade(g.id);
    const isActive = effectiveGrade === g.id;
    const locked = !isUnlocked(target.categoryId);
    const useRainbow = area === "arithmetic" && Number(g.id) <= 5;
    const rainbow = useRainbow ? ARITHMETIC_PRIMARY_STYLES[g.id] : undefined;
    const Icon =
      useRainbow && g.id === "2" && isGirlSecondGrade ? Flower2 : g.icon;

    const showSubjectTag =
      area !== "statistics" &&
      !(area === "geometry" && Number(g.id) <= 9) &&
      ((area === "arithmetic" && Number(g.id) >= 8) ||
        (area === "algebra" && (Number(g.id) <= 7 || Number(g.id) >= 10)) ||
        (area === "geometry" && Number(g.id) >= 10) ||
        area === "trigonometry" ||
        area === "calculus");

    return (
      <DropdownMenuItem
        key={g.id}
        onClick={() => onNavigateTarget(target)}
        className={cn(
          "text-xs px-2.5 py-1.5 rounded-lg font-medium cursor-pointer flex items-center justify-between gap-2 transition-colors",
          isActive
            ? rainbow?.itemActiveClass || "bg-sky-600/30 text-sky-100 font-bold"
            : locked
              ? "text-slate-300 hover:bg-amber-500/15 hover:text-amber-100 focus:bg-amber-500/15"
              : rainbow?.itemHoverClass ||
                "hover:bg-sky-500/15 hover:text-sky-200 focus:bg-sky-500/15 focus:text-sky-200"
        )}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Icon
            className={cn(
              "h-3.5 w-3.5 shrink-0",
              useRainbow && g.id === "2" && isGirlSecondGrade
                ? "text-pink-400"
                : locked
                  ? "text-amber-400/80"
                  : rainbow?.iconClass || "text-sky-400"
            )}
          />
          <span className="truncate">
            {g.shortNum} {g.label}
          </span>
          {showSubjectTag && (
            <span className="text-[10px] text-slate-400 font-normal truncate">
              · {g.subjectHint}
            </span>
          )}
        </span>

        {isActive ? (
          <span
            className={cn(
              "text-[9px] border px-1.5 py-0.5 rounded font-semibold shrink-0",
              rainbow?.badgeClass || "bg-sky-500/20 text-sky-300 border-sky-500/30"
            )}
          >
            Activo
          </span>
        ) : locked ? (
          <span className="inline-flex items-center gap-1 text-[9px] bg-amber-500/15 text-amber-300 border border-amber-500/35 px-1.5 py-0.5 rounded font-semibold shrink-0">
            <Lock className="h-2.5 w-2.5" />
            Pro
          </span>
        ) : null}
      </DropdownMenuItem>
    );
  };

  // Build 1-click sibling area tabs for the currently active grade
  const areaButtons: {
    key: MapAreaKey;
    label: string;
    Icon: LucideIcon;
    activeClass: string;
    hoverClass: string;
    iconClass: string;
    target: MapNavigationTarget;
  }[] = [];

  if (effectiveGrade) {
    const gNum = Number(effectiveGrade);
    if (gNum <= 7) {
      areaButtons.push(
        {
          key: "arithmetic",
          label: "Aritmética",
          Icon: Layers,
          activeClass: "bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm",
          hoverClass: "text-slate-400 hover:text-white hover:bg-slate-800/60",
          iconClass: "text-blue-400",
          target: buildNavigationTarget("arithmetic", effectiveGrade),
        },
        {
          key: "geometry",
          label: "Geometría",
          Icon: Compass,
          activeClass: "bg-teal-500/20 text-teal-300 border border-teal-500/40 shadow-sm",
          hoverClass: "text-slate-400 hover:text-teal-300 hover:bg-slate-800/60",
          iconClass: "text-teal-400",
          target: buildNavigationTarget("geometry", effectiveGrade),
        },
        {
          key: "statistics",
          label: "Estadística",
          Icon: BarChart2,
          activeClass: "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm",
          hoverClass: "text-slate-400 hover:text-amber-300 hover:bg-slate-800/60",
          iconClass: "text-amber-400",
          target: buildNavigationTarget("statistics", effectiveGrade),
        }
      );
    } else if (gNum <= 9) {
      areaButtons.push(
        {
          key: "algebra",
          label: "Álgebra",
          Icon: Layers,
          activeClass: "bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm",
          hoverClass: "text-slate-400 hover:text-white hover:bg-slate-800/60",
          iconClass: "text-blue-400",
          target: buildNavigationTarget("algebra", effectiveGrade),
        },
        {
          key: "geometry",
          label: "Geometría",
          Icon: Compass,
          activeClass: "bg-teal-500/20 text-teal-300 border border-teal-500/40 shadow-sm",
          hoverClass: "text-slate-400 hover:text-teal-300 hover:bg-slate-800/60",
          iconClass: "text-teal-400",
          target: buildNavigationTarget("geometry", effectiveGrade),
        },
        {
          key: "statistics",
          label: "Estadística",
          Icon: BarChart2,
          activeClass: "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm",
          hoverClass: "text-slate-400 hover:text-amber-300 hover:bg-slate-800/60",
          iconClass: "text-amber-400",
          target: buildNavigationTarget("statistics", effectiveGrade),
        }
      );
    } else if (gNum === 10) {
      areaButtons.push(
        {
          key: "trigonometry",
          label: "Trigonometría",
          Icon: Triangle,
          activeClass: "bg-indigo-500/25 text-indigo-200 border border-indigo-400/50 shadow-sm",
          hoverClass: "text-slate-400 hover:text-indigo-200 hover:bg-slate-800/60",
          iconClass: "text-indigo-400",
          target: buildNavigationTarget("trigonometry", null),
        },
        {
          key: "statistics",
          label: "Estadística",
          Icon: BarChart2,
          activeClass: "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm",
          hoverClass: "text-slate-400 hover:text-amber-300 hover:bg-slate-800/60",
          iconClass: "text-amber-400",
          target: buildNavigationTarget("statistics", "10"),
        }
      );
    } else if (gNum === 11) {
      areaButtons.push(
        {
          key: "calculus",
          label: "Cálculo Dif.",
          Icon: TrendingUp,
          activeClass: "bg-emerald-500/20 text-emerald-200 border border-emerald-400/45 shadow-sm",
          hoverClass: "text-slate-400 hover:text-emerald-200 hover:bg-slate-800/60",
          iconClass: "text-emerald-400",
          target: buildNavigationTarget("calculus", null),
        },
        {
          key: "statistics",
          label: "Estadística",
          Icon: BarChart2,
          activeClass: "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm",
          hoverClass: "text-slate-400 hover:text-amber-300 hover:bg-slate-800/60",
          iconClass: "text-amber-400",
          target: buildNavigationTarget("statistics", "11"),
        }
      );
    }
  }

  return (
    <div className="flex items-center gap-2 flex-wrap justify-end">
      {/* Badge contextual limpio para Trigonometría (10°) y Cálculo Diferencial (11°) */}
      {isMediaSubject && (
        <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-200 text-[11px] font-semibold select-none">
          <GraduationCap className="h-3.5 w-3.5 text-indigo-300" />
          {area === "trigonometry"
            ? "10° Grado · Media y Preuniversitario"
            : "11° Grado · Media y Universidad"}
        </span>
      )}

      {/* Bloque 1: Volver al mapa completo del área — solo visible cuando estamos dentro de un grado */}
      {showBackToFullMap && fullMeta && FullIcon && (
        <div className="flex items-center p-1 rounded-xl bg-violet-950/45 border border-violet-400/35 shadow-inner">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigateTarget(buildNavigationTarget(area, null))}
            title={fullMeta.title}
            className="h-7 px-2.5 rounded-lg border border-transparent text-xs font-semibold flex items-center gap-1.5 transition-all text-violet-200 hover:text-white hover:bg-violet-500/25 hover:border-violet-400/40"
          >
            <FullIcon className="h-3.5 w-3.5 text-violet-300" />
            <span>{fullMeta.label}</span>
            <span className="hidden sm:inline-flex text-[9px] bg-violet-500/20 text-violet-200 border border-violet-400/30 px-1.5 py-0.5 rounded font-semibold">
              Ver todo
            </span>
          </Button>
        </div>
      )}

      {/* Bloque 2: Selector único compacto de Ruta Escolar (1°–11°) */}
      <div className="flex items-center p-1 rounded-xl bg-sky-950/40 border border-sky-400/25 shadow-inner">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "h-7 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all",
                effectiveGrade
                  ? "border-sky-400/50 bg-sky-500/20 text-sky-100 shadow-[0_0_12px_rgba(56,189,248,0.2)] hover:bg-sky-500/30"
                  : "border-transparent text-sky-200 hover:text-white hover:bg-sky-500/20"
              )}
            >
              <GraduationCap className="h-3.5 w-3.5 text-sky-400" />
              <span>
                {effectiveGrade
                  ? `Grado: ${GRADE_LABEL_BY_ID[effectiveGrade] || `${effectiveGrade}°`}`
                  : "Explorar por grado"}
              </span>
              <ChevronDown className="h-3.5 w-3.5 opacity-70 ml-0.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className={cn(
              "bg-slate-900/95 border-slate-800 text-slate-200 backdrop-blur-xl rounded-xl min-w-[235px] max-h-[72vh] overflow-y-auto shadow-2xl p-1.5",
              menuZIndexClass
            )}
          >
            <DropdownMenuLabel className="text-[10px] text-sky-400 uppercase tracking-wider font-bold px-2 py-1">
              Primaria (1° – 5°)
            </DropdownMenuLabel>
            {PRIMARY_GRADES.map(renderGradeItem)}

            <DropdownMenuSeparator className="bg-white/10 my-1.5" />
            <DropdownMenuLabel className="text-[10px] text-sky-400 uppercase tracking-wider font-bold px-2 py-1">
              Secundaria (6° – 9°)
            </DropdownMenuLabel>
            {SECONDARY_GRADES.map(renderGradeItem)}

            <DropdownMenuSeparator className="bg-white/10 my-1.5" />
            <DropdownMenuLabel className="text-[10px] text-indigo-300 uppercase tracking-wider font-bold px-2 py-1">
              Educación Media (10° – 11°)
            </DropdownMenuLabel>
            {MEDIA_GRADES.map(renderGradeItem)}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Bloque 3: Cambio directo de Área para el grado activo (1 clic) */}
      {areaButtons.length > 0 && (
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/95 border border-white/15 shadow-inner flex-wrap">
          <span className="hidden lg:inline text-[10px] font-bold uppercase tracking-wider text-slate-400 pl-1.5 pr-1 select-none">
            Área
          </span>
          {areaButtons.map((btn) => {
            const isActive = area === btn.key;
            const locked = !isActive && !isUnlocked(btn.target.categoryId);
            const Icon = btn.Icon;
            return (
              <Button
                key={btn.key}
                variant="ghost"
                size="sm"
                onClick={() => onNavigateTarget(btn.target)}
                className={cn(
                  "h-7 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all",
                  isActive ? btn.activeClass : btn.hoverClass
                )}
              >
                <Icon className={cn("h-3.5 w-3.5", btn.iconClass)} />
                <span>{btn.label}</span>
                {locked && (
                  <Lock className="h-2.5 w-2.5 text-amber-400/80 ml-0.5" />
                )}
              </Button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface GradeRoutePreviewDialogProps {
  target: MapNavigationTarget | null;
  onClose: () => void;
  onUpgradePremium: () => void;
}

export function GradeRoutePreviewDialog({
  target,
  onClose,
  onUpgradePremium,
}: GradeRoutePreviewDialogProps) {
  if (!target) return null;

  return (
    <Dialog open={!!target} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-slate-900/95 border border-indigo-500/30 text-slate-100 max-w-lg p-6 sm:p-7 rounded-3xl shadow-2xl backdrop-blur-xl">
        <DialogHeader className="space-y-3 text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-bold uppercase tracking-wider w-fit">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            {target.badge}
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-bold text-white leading-snug">
            {target.title}
          </DialogTitle>
          <DialogDescription className="text-slate-300 text-sm leading-relaxed">
            {target.summary}
          </DialogDescription>
        </DialogHeader>

        <div className="bg-slate-950/70 border border-white/10 rounded-2xl p-4 space-y-2.5 my-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span>Qué encontrarás en este mapa</span>
            <span className="text-sky-300 font-semibold normal-case">
              {target.statsLabel}
            </span>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-200">
            {target.highlights.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 mt-1.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Con <span className="text-amber-300 font-semibold">AlanMath Premium</span> puedes viajar libremente entre todos los grados (1° a 11°) y materias universitarias, avanzar sin límites y repasar temas anteriores cuando quieras.
        </p>

        <DialogFooter className="flex flex-col sm:flex-row gap-2.5 pt-2 w-full">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="w-full sm:w-auto text-slate-400 hover:text-white hover:bg-white/5 order-2 sm:order-1 text-sm"
          >
            Seguir en mi curso actual
          </Button>
          <Button
            type="button"
            onClick={() => {
              onClose();
              onUpgradePremium();
            }}
            className="w-full sm:flex-1 bg-gradient-to-r from-amber-500 via-purple-600 to-indigo-600 hover:from-amber-600 hover:via-purple-700 hover:to-indigo-700 text-white font-bold h-11 rounded-xl shadow-lg shadow-purple-600/30 gap-2 order-1 sm:order-2"
          >
            <Crown className="w-4 h-4 text-amber-300" />
            <span>Desbloquear con Premium</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
