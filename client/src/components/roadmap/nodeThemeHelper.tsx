import React, { useId } from "react";
import {
  Activity,
  BarChart2,
  BarChart3,
  BookOpen,
  Box,
  Compass,
  Crown,
  Database,
  Dice5,
  DraftingCompass,
  Flame,
  Flower2,
  Hexagon,
  Landmark,
  Layers,
  Lock,
  PencilRuler,
  Pentagon,
  PieChart,
  Play,
  Rocket,
  Shapes,
  Shield,
  Sparkles,
  Star,
  Target,
  Terminal,
  TrendingUp,
  Triangle,
  Wand2,
  Zap,
  type LucideIcon,
} from "lucide-react";

export const HEXAGON_CLIP =
  "polygon(50% 0%, 96% 25%, 96% 75%, 50% 100%, 4% 75%, 4% 25%)";
export const OCTAGON_CLIP =
  "polygon(29% 0%, 71% 0%, 100% 29%, 100% 71%, 71% 100%, 29% 100%, 0% 71%, 0% 29%)";

export type SubjectArea = "geometry" | "statistics" | "arithmetic";
export type NodeState = "completed" | "inProgress" | "available" | "locked";

export type GeometryParentShape =
  | "triangle"
  | "circle"
  | "diamond"
  | "trapezoid"
  | "star"
  | "pentagon";

export type StatisticsParentShape = "histogram" | "gauss";

const GEOMETRY_PARENT_SHAPES: GeometryParentShape[] = [
  "triangle",
  "circle",
  "diamond",
  "trapezoid",
  "star",
  "pentagon",
];

export function getGeometryParentShape(containerIndex: number): GeometryParentShape {
  return GEOMETRY_PARENT_SHAPES[
    ((containerIndex % GEOMETRY_PARENT_SHAPES.length) + GEOMETRY_PARENT_SHAPES.length) %
      GEOMETRY_PARENT_SHAPES.length
  ];
}

export function getStatisticsParentShape(
  containerIndex: number,
  nodeId?: string,
  label?: string
): StatisticsParentShape {
  const hint = `${nodeId || ""} ${label || ""}`.toLowerCase();
  if (hint.includes("normal") || hint.includes("gauss")) {
    return "gauss";
  }
  return containerIndex % 2 === 0 ? "histogram" : "gauss";
}

export interface NodeVisualContext {
  area: SubjectArea;
  gradeKey: string | null;
  isKidsGrade: boolean;
  isGirlGrade: boolean;
  isContainer: boolean;
  isMastery: boolean;
  isSpecial: boolean;
  isHighlighted: boolean;
  state: NodeState;
}

export interface GradeSubjectVisualSpec {
  containerPrefix: string;
  containerGradient: string;
  containerBorder: string;
  containerLip: string;
  containerGlow: string;
  containerTagClass: string;
  containerIcon: LucideIcon;
  missionIcon: LucideIcon;
  unlockedLineColor: string;
}

// Geometry parents use contrasting Coral / Orange tones so they stand out cleanly from Turquoise/Cyan children.
const GEO_PARENT_COLORS = {
  top: "#fb923c",
  bottom: "#c2410c",
  border: "#fed7aa",
  lip: "#7c2d12",
  glow: "rgba(249, 115, 22, 0.55)",
};

