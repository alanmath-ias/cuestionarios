import React from "react";
import { Button } from "@/components/ui/button";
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
  Award,
  BarChart2,
  BookOpen,
  Check,
  ChevronDown,
  Compass,
  Flame,
  Flower2,
  GraduationCap,
  Landmark,
  Layers,
  Rocket,
  Sparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";

export type MapAreaKey = "arithmetic" | "algebra" | "geometry" | "statistics";

interface GradeOption {
  id: string;
  label: string;
  icon: LucideIcon;
  itemActiveClass?: string;
  itemHoverClass?: string;
  iconClass?: string;
  badgeClass?: string;
}

interface MapGradeAreaToolbarProps {
  area: MapAreaKey;
  selectedGrade: string | null;
  onSelectGrade: (grade: string | null) => void;
  onSelectArea: (targetCategoryId: "1" | "2" | "22" | "19") => void;
  menuZIndexClass?: string;
  isGirlSecondGrade?: boolean;
}

const FULL_MAP_META: Record<
  MapAreaKey,
  { label: string; title: string; Icon: LucideIcon }
> = {
  arithmetic: {
    label: "Toda la Aritmética",
    title: "Ver el mapa completo con todo el contenido de Aritmética",
    Icon: Sparkles,
  },
  algebra: {
    label: "Toda el Álgebra",
    title: "Ver el mapa completo con todo el contenido de Álgebra",
    Icon: Sparkles,
  },
  geometry: {
    label: "Toda la Geometría",
    title: "Ver el mapa completo con todo el contenido de Geometría",
    Icon: Compass,
  },
  statistics: {
    label: "Toda la Estadística",
    title: "Ver el mapa completo con todo el contenido de Estadística",
    Icon: BarChart2,
  },
};

const PRIMARY_GRADES: GradeOption[] = [
  { id: "1", label: "Primero", icon: BookOpen },
  { id: "2", label: "Segundo", icon: Rocket },
  { id: "3", label: "Tercero", icon: Compass },
  { id: "4", label: "Cuarto", icon: Landmark },
  { id: "5", label: "Quinto", icon: BookOpen },
];

const ARITHMETIC_PRIMARY_STYLES: Record<
  string,
  Omit<GradeOption, "id" | "label" | "icon">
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

const SECONDARY_6_TO_9: GradeOption[] = [
  { id: "6", label: "Sexto", icon: Zap },
  { id: "7", label: "Séptimo", icon: Flame },
  { id: "8", label: "Octavo", icon: Layers },
  { id: "9", label: "Noveno", icon: Sparkles },
];

const MEDIA_10_TO_11: GradeOption[] = [
  { id: "10", label: "Décimo", icon: Landmark },
  { id: "11", label: "Undécimo", icon: Sparkles },
];

const GRADE_LABEL_BY_ID: Record<string, string> = {
  "1": "Primero",
  "2": "Segundo",
  "3": "Tercero",
  "4": "Cuarto",
  "5": "Quinto",
  "6": "Sexto",
  "7": "Séptimo",
  "8": "Octavo",
  "9": "Noveno",
  "10": "Décimo",
  "11": "Undécimo",
};

const gradeButtonClass = (active: boolean) =>
  cn(
    "h-7 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all",
    active
      ? "border-sky-400/60 bg-sky-500/25 text-sky-100 shadow-[0_0_12px_rgba(56,189,248,0.25)]"
      : "border-transparent bg-transparent text-slate-300 hover:text-sky-100 hover:bg-sky-500/15"
  );

export function detectMapArea(
  categoryId?: string | number | null,
  categoryName?: string | null
): MapAreaKey | null {
  const id = Number(categoryId);
  const name = (categoryName || "").toLowerCase();
  if (id === 1 || name.includes("aritmética") || name.includes("aritmetica")) {
    return "arithmetic";
  }
  if (id === 2 || name.includes("álgebra") || name.includes("algebra")) {
    return "algebra";
  }
  if (id === 22 || name.includes("geometría") || name.includes("geometria")) {
    return "geometry";
  }
  if (id === 19 || name.includes("estadística") || name.includes("estadistica")) {
    return "statistics";
  }
  return null;
}