const GEOMETRY_GRADE_SPECS: Record<string, GradeSubjectVisualSpec> = {
  "1": {
    containerPrefix: "🏰 UNIDAD",
    containerGradient: "linear-gradient(180deg, #fb923c, #c2410c)",
    containerBorder: GEO_PARENT_COLORS.border,
    containerLip: GEO_PARENT_COLORS.lip,
    containerGlow: GEO_PARENT_COLORS.glow,
    containerTagClass: "text-orange-300",
    containerIcon: Shapes,
    missionIcon: Shapes,
    unlockedLineColor: "#2dd4bf",
  },
  "2": {
    containerPrefix: "🪐 SECTOR",
    containerGradient: "linear-gradient(180deg, #fb923c, #c2410c)",
    containerBorder: GEO_PARENT_COLORS.border,
    containerLip: GEO_PARENT_COLORS.lip,
    containerGlow: GEO_PARENT_COLORS.glow,
    containerTagClass: "text-orange-300",
    containerIcon: DraftingCompass,
    missionIcon: Triangle,
    unlockedLineColor: "#2dd4bf",
  },
  "3": {
    containerPrefix: "🫧 ARRECIFE",
    containerGradient: "linear-gradient(180deg, #fb923c, #c2410c)",
    containerBorder: GEO_PARENT_COLORS.border,
    containerLip: GEO_PARENT_COLORS.lip,
    containerGlow: GEO_PARENT_COLORS.glow,
    containerTagClass: "text-orange-300",
    containerIcon: Compass,
    missionIcon: Pentagon,
    unlockedLineColor: "#22d3ee",
  },
  "4": {
    containerPrefix: "🏛️ TEMPLO",
    containerGradient: "linear-gradient(180deg, #fb923c, #c2410c)",
    containerBorder: GEO_PARENT_COLORS.border,
    containerLip: GEO_PARENT_COLORS.lip,
    containerGlow: GEO_PARENT_COLORS.glow,
    containerTagClass: "text-orange-300",
    containerIcon: Landmark,
    missionIcon: PencilRuler,
    unlockedLineColor: "#14b8a6",
  },
  "5": {
    containerPrefix: "🏰 UNIDAD",
    containerGradient: "linear-gradient(180deg, #fb923c, #c2410c)",
    containerBorder: GEO_PARENT_COLORS.border,
    containerLip: GEO_PARENT_COLORS.lip,
    containerGlow: GEO_PARENT_COLORS.glow,
    containerTagClass: "text-orange-300",
    containerIcon: Box,
    missionIcon: Box,
    unlockedLineColor: "#2dd4bf",
  },
  "6": {
    containerPrefix: "⚡ NÚCLEO",
    containerGradient: "linear-gradient(180deg, #fb923c, #c2410c)",
    containerBorder: GEO_PARENT_COLORS.border,
    containerLip: GEO_PARENT_COLORS.lip,
    containerGlow: GEO_PARENT_COLORS.glow,
    containerTagClass: "text-orange-300",
    containerIcon: Zap,
    missionIcon: DraftingCompass,
    unlockedLineColor: "#2dd4bf",
  },
  "7": {
    containerPrefix: "🛡️ BASTIÓN",
    containerGradient: "linear-gradient(180deg, #fb923c, #c2410c)",
    containerBorder: GEO_PARENT_COLORS.border,
    containerLip: GEO_PARENT_COLORS.lip,
    containerGlow: GEO_PARENT_COLORS.glow,
    containerTagClass: "text-orange-300",
    containerIcon: Shield,
    missionIcon: Triangle,
    unlockedLineColor: "#14b8a6",
  },
  "8": {
    containerPrefix: "🌀 DOMINIO",
    containerGradient: "linear-gradient(180deg, #fb923c, #c2410c)",
    containerBorder: GEO_PARENT_COLORS.border,
    containerLip: GEO_PARENT_COLORS.lip,
    containerGlow: GEO_PARENT_COLORS.glow,
    containerTagClass: "text-orange-300",
    containerIcon: Hexagon,
    missionIcon: Triangle,
    unlockedLineColor: "#22d3ee",
  },
  "9": {
    containerPrefix: "🌀 DOMINIO",
    containerGradient: "linear-gradient(180deg, #fb923c, #c2410c)",
    containerBorder: GEO_PARENT_COLORS.border,
    containerLip: GEO_PARENT_COLORS.lip,
    containerGlow: GEO_PARENT_COLORS.glow,
    containerTagClass: "text-orange-300",
    containerIcon: DraftingCompass,
    missionIcon: DraftingCompass,
    unlockedLineColor: "#2dd4bf",
  },
};

// Statistics parents use contrasting Violet / Indigo tones so they stand out cleanly from Amber/Gold circular children.
const STAT_PARENT_COLORS = {
  border: "#c4b5fd",
  lip: "#3b0764",
  glow: "rgba(139, 92, 246, 0.55)",
};

const STATISTICS_GRADE_SPECS: Record<string, GradeSubjectVisualSpec> = {
  "1": {
    containerPrefix: "📊 RINCÓN",
    containerGradient: "linear-gradient(180deg, #a78bfa, #5b21b6)",
    containerBorder: STAT_PARENT_COLORS.border,
    containerLip: STAT_PARENT_COLORS.lip,
    containerGlow: STAT_PARENT_COLORS.glow,
    containerTagClass: "text-violet-300",
    containerIcon: BarChart3,
    missionIcon: BarChart2,
    unlockedLineColor: "#f59e0b",
  },
  "2": {
    containerPrefix: "🪐 SECTOR",
    containerGradient: "linear-gradient(180deg, #818cf8, #4338ca)",
    containerBorder: "#c7d2fe",
    containerLip: "#1e1b4b",
    containerGlow: STAT_PARENT_COLORS.glow,
    containerTagClass: "text-indigo-300",
    containerIcon: PieChart,
    missionIcon: BarChart3,
    unlockedLineColor: "#fbbf24",
  },
  "3": {
    containerPrefix: "🫧 ARRECIFE",
    containerGradient: "linear-gradient(180deg, #a78bfa, #4338ca)",
    containerBorder: STAT_PARENT_COLORS.border,
    containerLip: "#1e1b4b",
    containerGlow: STAT_PARENT_COLORS.glow,
    containerTagClass: "text-violet-300",
    containerIcon: TrendingUp,
    missionIcon: PieChart,
    unlockedLineColor: "#fbbf24",
  },
  "4": {
    containerPrefix: "🏛️ TEMPLO",
    containerGradient: "linear-gradient(180deg, #a78bfa, #5b21b6)",
    containerBorder: STAT_PARENT_COLORS.border,
    containerLip: STAT_PARENT_COLORS.lip,
    containerGlow: STAT_PARENT_COLORS.glow,
    containerTagClass: "text-violet-300",
    containerIcon: Landmark,
    missionIcon: BarChart2,
    unlockedLineColor: "#f59e0b",
  },
  "5": {
    containerPrefix: "🏰 UNIDAD",
    containerGradient: "linear-gradient(180deg, #a78bfa, #5b21b6)",
    containerBorder: STAT_PARENT_COLORS.border,
    containerLip: STAT_PARENT_COLORS.lip,
    containerGlow: STAT_PARENT_COLORS.glow,
    containerTagClass: "text-violet-300",
    containerIcon: PieChart,
    missionIcon: PieChart,
    unlockedLineColor: "#f59e0b",
  },
  "6": {
    containerPrefix: "⚡ NÚCLEO",
    containerGradient: "linear-gradient(180deg, #c084fc, #5b21b6)",
    containerBorder: "#e9d5ff",
    containerLip: STAT_PARENT_COLORS.lip,
    containerGlow: STAT_PARENT_COLORS.glow,
    containerTagClass: "text-purple-300",
    containerIcon: Database,
    missionIcon: BarChart3,
    unlockedLineColor: "#fbbf24",
  },
  "7": {
    containerPrefix: "🛡️ BASTIÓN",
    containerGradient: "linear-gradient(180deg, #a78bfa, #4c1d95)",
    containerBorder: STAT_PARENT_COLORS.border,
    containerLip: STAT_PARENT_COLORS.lip,
    containerGlow: STAT_PARENT_COLORS.glow,
    containerTagClass: "text-violet-300",
    containerIcon: Shield,
    missionIcon: TrendingUp,
    unlockedLineColor: "#f59e0b",
  },
  "8": {
    containerPrefix: "🌀 DOMINIO",
    containerGradient: "linear-gradient(180deg, #818cf8, #4c1d95)",
    containerBorder: STAT_PARENT_COLORS.border,
    containerLip: STAT_PARENT_COLORS.lip,
    containerGlow: STAT_PARENT_COLORS.glow,
    containerTagClass: "text-indigo-300",
    containerIcon: Layers,
    missionIcon: Dice5,
    unlockedLineColor: "#fbbf24",
  },
  "9": {
    containerPrefix: "🌀 DOMINIO",
    containerGradient: "linear-gradient(180deg, #a78bfa, #3730a3)",
    containerBorder: STAT_PARENT_COLORS.border,
    containerLip: "#1e1b4b",
    containerGlow: STAT_PARENT_COLORS.glow,
    containerTagClass: "text-violet-300",
    containerIcon: TrendingUp,
    missionIcon: TrendingUp,
    unlockedLineColor: "#fbbf24",
  },
  "10": {
    containerPrefix: "🎲 DOMINIO",
    containerGradient: "linear-gradient(180deg, #a78bfa, #4c1d95)",
    containerBorder: STAT_PARENT_COLORS.border,
    containerLip: STAT_PARENT_COLORS.lip,
    containerGlow: STAT_PARENT_COLORS.glow,
    containerTagClass: "text-violet-300",
    containerIcon: Dice5,
    missionIcon: Dice5,
    unlockedLineColor: "#fbbf24",
  },
  "11": {
    containerPrefix: "📈 DOMINIO",
    containerGradient: "linear-gradient(180deg, #c084fc, #4338ca)",
    containerBorder: "#e9d5ff",
    containerLip: "#312e81",
    containerGlow: STAT_PARENT_COLORS.glow,
    containerTagClass: "text-purple-300",
    containerIcon: Activity,
    missionIcon: Activity,
    unlockedLineColor: "#fbbf24",
  },
};