export function MapGradeAreaToolbar({
  area,
  selectedGrade,
  onSelectGrade,
  onSelectArea,
  menuZIndexClass = "z-50",
  isGirlSecondGrade = false,
}: MapGradeAreaToolbarProps) {
  const fullMeta = FULL_MAP_META[area];
  const FullIcon = fullMeta.Icon;
  const isFullMapActive = !selectedGrade;

  const isPrimarySelected = ["1", "2", "3", "4", "5"].includes(selectedGrade || "");
  const isSecondary67Selected = ["6", "7"].includes(selectedGrade || "");
  const isSecondary69Selected = ["6", "7", "8", "9"].includes(selectedGrade || "");
  const isMediaSelected = ["10", "11"].includes(selectedGrade || "");

  const renderDropdownOptions = (
    items: GradeOption[],
    useArithmeticRainbow: boolean
  ) =>
    items.map((g) => {
      const Icon =
        useArithmeticRainbow && g.id === "2" && isGirlSecondGrade
          ? Flower2
          : g.icon;
      const isActive = selectedGrade === g.id;
      const rainbow = useArithmeticRainbow
        ? ARITHMETIC_PRIMARY_STYLES[g.id]
        : undefined;
      const activeClass =
        rainbow?.itemActiveClass || "bg-sky-600/30 text-sky-100 font-bold";
      const hoverClass =
        rainbow?.itemHoverClass ||
        "hover:bg-sky-500/15 hover:text-sky-200 focus:bg-sky-500/15 focus:text-sky-200";
      const iconClass =
        useArithmeticRainbow && g.id === "2" && isGirlSecondGrade
          ? "text-pink-400"
          : rainbow?.iconClass || "text-sky-400";
      const badgeClass =
        rainbow?.badgeClass || "bg-sky-500/20 text-sky-300 border-sky-500/30";

      return (
        <DropdownMenuItem
          key={g.id}
          onClick={() => onSelectGrade(g.id)}
          className={cn(
            "text-xs px-2 py-1.5 rounded-lg font-medium cursor-pointer flex items-center justify-between transition-colors",
            isActive ? activeClass : hoverClass
          )}
        >
          <span className="flex items-center gap-1.5">
            <Icon className={cn("h-3.5 w-3.5", iconClass)} />
            {g.label}
          </span>
          {isActive && (
            <span
              className={cn(
                "text-[9px] border px-1.5 py-0.5 rounded font-semibold",
                badgeClass
              )}
            >
              Activo
            </span>
          )}
        </DropdownMenuItem>
      );
    });

  return (
    <div className="flex items-center gap-2.5 flex-wrap justify-end">
      {/* Grupo 1: Contenido completo del área (Tono Violeta / Fucsia) */}
      <div className="flex items-center p-1 rounded-xl bg-violet-950/45 border border-violet-400/35 shadow-inner">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onSelectGrade(null)}
          title={fullMeta.title}
          className={cn(
            "h-7 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all",
            isFullMapActive
              ? "border-fuchsia-400/60 bg-gradient-to-r from-violet-500/35 to-fuchsia-500/30 text-violet-50 shadow-[0_0_14px_rgba(192,38,211,0.3)] hover:from-violet-500/45 hover:to-fuchsia-500/40"
              : "border-transparent text-violet-200 hover:text-white hover:bg-violet-500/25 hover:border-violet-400/40"
          )}
        >
          <FullIcon
            className={cn(
              "h-3.5 w-3.5",
              isFullMapActive ? "text-fuchsia-300" : "text-violet-300"
            )}
          />
          <span>{fullMeta.label}</span>
          {isFullMapActive ? (
            <span className="hidden sm:inline-flex items-center gap-0.5 text-[9px] bg-fuchsia-400/20 text-fuchsia-200 border border-fuchsia-400/35 px-1.5 py-0.5 rounded font-bold">
              <Check className="h-2.5 w-2.5" />
              Completo
            </span>
          ) : (
            <span className="hidden sm:inline-flex text-[9px] bg-violet-500/20 text-violet-200 border border-violet-400/30 px-1.5 py-0.5 rounded font-semibold">
              Ver todo
            </span>
          )}
        </Button>
      </div>

      {/* Grupo 2: Selector por Grado (Tono Azul Cielo / Sky) */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-sky-950/40 border border-sky-400/25 shadow-inner flex-wrap">
        <span className="hidden lg:inline text-[10px] font-bold uppercase tracking-wider text-sky-300/80 pl-1.5 pr-1 select-none">
          Por grado
        </span>

        {area === "algebra" ? (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSelectGrade("8")}
              className={gradeButtonClass(selectedGrade === "8")}
            >
              <Layers className="h-3.5 w-3.5 text-sky-400" />
              <span>Octavo</span>
              {selectedGrade === "8" && (
                <span className="text-[9px] bg-sky-500/30 text-sky-100 border border-sky-400/40 px-1.5 py-0.5 rounded font-bold">
                  Activo
                </span>
              )}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSelectGrade("9")}
              className={gradeButtonClass(selectedGrade === "9")}
            >
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
              <span>Noveno</span>
              {selectedGrade === "9" && (
                <span className="text-[9px] bg-sky-500/30 text-sky-100 border border-sky-400/40 px-1.5 py-0.5 rounded font-bold">
                  Activo
                </span>
              )}
            </Button>
          </>
        ) : (
          <>
            {/* Primaria (1° a 5°) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={gradeButtonClass(isPrimarySelected)}
                >
                  <BookOpen className="h-3.5 w-3.5 text-sky-400" />
                  <span>
                    {isPrimarySelected && selectedGrade
                      ? GRADE_LABEL_BY_ID[selectedGrade]
                      : "Primaria"}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60 ml-0.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className={cn(
                  "bg-slate-900/95 border-slate-800 text-slate-200 backdrop-blur-xl rounded-xl min-w-[175px] shadow-2xl p-1.5",
                  menuZIndexClass
                )}
              >
                <DropdownMenuLabel className="text-[10px] text-sky-400 uppercase tracking-wider font-bold px-2 py-1">
                  Grados de Primaria
                </DropdownMenuLabel>
                {renderDropdownOptions(
                  PRIMARY_GRADES.slice(0, 4),
                  area === "arithmetic"
                )}
                {area === "arithmetic" && (
                  <DropdownMenuSeparator className="bg-white/5 my-1" />
                )}
                {renderDropdownOptions(
                  PRIMARY_GRADES.slice(4),
                  area === "arithmetic"
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Secundaria */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={gradeButtonClass(
                    area === "arithmetic"
                      ? isSecondary67Selected
                      : isSecondary69Selected
                  )}
                >
                  <GraduationCap className="h-3.5 w-3.5 text-sky-400" />
                  <span>
                    {(area === "arithmetic"
                      ? isSecondary67Selected
                      : isSecondary69Selected) && selectedGrade
                      ? GRADE_LABEL_BY_ID[selectedGrade]
                      : "Secundaria"}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60 ml-0.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className={cn(
                  "bg-slate-900/95 border-slate-800 text-slate-200 backdrop-blur-xl rounded-xl min-w-[175px] shadow-2xl p-1.5",
                  menuZIndexClass
                )}
              >
                <DropdownMenuLabel className="text-[10px] text-sky-400 uppercase tracking-wider font-bold px-2 py-1">
                  Bachillerato / Secundaria
                </DropdownMenuLabel>
                {area === "arithmetic" ? (
                  <>
                    {renderDropdownOptions(SECONDARY_6_TO_9.slice(0, 2), true)}
                    <DropdownMenuSeparator className="bg-white/5 my-1" />
                    {["Octavo", "Noveno", "Décimo", "Undécimo"].map((g) => (
                      <DropdownMenuItem
                        key={g}
                        disabled
                        className="text-xs text-slate-500 cursor-not-allowed px-2 py-1.5 rounded-lg flex items-center justify-between"
                      >
                        <span>{g}</span>
                        <span className="text-[9px] bg-slate-800/80 text-slate-500 px-1.5 py-0.5 rounded font-mono">
                          Próx.
                        </span>
                      </DropdownMenuItem>
                    ))}
                  </>
                ) : (
                  renderDropdownOptions(SECONDARY_6_TO_9, false)
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Educación Media (10° y 11° en Estadística) */}
            {area === "statistics" && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={gradeButtonClass(isMediaSelected)}
                  >
                    <Award className="h-3.5 w-3.5 text-sky-400" />
                    <span>
                      {isMediaSelected && selectedGrade
                        ? GRADE_LABEL_BY_ID[selectedGrade]
                        : "Media"}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 opacity-60 ml-0.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className={cn(
                    "bg-slate-900/95 border-slate-800 text-slate-200 backdrop-blur-xl rounded-xl min-w-[175px] shadow-2xl p-1.5",
                    menuZIndexClass
                  )}
                >
                  <DropdownMenuLabel className="text-[10px] text-sky-400 uppercase tracking-wider font-bold px-2 py-1">
                    Estadística Media
                  </DropdownMenuLabel>
                  {renderDropdownOptions(MEDIA_10_TO_11, false)}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </>
        )}
      </div>

      {/* Grupo 3: Cambio de Área para el Grado Seleccionado (Tono Pizarra / Áreas) */}
      {selectedGrade && (
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/95 border border-white/15 shadow-inner flex-wrap">
          <span className="hidden lg:inline text-[10px] font-bold uppercase tracking-wider text-slate-400 pl-1.5 pr-1 select-none">
            Área
          </span>

          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              onSelectArea(["8", "9"].includes(selectedGrade) ? "2" : "1")
            }
            className={cn(
              "h-7 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all",
              area === "arithmetic" || area === "algebra"
                ? "bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            )}
          >
            <Layers className="h-3.5 w-3.5 text-blue-400" />
            <span>
              {["8", "9"].includes(selectedGrade) ? "Álgebra" : "Aritmética"}
            </span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onSelectArea("22")}
            className={cn(
              "h-7 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all",
              area === "geometry"
                ? "bg-teal-500/20 text-teal-300 border border-teal-500/40 shadow-sm"
                : "text-slate-400 hover:text-teal-300 hover:bg-slate-800/60"
            )}
          >
            <Compass className="h-3.5 w-3.5 text-teal-400" />
            <span>Geometría</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onSelectArea("19")}
            className={cn(
              "h-7 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all",
              area === "statistics"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                : "text-slate-400 hover:text-amber-300 hover:bg-slate-800/60"
            )}
          >
            <BarChart2 className="h-3.5 w-3.5 text-amber-400" />
            <span>Estadística</span>
          </Button>
        </div>
      )}
    </div>
  );
}