export function getGradeSubjectSpec(
  area: SubjectArea,
  gradeKey: string | null
): GradeSubjectVisualSpec | null {
  if (area === "geometry") {
    return (gradeKey && GEOMETRY_GRADE_SPECS[gradeKey]) || GEOMETRY_GRADE_SPECS["5"];
  }
  if (area === "statistics") {
    return (gradeKey && STATISTICS_GRADE_SPECS[gradeKey]) || STATISTICS_GRADE_SPECS["5"];
  }
  return null;
}

export function getGeometryPolygonPalette(ctx: NodeVisualContext): {
  clipPath: string;
  sizeClass: string;
  borderColor: string;
  faceGradient: string;
  lipColor: string;
  glowColor: string;
} {
  const clipPath = ctx.isContainer ? HEXAGON_CLIP : OCTAGON_CLIP;
  const sizeClass = ctx.isContainer ? "w-[88px] h-[88px]" : "w-20 h-20";

  if (ctx.isHighlighted) {
    return {
      clipPath,
      sizeClass,
      borderColor: "#fde047",
      faceGradient: "linear-gradient(180deg, #f59e0b, #b45309)",
      lipColor: "#78350f",
      glowColor: "rgba(251, 191, 36, 0.65)",
    };
  }

  // Child Mission nodes (Octagons in Turquoise/Cyan) — kept crisp as approved
  if (ctx.state === "completed") {
    return {
      clipPath,
      sizeClass,
      borderColor: ctx.isGirlGrade ? "#fbcfe8" : "#a7f3d0",
      faceGradient: ctx.isGirlGrade
        ? "linear-gradient(180deg, #fb7185, #e11d48)"
        : "linear-gradient(180deg, #34d399, #059669)",
      lipColor: ctx.isGirlGrade ? "#9f1239" : "#14532d",
      glowColor: ctx.isGirlGrade
        ? "rgba(244, 63, 94, 0.45)"
        : "rgba(34, 197, 94, 0.45)",
    };
  }

  if (ctx.state === "inProgress") {
    return {
      clipPath,
      sizeClass,
      borderColor: ctx.isGirlGrade ? "#e9d5ff" : "#c4b5fd",
      faceGradient: ctx.isGirlGrade
        ? "linear-gradient(180deg, #d946ef, #9333ea)"
        : "linear-gradient(180deg, #a78bfa, #6d28d9)",
      lipColor: "#4c1d95",
      glowColor: "rgba(139, 92, 246, 0.45)",
    };
  }

  if (ctx.state === "available") {
    if (ctx.isGirlGrade) {
      return {
        clipPath,
        sizeClass,
        borderColor: "#99f6e4",
        faceGradient: "linear-gradient(180deg, #2dd4bf, #9d174d)",
        lipColor: "#831843",
        glowColor: "rgba(45, 212, 191, 0.45)",
      };
    }
    if (!ctx.isKidsGrade && ctx.isSpecial) {
      return {
        clipPath,
        sizeClass,
        borderColor: "#fda4af",
        faceGradient: "linear-gradient(135deg, #0f766e, #e11d48)",
        lipColor: "#881337",
        glowColor: "rgba(244, 63, 94, 0.55)",
      };
    }
    return {
      clipPath,
      sizeClass,
      borderColor: "#67e8f9",
      faceGradient: "linear-gradient(180deg, #2dd4bf, #0e7490)",
      lipColor: "#155e75",
      glowColor: "rgba(45, 212, 191, 0.5)",
    };
  }

  return {
    clipPath,
    sizeClass,
    borderColor: !ctx.isKidsGrade ? "#f59e0b" : "#64748b",
    faceGradient: "linear-gradient(180deg, #475569, #1e293b)",
    lipColor: "#0f172a",
    glowColor: !ctx.isKidsGrade
      ? "rgba(245, 158, 11, 0.28)"
      : "rgba(15, 23, 42, 0.4)",
  };
}

export function getStatisticsNodeStyle(ctx: NodeVisualContext): {
  shapeClass: string;
  background: string;
} {
  const shapeClass = ctx.isKidsGrade
    ? "w-20 h-20 rounded-full border-4 border-b-[6px] ring-2 ring-inset ring-white/25"
    : "w-20 h-20 rounded-[20px] border-[3px] border-b-[6px] ring-2 ring-inset ring-white/20";

  if (ctx.isHighlighted) {
    return {
      shapeClass: `${shapeClass} border-yellow-200 border-b-amber-950 shadow-[0_6px_0_#78350f,0_0_30px_rgba(251,191,36,0.65)]`,
      background: "linear-gradient(180deg, #f59e0b, #b45309)",
    };
  }

  if (ctx.state === "completed") {
    return {
      shapeClass: `${shapeClass} ${
        ctx.isGirlGrade
          ? "border-pink-200 border-b-rose-950 shadow-[0_6px_0_#9f1239,0_12px_25px_rgba(244,63,94,0.45)]"
          : "border-emerald-200 border-b-green-950 shadow-[0_6px_0_#14532d,0_12px_25px_rgba(34,197,94,0.45)]"
      }`,
      background: ctx.isGirlGrade
        ? "linear-gradient(180deg, #fb7185, #e11d48)"
        : "linear-gradient(180deg, #34d399, #059669)",
    };
  }

  if (ctx.state === "inProgress") {
    return {
      shapeClass: `${shapeClass} ${
        ctx.isGirlGrade
          ? "border-purple-200 border-b-purple-950 shadow-[0_6px_0_#581c87,0_10px_20px_rgba(168,85,247,0.4)]"
          : "border-teal-200 border-b-emerald-950 shadow-[0_6px_0_#064e3b,0_10px_20px_rgba(45,212,191,0.4)]"
      }`,
      background: ctx.isGirlGrade
        ? "linear-gradient(180deg, #d946ef, #9333ea)"
        : "linear-gradient(180deg, #2dd4bf, #0d9488)",
    };
  }

  if (ctx.state === "available") {
    if (ctx.isGirlGrade) {
      return {
        shapeClass: `${shapeClass} border-amber-200 border-b-fuchsia-950 shadow-[0_6px_0_#701a75,0_12px_25px_rgba(245,158,11,0.4)]`,
        background: "linear-gradient(180deg, #fbbf24, #db2777)",
      };
    }
    return {
      shapeClass: `${shapeClass} border-amber-200 border-b-amber-950 shadow-[0_6px_0_#78350f,0_12px_25px_rgba(245,158,11,0.45)]`,
      background:
        !ctx.isKidsGrade && ctx.isSpecial
          ? "linear-gradient(135deg, #b45309, #e11d48)"
          : "linear-gradient(180deg, #fbbf24, #d97706)",
    };
  }

  return {
    shapeClass: `${shapeClass} border-slate-600 border-b-slate-900 shadow-[0_4px_0_#0f172a] opacity-80 cursor-not-allowed`,
    background: "linear-gradient(180deg, #475569, #1e293b)",
  };
}

export function getSubjectNodeIcon(
  area: SubjectArea,
  gradeKey: string | null,
  opts: {
    isContainer: boolean;
    isInProgress: boolean;
    isSpecial: boolean;
    isKidsGrade: boolean;
    isGirlGrade: boolean;
  }
): LucideIcon {
  if (area === "geometry") {
    const spec = getGradeSubjectSpec("geometry", gradeKey);
    if (opts.isContainer) {
      return opts.isKidsGrade ? spec?.containerIcon || Compass : DraftingCompass;
    }
    if (opts.isInProgress) return PencilRuler;
    if (!opts.isKidsGrade && opts.isSpecial) return Hexagon;
    return opts.isKidsGrade ? spec?.missionIcon || Triangle : Shapes;
  }

  if (area === "statistics") {
    const spec = getGradeSubjectSpec("statistics", gradeKey);
    if (opts.isContainer) {
      return opts.isKidsGrade ? spec?.containerIcon || BarChart3 : BarChart3;
    }
    if (opts.isInProgress) return TrendingUp;
    if (!opts.isKidsGrade && opts.isSpecial) return PieChart;
    return opts.isKidsGrade ? spec?.missionIcon || BarChart2 : BarChart2;
  }

  return opts.isContainer ? BookOpen : Rocket;
}

export function GeometryParentShapeSvg({
  shape,
  state,
  isGirlGrade,
  isHighlighted,
  strokeWidth = 4.5,
  className = "w-full h-full",
}: {
  shape: GeometryParentShape;
  state: NodeState;
  isGirlGrade: boolean;
  isHighlighted?: boolean;
  strokeWidth?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const gradId = `geo-grad-${uid}`;

  // Distinct Coral / Warm Orange palette (highlighted vs emerald-border when completed)
  let topColor = isGirlGrade ? "#f472b6" : "#fb923c";
  let bottomColor = isGirlGrade ? "#be185d" : "#c2410c";
  let strokeColor = isGirlGrade ? "#fbcfe8" : "#fed7aa";

  if (isHighlighted) {
    topColor = "#fde047";
    bottomColor = "#b45309";
    strokeColor = "#fef08a";
  } else if (state === "completed") {
    topColor = isGirlGrade ? "#fb7185" : "#fb923c";
    bottomColor = isGirlGrade ? "#9f1239" : "#b45309";
    strokeColor = "#86efac";
  } else if (state === "locked") {
    topColor = "#9a3412";
    bottomColor = "#431407";
    strokeColor = "#fdba74";
  }

  const shapeElement = (() => {
    switch (shape) {
      case "triangle":
        return (
          <path
            d="M 50 7 L 93 88 L 7 88 Z"
            fill={`url(#${gradId})`}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        );
      case "circle":
        return (
          <circle
            cx="50"
            cy="50"
            r="43"
            fill={`url(#${gradId})`}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
        );
      case "diamond":
        return (
          <path
            d="M 50 6 L 94 50 L 50 94 L 6 50 Z"
            fill={`url(#${gradId})`}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        );
      case "trapezoid":
        return (
          <path
            d="M 24 14 L 76 14 L 94 86 L 6 86 Z"
            fill={`url(#${gradId})`}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        );
      case "star":
        return (
          <path
            d="M 50 6 L 62 34 L 93 36 L 68 56 L 77 88 L 50 70 L 23 88 L 32 56 L 7 36 L 38 34 Z"
            fill={`url(#${gradId})`}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        );
      case "pentagon":
        return (
          <path
            d="M 50 7 L 93 38 L 77 89 L 23 89 L 7 38 Z"
            fill={`url(#${gradId})`}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        );
    }
  })();

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={topColor} />
          <stop offset="100%" stopColor={bottomColor} />
        </linearGradient>
      </defs>
      {shapeElement}
    </svg>
  );
}

export function getGeometryParentIconOffsetClass(shape: GeometryParentShape): string {
  switch (shape) {
    case "triangle":
      return "pt-5";
    case "star":
      return "pt-1";
    case "pentagon":
      return "pt-1.5";
    case "trapezoid":
      return "pt-1";
    default:
      return "";
  }
}

export function StatisticsParentShapeSvg({
  shape,
  state,
  isGirlGrade,
  isHighlighted,
  strokeWidth = 4,
  className = "w-full h-full",
}: {
  shape: StatisticsParentShape;
  state: NodeState;
  isGirlGrade: boolean;
  isHighlighted?: boolean;
  strokeWidth?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const gradId = `stat-grad-${uid}`;

  // Distinct Royal Violet / Indigo palette (contrasts boldly with Amber/Gold circular children)
  let topColor = isGirlGrade ? "#e879f9" : "#a78bfa";
  let bottomColor = isGirlGrade ? "#7e22ce" : "#4338ca";
  let strokeColor = isGirlGrade ? "#f5d0fe" : "#ddd6fe";

  if (isHighlighted) {
    topColor = "#fde047";
    bottomColor = "#b45309";
    strokeColor = "#fef08a";
  } else if (state === "completed") {
    topColor = isGirlGrade ? "#e879f9" : "#8b5cf6";
    bottomColor = isGirlGrade ? "#7e22ce" : "#3730a3";
    strokeColor = "#86efac";
  } else if (state === "locked") {
    topColor = "#6d28d9";
    bottomColor = "#2e1065";
    strokeColor = "#c4b5fd";
  }

  return (
    <svg viewBox="0 0 112 92" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={topColor} />
          <stop offset="100%" stopColor={bottomColor} />
        </linearGradient>
      </defs>

      {shape === "histogram" ? (
        <>
          <path
            d="M 8 83 L 8 44 Q 8 40 12 40 L 32 40 L 32 24 Q 32 20 36 20 L 56 20 L 56 11 Q 56 7 60 7 L 76 7 Q 80 7 80 11 L 80 30 L 100 30 Q 104 30 104 34 L 104 83 Z"
            fill={`url(#${gradId})`}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Subtle seams between adjacent bars so it reads unmistakably as joined chart bars */}
          <line x1="32" y1="40" x2="32" y2="81" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
          <line x1="56" y1="20" x2="56" y2="81" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
          <line x1="80" y1="30" x2="80" y2="81" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
        </>
      ) : (
        <>
          <path
            d="M 6 82 C 20 82, 26 70, 34 42 C 40 20, 46 9, 56 9 C 66 9, 72 20, 78 42 C 86 70, 92 82, 106 82 Z"
            fill={`url(#${gradId})`}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Subtle dashed symmetry line for the Gauss bell curve */}
          <line
            x1="56"
            y1="14"
            x2="56"
            y2="79"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
        </>
      )}
    </svg>
  );
}

export {
  Activity,
  BarChart2,
  BarChart3,
  Compass,
  Crown,
  Database,
  Dice5,
  DraftingCompass,
  Flame,
  Flower2,
  Hexagon,
  Landmark,
  Layers,
  Lock,
  PencilRuler,
  Pentagon,
  PieChart,
  Play,
  Rocket,
  Shapes,
  Shield,
  Sparkles,
  Star,
  Target,
  Terminal,
  TrendingUp,
  Triangle,
  Wand2,
  Zap,
};
