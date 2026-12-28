import React, { useId } from "react";
import { Lock, Star } from "lucide-react";
import { motion } from "framer-motion";
import { HEXAGON_CLIP, OCTAGON_CLIP, type NodeState } from "./nodeThemeHelper";

export const CHAMFER_CLIP =
  "polygon(18% 0%, 82% 0%, 100% 18%, 100% 82%, 82% 100%, 18% 100%, 0% 82%, 0% 18%)";

export const INTEGRAL_ARCH_CLIP =
  "polygon(0% 18%, 22% 6%, 50% 0%, 78% 6%, 100% 18%, 100% 100%, 0% 100%)";

export type SuperMapThemeId =
  | "arithmetic"
  | "algebra"
  | "trigonometry"
  | "calculus"
  | "integral"
  | "diffeq"
  | "physics"
  | "analyticGeometry"
  | "linearAlgebra"
  | "fourier"
  | "multivariable"
  | "circuits1"
  | "circuits2";

export type ParentSilhouetteId =
  | "medal"
  | "abacusTile"
  | "shield"
  | "hexDiamond"
  | "unitDisc"
  | "sectorWedge"
  | "coordSquare"
  | "conicArch"
  | "curveCrest"
  | "slopeBevel"
  | "areaDome"
  | "steppedArch"
  | "isoPrism"
  | "contourHex"
  | "phaseRing"
  | "flowCrest"
  | "matrixFrame"
  | "parallelo"
  | "gearWheel"
  | "mechShield"
  | "icChip"
  | "pcbOctagon"
  | "oscilloscope"
  | "waveModule"
  | "spectrumCrown"
  | "wavePacket";

export type ChildVariant =
  | "circle"
  | "hex"
  | "chamfer"
  | "rounded"
  | "integralArch"
  | "matrixCard"
  | "pcbChip"
  | "coordSquare"
  | "scopeCard"
  | "spectralCard"
  | "flowPill";

export type SubjectSymbolId =
  // Circuitos I
  | "resistor"
  | "capacitor"
  | "inductor"
  | "dcSource"
  | "circuitNode"
  // Circuitos II
  | "acSource"
  | "phasor"
  | "transformer"
  | "oscilloscope"
  | "laplaceBlock"
  // Física Mecánica
  | "pendulum"
  | "inclinedBlock"
  | "springMass"
  | "pulley"
  | "vectorForce"
  | "gearTorque"
  // Aritmética
  | "arithOps"
  | "abacus"
  | "fraction"
  | "numberLine"
  // Álgebra
  | "balanceScale"
  | "variableX"
  | "parabolaCurve"
  | "factorBrackets"
  // Trigonometría
  | "unitCircle"
  | "rightTriangle"
  | "sineWave"
  | "polarRose"
  // Geometría Analítica
  | "cartesianLine"
  | "ellipseConic"
  | "parabolaFocus"
  | "hyperbolaConic"
  | "space3D"
  // Cálculo Diferencial
  | "tangentCurve"
  | "derivativeSym"
  | "limitArrow"
  | "extremaPeak"
  // Cálculo Integral
  | "riemannArea"
  | "integralSign"
  | "volumeRevolution"
  | "antiderivCurve"
  // Cálculo Multivariado
  | "saddleSurface"
  | "contourLines"
  | "gradientField"
  | "tripleCube"
  // Ecuaciones Diferenciales
  | "slopeField"
  | "phaseSpiral"
  | "dampedWave"
  | "laplaceShift"
  // Álgebra Lineal
  | "matrixBrackets"
  | "vectorSpan"
  | "eigenArrow"
  | "gridTransform"
  // Análisis de Fourier
  | "harmonicSpectrum"
  | "squareApprox"
  | "waveSum"
  | "dftPulse"
  // Símbolos específicos por Dominio (Opción B)
  | "vennDiagram"
  | "numberSet"
  | "romanNumeral"
  | "divisibilityTree"
  | "powerRoot"
  | "decimalPoint"
  | "proportionRatio"
  | "unitRuler"
  | "patternSeq"
  | "appliedTarget"
  | "polyOps"
  | "specialProduct"
  | "longDivision"
  | "inequalitySign"
  | "intersectLines"
  | "expCurve"
  | "logCurve"
  | "functionMachine"
  | "angleArc"
  | "obliqueTriangle"
  | "trigIdentity"
  | "complexPlane"
  | "circleConic"
  | "locusCurve"
  | "conicSection"
  | "sigmaSum"
  | "taylorSeries"
  | "improperTail"
  | "spaceCurve3D"
  | "doubleGrid"
  | "fluxSurface"
  | "detBars"
  | "subspacePlane"
  | "orthoProj"
  | "spectralEllipse"
  | "jordanBlock"
  | "kinematics1D"
  | "projectileArc"
  | "collisionBalls"
  | "angularSpin"
  | "orbitPlanet"
  | "theveninEq"
  | "opAmp"
  | "rlcTank"
  | "threePhase"
  | "acPowerTriangle"
  | "convolution"
  | "diracImpulse"
  | "sampledWave";

export interface NodePaletteColors {
  top: string;
  bottom: string;
  border: string;
  lip: string;
  glow: string;
}

export interface SuperMapThemeConfig {
  id: SuperMapThemeId;
  codiceTitle: string;
  macroDomainLabel: string;
  domainBadgeLabel: string;
  domainBadgeClass: string;
  legendBorderClass: string;
  legendTitleClass: string;
  legendParentTextClass: string;
  unlockedLineColor: string;
  parentShapes: ParentSilhouetteId[];
  parentPalette: NodePaletteColors & {
    lockedTop: string;
    lockedBottom: string;
    lockedBorder: string;
  };
  parentIconOffsetClass: string;
  childStyle: {
    variant: ChildVariant;
    available: NodePaletteColors;
    inProgress: NodePaletteColors;
  };
  containerLabelClass: string;
  availableLabelClass: string;
  inProgressLabelClass: string;
  legendSymbol: SubjectSymbolId;
  symbols: {
    parent: SubjectSymbolId[];
    child: SubjectSymbolId[];
  };
}

export function resolveSuperMapThemeId(
  categoryId: number,
  title?: string,
  isKidsGrade?: boolean
): SuperMapThemeId | null {
  if (isKidsGrade) return null;

  const id = Number(categoryId);
  if (id === 22 || id === 19) return null; // Handled by isGeometria / isEstadistica
  if (id === 1) return "arithmetic";
  if (id === 2) return "algebra";
  if (id === 3) return "trigonometry";
  if (id === 4) return "calculus";
  if (id === 5) return "integral";
  if (id === 6) return "diffeq";
  if (id === 10) return "physics";
  if (id === 16) return "analyticGeometry";
  if (id === 17) return "linearAlgebra";
  if (id === 18) return "fourier";
  if (id === 23) return "multivariable";
  if (id === 24) return "circuits1";
  if (id === 25) return "circuits2";

  const t = (title || "").toLowerCase();
  if (!t) return null;
  if (t.includes("analít") || t.includes("analit")) return "analyticGeometry";
  if (t.includes("lineal")) return "linearAlgebra";
  if (/circuitos.*(ii|\b2\b)/.test(t)) return "circuits2";
  if (t.includes("circuito")) return "circuits1";
  if (t.includes("fourier")) return "fourier";
  if (t.includes("multivariad")) return "multivariable";
  if (t.includes("ecuaciones diferenciales") || t.includes("edo")) return "diffeq";
  if (t.includes("integral")) return "integral";
  if (t.includes("diferencial") || t.includes("cálculo") || t.includes("calculo")) return "calculus";
  if (t.includes("física") || t.includes("fisica") || t.includes("mecánic") || t.includes("mecanic")) return "physics";
  if (t.includes("trigonom")) return "trigonometry";
  if (t.includes("álgebra") || t.includes("algebra")) return "algebra";
  if (t.includes("aritmét") || t.includes("aritmet")) return "arithmetic";

  return null;
}

export const SUBJECT_MAP_THEMES: Record<SuperMapThemeId, SuperMapThemeConfig> = {
  arithmetic: {
    id: "arithmetic",
    codiceTitle: "Códice de Aritmética",
    macroDomainLabel: "Macro-Dominios Numéricos",
    domainBadgeLabel: "🔢 Dominio Numérico",
    domainBadgeClass: "text-amber-300",
    legendBorderClass: "border-sky-500/40",
    legendTitleClass: "text-sky-300",
    legendParentTextClass: "text-amber-300",
    unlockedLineColor: "#38bdf8",
    parentShapes: ["medal", "abacusTile"],
    parentPalette: {
      top: "#fbbf24",
      bottom: "#b45309",
      border: "#fde68a",
      lip: "#78350f",
      glow: "rgba(245, 158, 11, 0.55)",
      lockedTop: "#92400e",
      lockedBottom: "#451a03",
      lockedBorder: "#fcd34d",
    },
    parentIconOffsetClass: "",
    childStyle: {
      variant: "circle",
      available: {
        top: "#38bdf8",
        bottom: "#1d4ed8",
        border: "#bae6fd",
        lip: "#1e3a8a",
        glow: "rgba(56, 189, 248, 0.5)",
      },
      inProgress: {
        top: "#a78bfa",
        bottom: "#6d28d9",
        border: "#ddd6fe",
        lip: "#4c1d95",
        glow: "rgba(139, 92, 246, 0.45)",
      },
    },
    containerLabelClass: "bg-amber-950/80 border-amber-400/75 text-amber-100",
    availableLabelClass: "bg-sky-950/60 border-sky-400/60 text-sky-200",
    inProgressLabelClass: "bg-violet-950/60 border-violet-400/60 text-violet-200",
    legendSymbol: "arithOps",
    symbols: {
      parent: ["arithOps", "abacus"],
      child: ["arithOps", "fraction", "numberLine", "abacus"],
    },
  },

  algebra: {
    id: "algebra",
    codiceTitle: "Códice de Álgebra",
    macroDomainLabel: "Macro-Dominios Algebraicos",
    domainBadgeLabel: "⚖️ Dominio Algebraico",
    domainBadgeClass: "text-cyan-300",
    legendBorderClass: "border-indigo-500/45",
    legendTitleClass: "text-indigo-300",
    legendParentTextClass: "text-cyan-300",
    unlockedLineColor: "#818cf8",
    parentShapes: ["shield", "hexDiamond"],
    parentPalette: {
      top: "#22d3ee",
      bottom: "#0369a1",
      border: "#a5f3fc",
      lip: "#0c4a6e",
      glow: "rgba(34, 211, 238, 0.5)",
      lockedTop: "#155e75",
      lockedBottom: "#082f49",
      lockedBorder: "#67e8f9",
    },
    parentIconOffsetClass: "",
    childStyle: {
      variant: "hex",
      available: {
        top: "#818cf8",
        bottom: "#4338ca",
        border: "#c7d2fe",
        lip: "#312e81",
        glow: "rgba(99, 102, 241, 0.5)",
      },
      inProgress: {
        top: "#f472b6",
        bottom: "#be185d",
        border: "#fbcfe8",
        lip: "#831843",
        glow: "rgba(236, 72, 153, 0.45)",
      },
    },
    containerLabelClass: "bg-cyan-950/80 border-cyan-400/75 text-cyan-100",
    availableLabelClass: "bg-indigo-950/65 border-indigo-400/60 text-indigo-200",
    inProgressLabelClass: "bg-pink-950/60 border-pink-400/60 text-pink-200",
    legendSymbol: "variableX",
    symbols: {
      parent: ["balanceScale", "variableX"],
      child: ["variableX", "factorBrackets", "parabolaCurve", "balanceScale"],
    },
  },

  trigonometry: {
    id: "trigonometry",
    codiceTitle: "Códice de Trigonometría",
    macroDomainLabel: "Macro-Dominios Trigonométricos",
    domainBadgeLabel: "∠ Dominio Angular",
    domainBadgeClass: "text-fuchsia-300",
    legendBorderClass: "border-fuchsia-500/40",
    legendTitleClass: "text-fuchsia-300",
    legendParentTextClass: "text-fuchsia-300",
    unlockedLineColor: "#e879f9",
    parentShapes: ["unitDisc", "sectorWedge"],
    parentPalette: {
      top: "#e879f9",
      bottom: "#a21caf",
      border: "#f5d0fe",
      lip: "#701a75",
      glow: "rgba(217, 70, 239, 0.55)",
      lockedTop: "#86198f",
      lockedBottom: "#4a044e",
      lockedBorder: "#f0abfc",
    },
    parentIconOffsetClass: "",
    childStyle: {
      variant: "chamfer",
      available: {
        top: "#22d3ee",
        bottom: "#0e7490",
        border: "#a5f3fc",
        lip: "#155e75",
        glow: "rgba(34, 211, 238, 0.5)",
      },
      inProgress: {
        top: "#fbbf24",
        bottom: "#d97706",
        border: "#fde68a",
        lip: "#78350f",
        glow: "rgba(245, 158, 11, 0.45)",
      },
    },
    containerLabelClass: "bg-fuchsia-950/80 border-fuchsia-400/75 text-fuchsia-100",
    availableLabelClass: "bg-cyan-950/60 border-cyan-400/60 text-cyan-200",
    inProgressLabelClass: "bg-amber-950/60 border-amber-400/60 text-amber-200",
    legendSymbol: "unitCircle",
    symbols: {
      parent: ["unitCircle", "rightTriangle"],
      child: ["unitCircle", "rightTriangle", "sineWave", "polarRose"],
    },
  },

  analyticGeometry: {
    id: "analyticGeometry",
    codiceTitle: "Códice de Geom. Analítica",
    macroDomainLabel: "Macro-Dominios Analíticos",
    domainBadgeLabel: "⊕ Dominio Cartesiano",
    domainBadgeClass: "text-cyan-300",
    legendBorderClass: "border-cyan-500/40",
    legendTitleClass: "text-cyan-300",
    legendParentTextClass: "text-cyan-300",
    unlockedLineColor: "#fb923c",
    parentShapes: ["coordSquare", "conicArch"],
    parentPalette: {
      top: "#22d3ee",
      bottom: "#0e7490",
      border: "#a5f3fc",
      lip: "#164e63",
      glow: "rgba(34, 211, 238, 0.55)",
      lockedTop: "#155e75",
      lockedBottom: "#083344",
      lockedBorder: "#67e8f9",
    },
    parentIconOffsetClass: "",
    childStyle: {
      variant: "coordSquare",
      available: {
        top: "#fb923c",
        bottom: "#c2410c",
        border: "#fed7aa",
        lip: "#7c2d12",
        glow: "rgba(249, 115, 22, 0.5)",
      },
      inProgress: {
        top: "#a78bfa",
        bottom: "#6d28d9",
        border: "#ddd6fe",
        lip: "#4c1d95",
        glow: "rgba(139, 92, 246, 0.45)",
      },
    },
    containerLabelClass: "bg-cyan-950/80 border-cyan-400/75 text-cyan-100",
    availableLabelClass: "bg-orange-950/60 border-orange-400/60 text-orange-200",
    inProgressLabelClass: "bg-violet-950/60 border-violet-400/60 text-violet-200",
    legendSymbol: "cartesianLine",
    symbols: {
      parent: ["cartesianLine", "ellipseConic"],
      child: ["cartesianLine", "parabolaFocus", "ellipseConic", "hyperbolaConic", "space3D"],
    },
  },

  calculus: {
    id: "calculus",
    codiceTitle: "Códice de Cálc. Diferencial",
    macroDomainLabel: "Macro-Dominios Diferenciales",
    domainBadgeLabel: "f'(x) Dominio Diferencial",
    domainBadgeClass: "text-orange-300",
    legendBorderClass: "border-blue-500/45",
    legendTitleClass: "text-blue-300",
    legendParentTextClass: "text-orange-300",
    unlockedLineColor: "#60a5fa",
    parentShapes: ["curveCrest", "slopeBevel"],
    parentPalette: {
      top: "#fb923c",
      bottom: "#c2410c",
      border: "#fed7aa",
      lip: "#7c2d12",
      glow: "rgba(249, 115, 22, 0.52)",
      lockedTop: "#9a3412",
      lockedBottom: "#431407",
      lockedBorder: "#fdba74",
    },
    parentIconOffsetClass: "pt-1",
    childStyle: {
      variant: "rounded",
      available: {
        top: "#60a5fa",
        bottom: "#1d4ed8",
        border: "#bfdbfe",
        lip: "#1e3a8a",
        glow: "rgba(59, 130, 246, 0.52)",
      },
      inProgress: {
        top: "#c084fc",
        bottom: "#7e22ce",
        border: "#e9d5ff",
        lip: "#581c87",
        glow: "rgba(168, 85, 247, 0.45)",
      },
    },
    containerLabelClass: "bg-orange-950/80 border-orange-400/75 text-orange-100",
    availableLabelClass: "bg-blue-950/60 border-blue-400/60 text-blue-200",
    inProgressLabelClass: "bg-purple-950/60 border-purple-400/60 text-purple-200",
    legendSymbol: "tangentCurve",
    symbols: {
      parent: ["tangentCurve", "derivativeSym"],
      child: ["tangentCurve", "limitArrow", "derivativeSym", "extremaPeak"],
    },
  },

  integral: {
    id: "integral",
    codiceTitle: "Códice de Cálc. Integral",
    macroDomainLabel: "Macro-Dominios Integrales",
    domainBadgeLabel: "∫ Dominio Integral",
    domainBadgeClass: "text-teal-300",
    legendBorderClass: "border-teal-500/40",
    legendTitleClass: "text-teal-300",
    legendParentTextClass: "text-teal-300",
    unlockedLineColor: "#2dd4bf",
    parentShapes: ["areaDome", "steppedArch"],
    parentPalette: {
      top: "#2dd4bf",
      bottom: "#0f766e",
      border: "#99f6e4",
      lip: "#134e4a",
      glow: "rgba(45, 212, 191, 0.5)",
      lockedTop: "#115e59",
      lockedBottom: "#042f2e",
      lockedBorder: "#5eead4",
    },
    parentIconOffsetClass: "pt-2",
    childStyle: {
      variant: "integralArch",
      available: {
        top: "#3b82f6",
        bottom: "#1e3a8a",
        border: "#93c5fd",
        lip: "#172554",
        glow: "rgba(59, 130, 246, 0.52)",
      },
      inProgress: {
        top: "#f59e0b",
        bottom: "#b45309",
        border: "#fde68a",
        lip: "#78350f",
        glow: "rgba(245, 158, 11, 0.45)",
      },
    },
    containerLabelClass: "bg-teal-950/80 border-teal-400/75 text-teal-100",
    availableLabelClass: "bg-blue-950/65 border-blue-400/60 text-blue-200",
    inProgressLabelClass: "bg-amber-950/60 border-amber-400/60 text-amber-200",
    legendSymbol: "integralSign",
    symbols: {
      parent: ["riemannArea", "integralSign"],
      child: ["integralSign", "riemannArea", "volumeRevolution", "antiderivCurve"],
    },
  },

  multivariable: {
    id: "multivariable",
    codiceTitle: "Códice Multivariado",
    macroDomainLabel: "Macro-Dominios 3D y Campos",
    domainBadgeLabel: "∇ Dominio Vectorial 3D",
    domainBadgeClass: "text-violet-300",
    legendBorderClass: "border-violet-500/45",
    legendTitleClass: "text-violet-300",
    legendParentTextClass: "text-violet-300",
    unlockedLineColor: "#c084fc",
    parentShapes: ["isoPrism", "contourHex"],
    parentPalette: {
      top: "#a78bfa",
      bottom: "#5b21b6",
      border: "#ddd6fe",
      lip: "#3b0764",
      glow: "rgba(139, 92, 246, 0.55)",
      lockedTop: "#5b21b6",
      lockedBottom: "#2e1065",
      lockedBorder: "#c4b5fd",
    },
    parentIconOffsetClass: "",
    childStyle: {
      variant: "hex",
      available: {
        top: "#22d3ee",
        bottom: "#0284c7",
        border: "#a5f3fc",
        lip: "#075985",
        glow: "rgba(6, 182, 212, 0.5)",
      },
      inProgress: {
        top: "#f472b6",
        bottom: "#9d174d",
        border: "#fbcfe8",
        lip: "#701a75",
        glow: "rgba(236, 72, 153, 0.45)",
      },
    },
    containerLabelClass: "bg-violet-950/80 border-violet-400/75 text-violet-100",
    availableLabelClass: "bg-sky-950/60 border-cyan-400/60 text-cyan-200",
    inProgressLabelClass: "bg-pink-950/60 border-pink-400/60 text-pink-200",
    legendSymbol: "saddleSurface",
    symbols: {
      parent: ["saddleSurface", "contourLines"],
      child: ["saddleSurface", "contourLines", "gradientField", "tripleCube"],
    },
  },

  diffeq: {
    id: "diffeq",
    codiceTitle: "Códice de Ec. Diferenciales",
    macroDomainLabel: "Macro-Dominios Dinámicos",
    domainBadgeLabel: "dy/dt Dominio Dinámico",
    domainBadgeClass: "text-rose-300",
    legendBorderClass: "border-rose-500/40",
    legendTitleClass: "text-rose-300",
    legendParentTextClass: "text-rose-300",
    unlockedLineColor: "#fb7185",
    parentShapes: ["phaseRing", "flowCrest"],
    parentPalette: {
      top: "#c084fc",
      bottom: "#7e22ce",
      border: "#f3e8ff",
      lip: "#4c1d95",
      glow: "rgba(168, 85, 247, 0.55)",
      lockedTop: "#6b21a8",
      lockedBottom: "#3b0764",
      lockedBorder: "#d8b4fe",
    },
    parentIconOffsetClass: "",
    childStyle: {
      variant: "flowPill",
      available: {
        top: "#fb7185",
        bottom: "#be123c",
        border: "#fecdd3",
        lip: "#881337",
        glow: "rgba(244, 63, 94, 0.48)",
      },
      inProgress: {
        top: "#38bdf8",
        bottom: "#0284c7",
        border: "#bae6fd",
        lip: "#0c4a6e",
        glow: "rgba(56, 189, 248, 0.45)",
      },
    },
    containerLabelClass: "bg-purple-950/80 border-purple-400/75 text-purple-100",
    availableLabelClass: "bg-rose-950/60 border-rose-400/60 text-rose-200",
    inProgressLabelClass: "bg-sky-950/60 border-sky-400/60 text-sky-200",
    legendSymbol: "slopeField",
    symbols: {
      parent: ["slopeField", "phaseSpiral"],
      child: ["slopeField", "phaseSpiral", "dampedWave", "laplaceShift"],
    },
  },

  linearAlgebra: {
    id: "linearAlgebra",
    codiceTitle: "Códice de Álgebra Lineal",
    macroDomainLabel: "Macro-Dominios Matriciales",
    domainBadgeLabel: "[A] Dominio Matricial",
    domainBadgeClass: "text-teal-300",
    legendBorderClass: "border-teal-500/40",
    legendTitleClass: "text-teal-300",
    legendParentTextClass: "text-teal-300",
    unlockedLineColor: "#60a5fa",
    parentShapes: ["matrixFrame", "parallelo"],
    parentPalette: {
      top: "#2dd4bf",
      bottom: "#0f766e",
      border: "#99f6e4",
      lip: "#134e4a",
      glow: "rgba(45, 212, 191, 0.5)",
      lockedTop: "#115e59",
      lockedBottom: "#042f2e",
      lockedBorder: "#5eead4",
    },
    parentIconOffsetClass: "",
    childStyle: {
      variant: "matrixCard",
      available: {
        top: "#60a5fa",
        bottom: "#1d4ed8",
        border: "#bfdbfe",
        lip: "#1e3a8a",
        glow: "rgba(59, 130, 246, 0.5)",
      },
      inProgress: {
        top: "#a78bfa",
        bottom: "#6d28d9",
        border: "#ddd6fe",
        lip: "#4c1d95",
        glow: "rgba(139, 92, 246, 0.45)",
      },
    },
    containerLabelClass: "bg-teal-950/80 border-teal-400/75 text-teal-100",
    availableLabelClass: "bg-blue-950/60 border-blue-400/60 text-blue-200",
    inProgressLabelClass: "bg-violet-950/60 border-violet-400/60 text-violet-200",
    legendSymbol: "matrixBrackets",
    symbols: {
      parent: ["matrixBrackets", "vectorSpan"],
      child: ["matrixBrackets", "vectorSpan", "eigenArrow", "gridTransform"],
    },
  },

  physics: {
    id: "physics",
    codiceTitle: "Códice de Física Mecánica",
    macroDomainLabel: "Macro-Dominios Físicos",
    domainBadgeLabel: "⚙ Dominio Mecánico",
    domainBadgeClass: "text-amber-300",
    legendBorderClass: "border-orange-500/45",
    legendTitleClass: "text-orange-300",
    legendParentTextClass: "text-amber-300",
    unlockedLineColor: "#fb923c",
    parentShapes: ["gearWheel", "mechShield"],
    parentPalette: {
      top: "#f59e0b",
      bottom: "#c2410c",
      border: "#fde68a",
      lip: "#7c2d12",
      glow: "rgba(249, 115, 22, 0.55)",
      lockedTop: "#9a3412",
      lockedBottom: "#431407",
      lockedBorder: "#fdba74",
    },
    parentIconOffsetClass: "",
    childStyle: {
      variant: "chamfer",
      available: {
        top: "#38bdf8",
        bottom: "#0369a1",
        border: "#bae6fd",
        lip: "#0c4a6e",
        glow: "rgba(56, 189, 248, 0.48)",
      },
      inProgress: {
        top: "#c084fc",
        bottom: "#6d28d9",
        border: "#e9d5ff",
        lip: "#4c1d95",
        glow: "rgba(139, 92, 246, 0.45)",
      },
    },
    containerLabelClass: "bg-orange-950/80 border-amber-400/75 text-amber-100",
    availableLabelClass: "bg-sky-950/60 border-sky-400/60 text-sky-200",
    inProgressLabelClass: "bg-violet-950/60 border-violet-400/60 text-violet-200",
    legendSymbol: "vectorForce",
    symbols: {
      parent: ["gearTorque", "inclinedBlock"],
      child: ["pendulum", "inclinedBlock", "springMass", "pulley", "vectorForce", "gearTorque"],
    },
  },

  circuits1: {
    id: "circuits1",
    codiceTitle: "Códice de Circuitos I",
    macroDomainLabel: "Macro-Dominios de Circuitos DC",
    domainBadgeLabel: "⚡ Dominio de Circuitos DC",
    domainBadgeClass: "text-amber-300",
    legendBorderClass: "border-amber-500/45",
    legendTitleClass: "text-amber-300",
    legendParentTextClass: "text-amber-300",
    unlockedLineColor: "#fbbf24",
    parentShapes: ["icChip", "pcbOctagon"],
    parentPalette: {
      top: "#fbbf24",
      bottom: "#b45309",
      border: "#fef08a",
      lip: "#78350f",
      glow: "rgba(245, 158, 11, 0.55)",
      lockedTop: "#92400e",
      lockedBottom: "#451a03",
      lockedBorder: "#fcd34d",
    },
    parentIconOffsetClass: "",
    childStyle: {
      variant: "pcbChip",
      available: {
        top: "#14b8a6",
        bottom: "#0f766e",
        border: "#fcd34d",
        lip: "#115e59",
        glow: "rgba(20, 184, 166, 0.5)",
      },
      inProgress: {
        top: "#818cf8",
        bottom: "#4338ca",
        border: "#c7d2fe",
        lip: "#312e81",
        glow: "rgba(99, 102, 241, 0.45)",
      },
    },
    containerLabelClass: "bg-amber-950/80 border-amber-400/75 text-amber-100",
    availableLabelClass: "bg-teal-950/65 border-amber-300/55 text-teal-100",
    inProgressLabelClass: "bg-indigo-950/65 border-indigo-400/60 text-indigo-200",
    legendSymbol: "resistor",
    symbols: {
      parent: ["resistor", "dcSource"],
      child: ["resistor", "capacitor", "inductor", "dcSource", "circuitNode"],
    },
  },

  circuits2: {
    id: "circuits2",
    codiceTitle: "Códice de Circuitos II",
    macroDomainLabel: "Macro-Dominios AC y Laplace",
    domainBadgeLabel: "∿ Dominio AC y Fasores",
    domainBadgeClass: "text-cyan-300",
    legendBorderClass: "border-cyan-500/45",
    legendTitleClass: "text-cyan-300",
    legendParentTextClass: "text-cyan-300",
    unlockedLineColor: "#22d3ee",
    parentShapes: ["oscilloscope", "waveModule"],
    parentPalette: {
      top: "#38bdf8",
      bottom: "#1d4ed8",
      border: "#bae6fd",
      lip: "#1e3a8a",
      glow: "rgba(56, 189, 248, 0.55)",
      lockedTop: "#1e40af",
      lockedBottom: "#172554",
      lockedBorder: "#93c5fd",
    },
    parentIconOffsetClass: "",
    childStyle: {
      variant: "scopeCard",
      available: {
        top: "#22d3ee",
        bottom: "#0e7490",
        border: "#67e8f9",
        lip: "#164e63",
        glow: "rgba(34, 211, 238, 0.5)",
      },
      inProgress: {
        top: "#fbbf24",
        bottom: "#b45309",
        border: "#fde68a",
        lip: "#78350f",
        glow: "rgba(245, 158, 11, 0.45)",
      },
    },
    containerLabelClass: "bg-blue-950/80 border-sky-400/75 text-sky-100",
    availableLabelClass: "bg-cyan-950/65 border-cyan-400/60 text-cyan-100",
    inProgressLabelClass: "bg-amber-950/60 border-amber-400/60 text-amber-200",
    legendSymbol: "oscilloscope",
    symbols: {
      parent: ["oscilloscope", "phasor"],
      child: ["acSource", "phasor", "inductor", "transformer", "oscilloscope", "laplaceBlock"],
    },
  },

  fourier: {
    id: "fourier",
    codiceTitle: "Códice de Fourier",
    macroDomainLabel: "Macro-Dominios Espectrales",
    domainBadgeLabel: "ℱ Dominio Espectral",
    domainBadgeClass: "text-fuchsia-300",
    legendBorderClass: "border-fuchsia-500/45",
    legendTitleClass: "text-fuchsia-300",
    legendParentTextClass: "text-fuchsia-300",
    unlockedLineColor: "#f472b6",
    parentShapes: ["spectrumCrown", "wavePacket"],
    parentPalette: {
      top: "#e879f9",
      bottom: "#9d174d",
      border: "#fbcfe8",
      lip: "#701a75",
      glow: "rgba(232, 121, 249, 0.55)",
      lockedTop: "#831843",
      lockedBottom: "#500724",
      lockedBorder: "#f9a8d4",
    },
    parentIconOffsetClass: "pt-2.5",
    childStyle: {
      variant: "spectralCard",
      available: {
        top: "#60a5fa",
        bottom: "#3730a3",
        border: "#f0abfc",
        lip: "#1e1b4b",
        glow: "rgba(96, 165, 250, 0.52)",
      },
      inProgress: {
        top: "#fb923c",
        bottom: "#be185d",
        border: "#fed7aa",
        lip: "#831843",
        glow: "rgba(251, 146, 60, 0.45)",
      },
    },
    containerLabelClass: "bg-fuchsia-950/80 border-fuchsia-400/75 text-fuchsia-100",
    availableLabelClass: "bg-indigo-950/65 border-fuchsia-400/55 text-blue-100",
    inProgressLabelClass: "bg-pink-950/60 border-orange-400/55 text-orange-100",
    legendSymbol: "harmonicSpectrum",
    symbols: {
      parent: ["harmonicSpectrum", "waveSum"],
      child: ["harmonicSpectrum", "squareApprox", "waveSum", "dftPulse"],
    },
  },
};

export function resolveSuperMapTheme(
  categoryId: number,
  title?: string,
  isKidsGrade?: boolean
): SuperMapThemeConfig | null {
  const id = resolveSuperMapThemeId(categoryId, title, isKidsGrade);
  return id ? SUBJECT_MAP_THEMES[id] : null;
}

export const DOMAIN_SYMBOL_MAP: Record<string, SubjectSymbolId> = {
  // Aritmética (14)
  "c0-conjuntos-container": "vennDiagram",
  "n0-los-numeros-container": "numberSet",
  "n1-naturales": "arithOps",
  "n4-enteros": "numberLine",
  "n4-romanos-container": "romanNumeral",
  "n5-divisibilidad": "divisibilityTree",
  "n9-main": "powerRoot",
  "n5-fracciones": "fraction",
  "n6-decimales": "decimalPoint",
  "n10-plano-parent": "cartesianLine",
  "n7-regla-tres": "proportionRatio",
  "n11-conversion-parent": "unitRuler",
  "n12-patrones-parent": "patternSeq",
  "n14-aplicaciones-parent": "appliedTarget",

  // Álgebra (18)
  "a0-transicion": "variableX",
  "a1-expresiones": "polyOps",
  "a2-operaciones": "arithOps",
  "a3-notables": "specialProduct",
  "a4-division": "longDivision",
  "a5-factorizacion": "factorBrackets",
  "a6-fracciones": "fraction",
  "a7-ecuaciones": "balanceScale",
  "a8-inecuaciones": "inequalitySign",
  "a9-ec-dos-var": "cartesianLine",
  "a9-5-indet": "numberLine",
  "a10-sistemas": "intersectLines",
  "a10b-radicales-complejos": "powerRoot",
  "a11-cuadraticas": "parabolaCurve",
  "a12-exponenciales-container": "expCurve",
  "a13-logaritmos-container": "logCurve",
  "a14-funciones": "functionMachine",
  "a14b-sucesiones-finanzas": "patternSeq",

  // Trigonometría (9)
  "trig-d1": "angleArc",
  "trig-d2": "rightTriangle",
  "trig-d3": "unitCircle",
  "trig-d4": "sineWave",
  "trig-d5": "obliqueTriangle",
  "trig-d6": "trigIdentity",
  "trig-d7": "balanceScale",
  "trig-d8": "polarRose",
  "trig-d9": "complexPlane",

  // Geometría Analítica (9)
  "ag-d1": "cartesianLine",
  "ag-d2": "intersectLines",
  "ag-d3": "locusCurve",
  "ag-d4": "circleConic",
  "ag-d5": "parabolaFocus",
  "ag-d6": "ellipseConic",
  "ag-d7": "hyperbolaConic",
  "ag-d8": "conicSection",
  "ag-d9": "space3D",

  // Cálculo Diferencial (5)
  "c0-funciones": "functionMachine",
  "c1-limites-intro": "limitArrow",
  "c2-derivadas": "tangentCurve",
  "c3-aplicaciones": "extremaPeak",
  "cp-polares": "polarRose",

  // Cálculo Integral (13)
  "i0-sumatorias": "sigmaSum",
  "i0-area-curva": "riemannArea",
  "i1-integral-definida": "integralSign",
  "i2-integral-indefinida": "antiderivCurve",
  "i3-tecnicas": "derivativeSym",
  "i4-aplic-geo": "riemannArea",
  "i4-volumenes": "volumeRevolution",
  "i5-aplic-fisicas": "springMass",
  "i6-impropias": "improperTail",
  "i7-sucesiones": "patternSeq",
  "i8-series-infinitas": "sigmaSum",
  "i9-series-potencias": "taylorSeries",
  "ip-polares": "polarRose",

  // Cálculo Multivariado (9)
  "cm-d1": "saddleSurface",
  "cm-d2": "spaceCurve3D",
  "cm-d3": "contourLines",
  "cm-d4": "tangentCurve",
  "cm-d5": "gradientField",
  "cm-d6": "doubleGrid",
  "cm-d7": "tripleCube",
  "cm-d8": "phaseSpiral",
  "cm-d9": "fluxSurface",

  // Ecuaciones Diferenciales (9)
  "ode-d1": "slopeField",
  "ode-d2": "antiderivCurve",
  "ode-d3": "expCurve",
  "ode-d4": "dampedWave",
  "ode-d5": "springMass",
  "ode-d6": "laplaceShift",
  "ode-d7": "taylorSeries",
  "ode-d8": "matrixBrackets",
  "ode-d9": "phaseSpiral",

  // Álgebra Lineal (10)
  "la-d1": "vectorSpan",
  "la-d2": "intersectLines",
  "la-d3": "matrixBrackets",
  "la-d4": "detBars",
  "la-d5": "subspacePlane",
  "la-d6": "gridTransform",
  "la-d7": "orthoProj",
  "la-d8": "eigenArrow",
  "la-d9": "spectralEllipse",
  "la-d10": "jordanBlock",

  // Física Mecánica (11)
  "fm-d1": "vectorForce",
  "fm-d2": "kinematics1D",
  "fm-d3": "projectileArc",
  "fm-d4": "inclinedBlock",
  "fm-d5": "springMass",
  "fm-d6": "collisionBalls",
  "fm-d7": "gearTorque",
  "fm-d8": "angularSpin",
  "fm-d9": "pulley",
  "fm-d10": "orbitPlanet",
  "fm-d11": "pendulum",

  // Circuitos Eléctricos I (8)
  "c1-d1": "dcSource",
  "c1-d2": "resistor",
  "c1-d3": "circuitNode",
  "c1-d4": "theveninEq",
  "c1-d5": "opAmp",
  "c1-d6": "capacitor",
  "c1-d7": "inductor",
  "c1-d8": "rlcTank",

  // Circuitos Eléctricos II (8)
  "c2-d1": "phasor",
  "c2-d2": "acSource",
  "c2-d3": "acPowerTriangle",
  "c2-d4": "threePhase",
  "c2-d5": "transformer",
  "c2-d6": "oscilloscope",
  "c2-d7": "laplaceShift",
  "c2-d8": "laplaceBlock",

  // Análisis de Fourier (9)
  "fourier-d1": "orthoProj",
  "fourier-d2": "waveSum",
  "fourier-d3": "harmonicSpectrum",
  "fourier-d4": "squareApprox",
  "fourier-d5": "dftPulse",
  "fourier-d6": "convolution",
  "fourier-d7": "diracImpulse",
  "fourier-d8": "oscilloscope",
  "fourier-d9": "sampledWave",
};

export function resolveDomainSymbol(
  themeId: SuperMapThemeId,
  domainId?: string | null,
  domainLabel?: string | null
): SubjectSymbolId {
  if (domainId && DOMAIN_SYMBOL_MAP[domainId]) {
    return DOMAIN_SYMBOL_MAP[domainId];
  }

  const hint = `${domainId || ""} ${domainLabel || ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (hint) {
    if (/conjunto/.test(hint)) return "vennDiagram";
    if (/romano/.test(hint)) return "romanNumeral";
    if (/divisibil|factorizacion prima|mcd|mcm/.test(hint)) return "divisibilityTree";
    if (/fraccion/.test(hint)) return "fraction";
    if (/decimal/.test(hint)) return "decimalPoint";
    if (/regla de tres|proporcion/.test(hint)) return "proportionRatio";
    if (/conversion|unidad/.test(hint)) return "unitRuler";
    if (/patron|sucesion/.test(hint)) return "patternSeq";
    if (/potencia|raiz|radical/.test(hint)) return "powerRoot";
    if (/factoriz/.test(hint)) return "factorBrackets";
    if (/producto.*notable/.test(hint)) return "specialProduct";
    if (/division/.test(hint)) return "longDivision";
    if (/inecuacion|desigualdad/.test(hint)) return "inequalitySign";
    if (/cuadratic|parabol/.test(hint)) return "parabolaCurve";
    if (/exponencial/.test(hint)) return "expCurve";
    if (/logarit/.test(hint)) return "logCurve";
    if (/funcion/.test(hint)) return "functionMachine";
    if (/sistema/.test(hint)) return "intersectLines";
    if (/elipse/.test(hint)) return "ellipseConic";
    if (/hiperbol/.test(hint)) return "hyperbolaConic";
    if (/circunfer/.test(hint)) return "circleConic";
    if (/capacit|condens|\brc\b/.test(hint)) return "capacitor";
    if (/induct|bobin|\brl\b/.test(hint)) return "inductor";
    if (/\brlc\b/.test(hint)) return "rlcTank";
    if (/opamp|amplificador|operacional/.test(hint)) return "opAmp";
    if (/thevenin|norton/.test(hint)) return "theveninEq";
    if (/fuente|ohm/.test(hint)) return themeId === "circuits2" ? "acSource" : "dcSource";
    if (/nodo|malla|kirchhoff/.test(hint)) return "circuitNode";
    if (/resist/.test(hint)) return "resistor";
    if (/fasor|impedan/.test(hint)) return "phasor";
    if (/trifas/.test(hint)) return "threePhase";
    if (/transf|acopl/.test(hint)) return "transformer";
    if (/resonanc|filtro|frecuenc/.test(hint)) return "oscilloscope";
    if (/cuadripol|puerto/.test(hint)) return "laplaceBlock";
    if (/laplace/.test(hint)) return "laplaceShift";
    if (/pendul|oscil/.test(hint)) return "pendulum";
    if (/resorte|energ|trabajo/.test(hint)) return "springMass";
    if (/polea|tension|estatic|maquin/.test(hint)) return "pulley";
    if (/newton|dinam|inclin|fricci/.test(hint)) return "inclinedBlock";
    if (/colision|impulso/.test(hint)) return "collisionBalls";
    if (/orbital|gravit/.test(hint)) return "orbitPlanet";
    if (/rotac|torque|rigido/.test(hint)) return "gearTorque";
    if (/angular/.test(hint)) return "angularSpin";
    if (/convoluc/.test(hint)) return "convolution";
    if (/dirac|distribuc/.test(hint)) return "diracImpulse";
    if (/muestr|discret|dft|fft/.test(hint)) return "sampledWave";
  }

  return SUBJECT_MAP_THEMES[themeId].legendSymbol;
}

export function getSuperMapChildPalette(
  theme: SuperMapThemeConfig,
  opts: { state: NodeState; isSpecial: boolean; isHighlighted: boolean }
): NodePaletteColors & { background: string } {
  if (opts.isHighlighted) {
    return {
      top: "#f59e0b",
      bottom: "#b45309",
      border: "#fde047",
      lip: "#78350f",
      glow: "rgba(251, 191, 36, 0.65)",
      background: "linear-gradient(180deg, #f59e0b, #b45309)",
    };
  }

  if (opts.state === "completed") {
    return {
      top: "#34d399",
      bottom: "#059669",
      border: "#a7f3d0",
      lip: "#14532d",
      glow: "rgba(34, 197, 94, 0.45)",
      background: "linear-gradient(180deg, #34d399, #059669)",
    };
  }

  if (opts.state === "locked") {
    return {
      top: "#475569",
      bottom: "#1e293b",
      border: "#f59e0b",
      lip: "#0f172a",
      glow: "rgba(245, 158, 11, 0.28)",
      background: "linear-gradient(180deg, #475569, #1e293b)",
    };
  }

  if (opts.state === "inProgress") {
    const p = theme.childStyle.inProgress;
    return {
      ...p,
      background: `linear-gradient(180deg, ${p.top}, ${p.bottom})`,
    };
  }

  const avail = theme.childStyle.available;
  if (opts.isSpecial) {
    return {
      top: avail.bottom,
      bottom: "#e11d48",
      border: "#fda4af",
      lip: "#881337",
      glow: "rgba(244, 63, 94, 0.55)",
      background: `linear-gradient(135deg, ${avail.bottom}, #e11d48)`,
    };
  }

  return {
    ...avail,
    background: `linear-gradient(180deg, ${avail.top}, ${avail.bottom})`,
  };
}

export function SubjectSymbolSvg({
  symbol,
  className = "w-8 h-8 text-white",
}: {
  symbol: SubjectSymbolId;
  className?: string;
}) {
  const body = (() => {
    switch (symbol) {
      // --- CIRCUITOS I ---
      case "resistor":
        return (
          <path d="M 2 18 L 7.5 18 L 10 10.5 L 14 25.5 L 18 10.5 L 22 25.5 L 26 10.5 L 28.5 18 L 34 18" />
        );
      case "capacitor":
        return (
          <>
            <line x1="2" y1="18" x2="14.5" y2="18" />
            <line x1="14.5" y1="8.5" x2="14.5" y2="27.5" strokeWidth="2.8" />
            <line x1="21.5" y1="8.5" x2="21.5" y2="27.5" strokeWidth="2.8" />
            <line x1="21.5" y1="18" x2="34" y2="18" />
          </>
        );
      case "inductor":
        return (
          <>
            <path d="M 2 20 L 6 20 A 3 4.5 0 0 1 12 20 A 3 4.5 0 0 1 18 20 A 3 4.5 0 0 1 24 20 A 3 4.5 0 0 1 30 20 L 34 20" />
            <line x1="7" y1="12" x2="29" y2="12" strokeDasharray="3 2.5" opacity="0.7" />
          </>
        );
      case "dcSource":
        return (
          <>
            <line x1="18" y1="2.5" x2="18" y2="7.5" />
            <line x1="18" y1="28.5" x2="18" y2="33.5" />
            <circle cx="18" cy="18" r="10.5" />
            <line x1="14.5" y1="14" x2="21.5" y2="14" />
            <line x1="18" y1="10.5" x2="18" y2="17.5" />
            <line x1="14.5" y1="22.5" x2="21.5" y2="22.5" />
          </>
        );
      case "circuitNode":
        return (
          <>
            <line x1="4" y1="13" x2="32" y2="13" />
            <line x1="18" y1="13" x2="18" y2="24" />
            <circle cx="18" cy="13" r="3" fill="currentColor" />
            <line x1="11.5" y1="24" x2="24.5" y2="24" />
            <line x1="14" y1="27.5" x2="22" y2="27.5" />
            <line x1="16.5" y1="31" x2="19.5" y2="31" />
          </>
        );

      // --- CIRCUITOS II ---
      case "acSource":
        return (
          <>
            <line x1="18" y1="2.5" x2="18" y2="7.5" />
            <line x1="18" y1="28.5" x2="18" y2="33.5" />
            <circle cx="18" cy="18" r="10.5" />
            <path d="M 11.5 18 C 13.5 12, 16 12, 18 18 C 20 24, 22.5 24, 24.5 18" />
          </>
        );
      case "phasor":
        return (
          <>
            <circle cx="18" cy="18" r="12" strokeDasharray="3.2 2.6" opacity="0.8" />
            <line x1="5" y1="18" x2="31" y2="18" opacity="0.5" />
            <line x1="18" y1="18" x2="27" y2="9.5" strokeWidth="2.6" />
            <path d="M 22.5 9 L 27.5 9 L 27 14" strokeWidth="2.4" />
            <path d="M 23.5 18 A 5.5 5.5 0 0 0 21.8 14.2" opacity="0.85" />
            <circle cx="18" cy="18" r="1.8" fill="currentColor" />
          </>
        );
      case "transformer":
        return (
          <>
            <path d="M 5 8 L 9 8 A 3.5 3 0 0 1 9 14.5 A 3.5 3 0 0 1 9 21 A 3.5 3 0 0 1 9 27.5 L 5 27.5" />
            <line x1="16.2" y1="7" x2="16.2" y2="29" strokeWidth="2" />
            <line x1="19.8" y1="7" x2="19.8" y2="29" strokeWidth="2" />
            <path d="M 31 8 L 27 8 A 3.5 3 0 0 0 27 14.5 A 3.5 3 0 0 0 27 21 A 3.5 3 0 0 0 27 27.5 L 31 27.5" />
          </>
        );
      case "oscilloscope":
        return (
          <>
            <rect x="4" y="7" width="28" height="22" rx="4" />
            <line x1="4" y1="18" x2="32" y2="18" opacity="0.4" />
            <path d="M 7.5 18 C 10.5 10, 14.5 10, 18 18 C 21.5 26, 25.5 26, 28.5 18" />
          </>
        );
      case "laplaceBlock":
        return (
          <>
            <line x1="2.5" y1="18" x2="9" y2="18" />
            <line x1="27" y1="18" x2="33.5" y2="18" />
            <rect x="9" y="9" width="18" height="18" rx="3" />
            <path d="M 14.5 22.5 C 19.5 22.5, 19.5 18, 18 18 C 16.5 18, 16.5 13.5, 21.5 13.5" strokeWidth="2.4" />
            <path d="M 28.5 15.5 L 31.5 18 L 28.5 20.5" strokeWidth="2" />
          </>
        );

      // --- FÍSICA MECÁNICA ---
      case "pendulum":
        return (
          <>
            <line x1="6" y1="6" x2="26" y2="6" strokeWidth="2.8" />
            <line x1="16" y1="6" x2="25" y2="23.5" />
            <circle cx="26.5" cy="26.5" r="4.2" fill="currentColor" fillOpacity="0.25" />
            <path d="M 8 24.5 A 18 18 0 0 0 23 29.5" strokeDasharray="3 2.5" opacity="0.8" />
          </>
        );
      case "inclinedBlock":
        return (
          <>
            <path d="M 5 29 L 31 29 L 31 11 Z" />
            <rect x="13.5" y="13" width="9" height="7" rx="1" transform="rotate(-34 18 16.5)" fill="currentColor" fillOpacity="0.28" />
            <line x1="12" y1="15.5" x2="6" y2="19.5" />
            <path d="M 8.5 16 L 6 19.5 L 10 20" />
          </>
        );
      case "springMass":
        return (
          <>
            <line x1="9" y1="4.5" x2="27" y2="4.5" strokeWidth="2.8" />
            <path d="M 18 4.5 L 18 7.5 L 23 9.5 L 13 12.5 L 23 15.5 L 13 18.5 L 18 20.5 L 18 23" />
            <rect x="11" y="23" width="14" height="9" rx="1.8" fill="currentColor" fillOpacity="0.28" />
          </>
        );
      case "pulley":
        return (
          <>
            <line x1="18" y1="3.5" x2="18" y2="9" />
            <circle cx="18" cy="12" r="5.5" />
            <circle cx="18" cy="12" r="1.4" fill="currentColor" />
            <line x1="12.5" y1="12" x2="12.5" y2="23" />
            <line x1="23.5" y1="12" x2="23.5" y2="19.5" />
            <rect x="8.5" y="23" width="8" height="7.5" rx="1.2" fill="currentColor" fillOpacity="0.28" />
            <rect x="19.5" y="19.5" width="8" height="7.5" rx="1.2" fill="currentColor" fillOpacity="0.28" />
          </>
        );
      case "vectorForce":
        return (
          <>
            <path d="M 6 29 L 6 8 M 6 29 L 29 29" opacity="0.55" />
            <line x1="6" y1="29" x2="26.5" y2="10.5" strokeWidth="2.8" />
            <path d="M 20.5 10 L 27 10 L 26.5 16.5" strokeWidth="2.5" />
            <line x1="26.5" y1="11" x2="26.5" y2="29" strokeDasharray="2.5 2.5" opacity="0.7" />
          </>
        );
      case "gearTorque":
        return (
          <>
            <circle cx="18" cy="18" r="5.5" />
            <circle cx="18" cy="18" r="1.6" fill="currentColor" />
            <path d="M 18 6.5 A 11.5 11.5 0 1 1 7.2 21.5" strokeWidth="2.5" />
            <path d="M 14.5 3.8 L 18.8 6.5 L 14.5 9.4" strokeWidth="2.4" />
          </>
        );

      // --- ARITMÉTICA ---
      case "arithOps":
        return (
          <>
            <line x1="7" y1="11" x2="14" y2="11" />
            <line x1="10.5" y1="7.5" x2="10.5" y2="14.5" />
            <line x1="22" y1="11" x2="29" y2="11" />
            <line x1="7.5" y1="22" x2="13.5" y2="28" />
            <line x1="13.5" y1="22" x2="7.5" y2="28" />
            <line x1="22" y1="25" x2="29" y2="25" />
            <circle cx="25.5" cy="21.5" r="1.2" fill="currentColor" stroke="none" />
            <circle cx="25.5" cy="28.5" r="1.2" fill="currentColor" stroke="none" />
          </>
        );
      case "abacus":
        return (
          <>
            <rect x="5" y="6" width="26" height="24" rx="2.5" />
            <line x1="5" y1="13" x2="31" y2="13" />
            <line x1="5" y1="20" x2="31" y2="20" />
            <circle cx="12" cy="13" r="2.2" fill="currentColor" />
            <circle cx="22" cy="13" r="2.2" fill="currentColor" />
            <circle cx="16" cy="20" r="2.2" fill="currentColor" />
            <circle cx="25" cy="20" r="2.2" fill="currentColor" />
            <circle cx="11" cy="26" r="1.9" fill="currentColor" />
          </>
        );
      case "fraction":
        return (
          <>
            <rect x="13" y="6" width="10" height="7.5" rx="1.5" fill="currentColor" fillOpacity="0.3" />
            <line x1="7.5" y1="18" x2="28.5" y2="18" strokeWidth="2.8" />
            <rect x="13" y="22.5" width="10" height="7.5" rx="1.5" />
          </>
        );
      case "numberLine":
        return (
          <>
            <line x1="3.5" y1="23" x2="32.5" y2="23" />
            <line x1="8" y1="20" x2="8" y2="26" />
            <line x1="18" y1="20" x2="18" y2="26" />
            <line x1="28" y1="20" x2="28" y2="26" />
            <path d="M 8 19 Q 13 9, 18 19" />
            <path d="M 18 19 Q 23 9, 28 19" />
          </>
        );

      // --- ÁLGEBRA ---
      case "balanceScale":
        return (
          <>
            <line x1="18" y1="6.5" x2="18" y2="28.5" />
            <line x1="11.5" y1="28.5" x2="24.5" y2="28.5" strokeWidth="2.8" />
            <line x1="6.5" y1="11.5" x2="29.5" y2="11.5" />
            <path d="M 6.5 11.5 L 3.5 19 A 3.5 3.5 0 0 0 9.5 19 Z" />
            <path d="M 29.5 11.5 L 26.5 19 A 3.5 3.5 0 0 0 32.5 19 Z" />
          </>
        );
      case "variableX":
        return (
          <>
            <path d="M 8.5 11 C 13 11, 17 25, 22 25" strokeWidth="2.8" />
            <path d="M 21.5 11 L 9 25" strokeWidth="2.8" />
            <circle cx="27" cy="10" r="2.1" fill="currentColor" stroke="none" />
          </>
        );
      case "parabolaCurve":
        return (
          <>
            <line x1="5" y1="27" x2="31" y2="27" opacity="0.55" />
            <line x1="18" y1="5" x2="18" y2="30" opacity="0.55" />
            <path d="M 7.5 8 Q 18 32, 28.5 8" strokeWidth="2.6" />
          </>
        );
      case "factorBrackets":
        return (
          <>
            <path d="M 9 8 Q 4 18, 9 28" />
            <path d="M 14 8 Q 19 18, 14 28" />
            <circle cx="11.5" cy="18" r="1.4" fill="currentColor" stroke="none" />
            <path d="M 22 8 Q 17 18, 22 28" />
            <path d="M 27 8 Q 32 18, 27 28" />
            <circle cx="24.5" cy="18" r="1.4" fill="currentColor" stroke="none" />
          </>
        );

      // --- TRIGONOMETRÍA ---
      case "unitCircle":
        return (
          <>
            <circle cx="18" cy="18" r="11.5" />
            <line x1="4" y1="18" x2="32" y2="18" opacity="0.45" />
            <line x1="18" y1="4" x2="18" y2="32" opacity="0.45" />
            <line x1="18" y1="18" x2="26.5" y2="10.2" strokeWidth="2.5" />
            <line x1="26.5" y1="10.2" x2="26.5" y2="18" strokeDasharray="2 2" />
            <circle cx="26.5" cy="10.2" r="2" fill="currentColor" stroke="none" />
          </>
        );
      case "rightTriangle":
        return (
          <>
            <path d="M 7 27 L 29 27 L 29 9 Z" />
            <path d="M 24.5 27 L 24.5 22.5 L 29 22.5" />
            <path d="M 12.5 27 A 5.5 5.5 0 0 0 11 23.8" />
          </>
        );
      case "sineWave":
        return (
          <>
            <line x1="3.5" y1="18" x2="32.5" y2="18" opacity="0.45" />
            <path d="M 4 18 C 8.5 5, 13.5 5, 18 18 C 22.5 31, 27.5 31, 32 18" strokeWidth="2.7" />
          </>
        );
      case "polarRose":
        return (
          <>
            <ellipse cx="18" cy="11" rx="3.8" ry="6.5" />
            <ellipse cx="18" cy="25" rx="3.8" ry="6.5" />
            <ellipse cx="11" cy="18" rx="6.5" ry="3.8" />
            <ellipse cx="25" cy="18" rx="6.5" ry="3.8" />
          </>
        );

      // --- GEOMETRÍA ANALÍTICA ---
      case "cartesianLine":
        return (
          <>
            <line x1="6" y1="28" x2="31" y2="28" opacity="0.55" />
            <line x1="9" y1="5" x2="9" y2="30" opacity="0.55" />
            <line x1="6" y1="24" x2="29" y2="8.5" strokeWidth="2.5" />
            <circle cx="12.5" cy="19.6" r="2.3" fill="currentColor" stroke="none" />
            <circle cx="24" cy="11.9" r="2.3" fill="currentColor" stroke="none" />
          </>
        );
      case "ellipseConic":
        return (
          <>
            <line x1="3.5" y1="18" x2="32.5" y2="18" opacity="0.45" />
            <line x1="18" y1="6.5" x2="18" y2="29.5" opacity="0.45" />
            <ellipse cx="18" cy="18" rx="13" ry="8.5" />
            <circle cx="10.5" cy="18" r="1.9" fill="currentColor" stroke="none" />
            <circle cx="25.5" cy="18" r="1.9" fill="currentColor" stroke="none" />
          </>
        );
      case "parabolaFocus":
        return (
          <>
            <path d="M 8 8 Q 18 32, 28 8" strokeWidth="2.5" />
            <circle cx="18" cy="15.5" r="2.2" fill="currentColor" stroke="none" />
            <line x1="6" y1="27.5" x2="30" y2="27.5" strokeDasharray="3 2.4" opacity="0.8" />
          </>
        );
      case "hyperbolaConic":
        return (
          <>
            <line x1="7" y1="7" x2="29" y2="29" strokeDasharray="2.5 2.5" opacity="0.55" />
            <line x1="29" y1="7" x2="7" y2="29" strokeDasharray="2.5 2.5" opacity="0.55" />
            <path d="M 6.5 9 Q 15 18, 6.5 27" strokeWidth="2.6" />
            <path d="M 29.5 9 Q 21 18, 29.5 27" strokeWidth="2.6" />
          </>
        );
      case "space3D":
        return (
          <>
            <line x1="18" y1="18" x2="18" y2="5.5" />
            <path d="M 15.5 8 L 18 5 L 20.5 8" />
            <line x1="18" y1="18" x2="30" y2="23.5" />
            <path d="M 27 24 L 30.5 23.8 L 28.5 20.5" />
            <line x1="18" y1="18" x2="7" y2="26" />
            <path d="M 7.5 22.8 L 6.6 26.2 L 10 26" />
            <circle cx="18" cy="18" r="2" fill="currentColor" stroke="none" />
          </>
        );

      // --- CÁLCULO DIFERENCIAL ---
      case "tangentCurve":
        return (
          <>
            <path d="M 5 28 C 12 27, 17 17, 29 8" strokeWidth="2.6" />
            <line x1="8" y1="22.5" x2="27.5" y2="10.5" strokeDasharray="3 2" opacity="0.9" />
            <circle cx="18" cy="16.4" r="2.4" fill="currentColor" stroke="none" />
          </>
        );
      case "derivativeSym":
        return (
          <>
            <path d="M 5 27 Q 19 25, 29 7" strokeWidth="2.6" />
            <path d="M 13 24 L 24 24 L 24 14.5" strokeDasharray="2.5 2" opacity="0.85" />
            <circle cx="13" cy="24" r="1.9" fill="currentColor" stroke="none" />
            <circle cx="24" cy="14.5" r="1.9" fill="currentColor" stroke="none" />
          </>
        );
      case "limitArrow":
        return (
          <>
            <path d="M 4 23 Q 11 19, 15.2 17" />
            <path d="M 20.8 14.5 Q 25 12.5, 32 9" />
            <circle cx="18" cy="15.8" r="3" fill="none" />
            <path d="M 6.5 28 L 13 28 M 10.5 25.5 L 13 28 L 10.5 30.5" />
            <path d="M 29.5 28 L 23 28 M 25.5 25.5 L 23 28 L 25.5 30.5" />
          </>
        );
      case "extremaPeak":
        return (
          <>
            <path d="M 4 24 C 9 9, 14 9, 18 18 C 22 27, 27 27, 32 12" strokeWidth="2.5" />
            <line x1="6.5" y1="11.5" x2="15.5" y2="11.5" strokeDasharray="2.5 2" opacity="0.8" />
            <circle cx="11" cy="11.5" r="2.1" fill="currentColor" stroke="none" />
            <circle cx="25.5" cy="24.5" r="2.1" fill="currentColor" stroke="none" />
          </>
        );

      // --- CÁLCULO INTEGRAL ---
      case "riemannArea":
        return (
          <>
            <line x1="4" y1="28" x2="32" y2="28" />
            <rect x="6" y="20" width="5.5" height="8" fill="currentColor" fillOpacity="0.28" />
            <rect x="11.5" y="14" width="5.5" height="14" fill="currentColor" fillOpacity="0.28" />
            <rect x="17" y="11" width="5.5" height="17" fill="currentColor" fillOpacity="0.28" />
            <rect x="22.5" y="16" width="5.5" height="12" fill="currentColor" fillOpacity="0.28" />
            <path d="M 5 22 C 11 10, 21 8, 30 19" strokeWidth="2.5" />
          </>
        );
      case "integralSign":
        return (
          <>
            <path d="M 23 7.5 C 19.5 6.5, 18.5 9.5, 18 18 C 17.5 26.5, 16.5 29.5, 13 28.5" strokeWidth="3.2" />
            <circle cx="23.5" cy="7.5" r="1.4" fill="currentColor" stroke="none" />
            <circle cx="12.5" cy="28.5" r="1.4" fill="currentColor" stroke="none" />
          </>
        );
      case "volumeRevolution":
        return (
          <>
            <ellipse cx="18" cy="10" rx="9" ry="3.2" />
            <ellipse cx="18" cy="26" rx="9" ry="3.2" />
            <path d="M 9 10 C 6 15, 6 21, 9 26" />
            <path d="M 27 10 C 30 15, 30 21, 27 26" />
            <line x1="18" y1="6" x2="18" y2="30" strokeDasharray="2.5 2.5" opacity="0.55" />
          </>
        );
      case "antiderivCurve":
        return (
          <>
            <path d="M 6 14 Q 18 3, 30 12" />
            <path d="M 6 21 Q 18 10, 30 19" strokeWidth="2.6" />
            <path d="M 6 28 Q 18 17, 30 26" />
          </>
        );

      // --- CÁLCULO MULTIVARIADO ---
      case "saddleSurface":
        return (
          <>
            <path d="M 6 14 Q 18 22, 30 14" />
            <path d="M 6 22 Q 18 14, 30 22" />
            <path d="M 10 9 Q 18 26, 26 9" />
            <path d="M 10 27 Q 18 10, 26 27" />
          </>
        );
      case "contourLines":
        return (
          <>
            <ellipse cx="18" cy="18" rx="13" ry="9.5" />
            <ellipse cx="18" cy="18" rx="8.5" ry="6" />
            <ellipse cx="18" cy="18" rx="3.8" ry="2.6" fill="currentColor" fillOpacity="0.35" />
          </>
        );
      case "gradientField":
        return (
          <>
            <path d="M 7 25 L 12 20 M 9.5 20 L 12.2 19.8 L 12 22.5" />
            <path d="M 16 25 L 20 19 M 17.5 19.2 L 20.2 18.8 L 20.4 21.5" />
            <path d="M 24 25 L 29 21 M 26.2 20.8 L 29.2 20.8 L 28.6 23.5" />
            <path d="M 7 14 L 12 9 M 9.5 9 L 12.2 8.8 L 12 11.5" />
            <path d="M 17 14 L 22 8 M 19.5 8 L 22.2 7.8 L 22 10.5" />
          </>
        );
      case "tripleCube":
        return (
          <>
            <polygon points="18,5 30,11.5 30,24.5 18,31 6,24.5 6,11.5" />
            <path d="M 6 11.5 L 18 18 L 30 11.5" />
            <line x1="18" y1="18" x2="18" y2="31" />
          </>
        );

      // --- ECUACIONES DIFERENCIALES ---
      case "slopeField":
        return (
          <>
            <line x1="6" y1="12" x2="11" y2="9" opacity="0.6" />
            <line x1="15" y1="11" x2="21" y2="10" opacity="0.6" />
            <line x1="25" y1="9" x2="30" y2="13" opacity="0.6" />
            <line x1="6" y1="25" x2="11" y2="21" opacity="0.6" />
            <line x1="25" y1="22" x2="30" y2="26" opacity="0.6" />
            <path d="M 5 27 C 12 22, 16 12, 31 10" strokeWidth="2.8" />
          </>
        );
      case "phaseSpiral":
        return (
          <>
            <path d="M 28 18 C 28 10, 21 6, 14 8 C 8 10, 6 17, 9 23 C 12 28, 20 28, 23 22 C 25 18, 22 13, 18 13 C 15 13, 13.5 16, 15.5 18.5" strokeWidth="2.3" />
            <circle cx="18" cy="18" r="1.8" fill="currentColor" stroke="none" />
          </>
        );
      case "dampedWave":
        return (
          <>
            <path d="M 4 7 Q 16 15, 32 16.5" strokeDasharray="2.5 2.5" opacity="0.55" />
            <path d="M 4 29 Q 16 21, 32 19.5" strokeDasharray="2.5 2.5" opacity="0.55" />
            <path d="M 4 18 C 6.5 6, 9 6, 11.5 18 C 14 27, 16.5 27, 19 18 C 21.5 13, 24 13, 26.5 18 C 28.5 21, 30.5 21, 32 18" strokeWidth="2.5" />
          </>
        );
      case "laplaceShift":
        return (
          <>
            <circle cx="8" cy="18" r="3" fill="currentColor" fillOpacity="0.3" />
            <circle cx="28" cy="18" r="3" fill="currentColor" fillOpacity="0.3" />
            <path d="M 11 14 Q 18 6, 25 14" />
            <path d="M 22.5 14.5 L 25.4 14.5 L 25 11.5" />
            <path d="M 25 22 Q 18 30, 11 22" strokeDasharray="2.5 2" opacity="0.8" />
          </>
        );

      // --- ÁLGEBRA LINEAL ---
      case "matrixBrackets":
        return (
          <>
            <path d="M 11 7 L 7 7 L 7 29 L 11 29" strokeWidth="2.8" />
            <path d="M 25 7 L 29 7 L 29 29 L 25 29" strokeWidth="2.8" />
            <circle cx="14" cy="13.5" r="2.1" fill="currentColor" stroke="none" />
            <circle cx="22" cy="13.5" r="2.1" fill="currentColor" stroke="none" />
            <circle cx="14" cy="22.5" r="2.1" fill="currentColor" stroke="none" />
            <circle cx="22" cy="22.5" r="2.1" fill="currentColor" stroke="none" />
          </>
        );
      case "vectorSpan":
        return (
          <>
            <polygon points="7,27 20,24 29,9 16,12" strokeDasharray="2.5 2.5" fill="currentColor" fillOpacity="0.16" />
            <line x1="7" y1="27" x2="20" y2="24" strokeWidth="2.6" />
            <line x1="7" y1="27" x2="16" y2="12" strokeWidth="2.6" />
            <circle cx="7" cy="27" r="2" fill="currentColor" stroke="none" />
          </>
        );
      case "eigenArrow":
        return (
          <>
            <line x1="5" y1="30" x2="31" y2="6" strokeDasharray="3 2.5" opacity="0.55" />
            <line x1="8" y1="27" x2="26.5" y2="10" strokeWidth="2.8" />
            <path d="M 21 9.5 L 27 9.5 L 26.5 15.5" strokeWidth="2.5" />
            <circle cx="16.5" cy="19.2" r="2" fill="currentColor" stroke="none" />
          </>
        );
      case "gridTransform":
        return (
          <>
            <polygon points="6,27 24,27 30,9 12,9" />
            <line x1="15" y1="27" x2="21" y2="9" opacity="0.7" />
            <line x1="9" y1="18" x2="27" y2="18" opacity="0.7" />
          </>
        );

      // --- ANÁLISIS DE FOURIER ---
      case "harmonicSpectrum":
        return (
          <>
            <line x1="4" y1="28" x2="32" y2="28" />
            <line x1="8.5" y1="28" x2="8.5" y2="20" strokeWidth="2.4" />
            <circle cx="8.5" cy="19" r="1.8" fill="currentColor" stroke="none" />
            <line x1="14.5" y1="28" x2="14.5" y2="13" strokeWidth="2.4" />
            <circle cx="14.5" cy="12" r="1.8" fill="currentColor" stroke="none" />
            <line x1="20.5" y1="28" x2="20.5" y2="7.5" strokeWidth="2.6" />
            <circle cx="20.5" cy="6.8" r="2" fill="currentColor" stroke="none" />
            <line x1="26.5" y1="28" x2="26.5" y2="17" strokeWidth="2.4" />
            <circle cx="26.5" cy="16" r="1.8" fill="currentColor" stroke="none" />
          </>
        );
      case "squareApprox":
        return (
          <>
            <line x1="3" y1="18" x2="33" y2="18" opacity="0.4" />
            <path d="M 4 25 L 4 11 L 18 11 L 18 25 L 32 25 L 32 11" strokeWidth="2.6" />
          </>
        );
      case "waveSum":
        return (
          <>
            <path d="M 3.5 18 C 8.5 7, 13 7, 18 18 C 23 29, 27.5 29, 32.5 18" opacity="0.5" strokeDasharray="2.5 2" />
            <path d="M 3.5 18 C 6 8, 9 13, 11 9 C 13 13, 15 22, 18 18 C 21 22, 23 29, 25 26 C 27 23, 30 22, 32.5 18" strokeWidth="2.6" />
          </>
        );
      case "dftPulse":
        return (
          <>
            <line x1="3" y1="24" x2="33" y2="24" opacity="0.45" />
            <path d="M 3.5 24 Q 6.5 20, 9.5 24 Q 11.5 26.5, 13.5 24 C 15.5 5, 20.5 5, 22.5 24 Q 24.5 26.5, 26.5 24 Q 29.5 20, 32.5 24" strokeWidth="2.4" />
          </>
        );

      // --- SÍMBOLOS ESPECÍFICOS POR DOMINIO (OPCIÓN B) ---
      case "vennDiagram":
        return (
          <>
            <circle cx="13.5" cy="18" r="8.5" fill="currentColor" fillOpacity="0.16" />
            <circle cx="22.5" cy="18" r="8.5" fill="currentColor" fillOpacity="0.16" />
          </>
        );
      case "numberSet":
        return (
          <>
            <rect x="6" y="21" width="6.5" height="9" rx="1.2" fill="currentColor" fillOpacity="0.24" />
            <rect x="14.75" y="15" width="6.5" height="15" rx="1.2" fill="currentColor" fillOpacity="0.24" />
            <rect x="23.5" y="9" width="6.5" height="21" rx="1.2" fill="currentColor" fillOpacity="0.24" />
            <circle cx="9.25" cy="17" r="1.4" fill="currentColor" stroke="none" />
            <circle cx="18" cy="11" r="1.4" fill="currentColor" stroke="none" />
            <circle cx="26.75" cy="5.5" r="1.4" fill="currentColor" stroke="none" />
          </>
        );
      case "romanNumeral":
        return (
          <>
            <line x1="5" y1="9" x2="31" y2="9" strokeWidth="2.4" />
            <line x1="5" y1="27" x2="31" y2="27" strokeWidth="2.4" />
            <line x1="8.5" y1="13" x2="8.5" y2="23" strokeWidth="2.4" />
            <path d="M 13 13 L 16.5 23 L 20 13" strokeWidth="2.4" />
            <path d="M 23 13 L 29 23 M 29 13 L 23 23" strokeWidth="2.4" />
          </>
        );
      case "divisibilityTree":
        return (
          <>
            <line x1="16" y1="11.5" x2="9.5" y2="18.5" />
            <line x1="20" y1="11.5" x2="25.5" y2="18" />
            <line x1="24.5" y1="21.5" x2="19.5" y2="27.5" />
            <line x1="27" y1="21.5" x2="30" y2="27.5" />
            <circle cx="18" cy="9" r="3.2" fill="currentColor" fillOpacity="0.25" />
            <circle cx="8" cy="20.5" r="2.8" />
            <circle cx="25.5" cy="19.5" r="2.8" fill="currentColor" fillOpacity="0.25" />
            <circle cx="18.5" cy="29" r="2.4" />
            <circle cx="30.5" cy="29" r="2.4" />
          </>
        );
      case "powerRoot":
        return (
          <>
            <path d="M 4.5 20 L 9 26.5 L 14.5 10.5 L 28.5 10.5" strokeWidth="2.7" />
            <rect x="17.5" y="15.5" width="7.5" height="7.5" rx="1.4" fill="currentColor" fillOpacity="0.28" />
            <circle cx="29.5" cy="6.5" r="2" fill="currentColor" stroke="none" />
          </>
        );
      case "decimalPoint":
        return (
          <>
            <rect x="4.5" y="11" width="9.5" height="14" rx="2" fill="currentColor" fillOpacity="0.2" />
            <circle cx="17.75" cy="23.5" r="2.5" fill="currentColor" stroke="none" />
            <rect x="21.5" y="11" width="9.5" height="14" rx="2" />
          </>
        );
      case "proportionRatio":
        return (
          <>
            <rect x="5" y="8.5" width="12" height="5.5" rx="1.5" fill="currentColor" fillOpacity="0.28" />
            <rect x="5" y="22" width="12" height="5.5" rx="1.5" fill="currentColor" fillOpacity="0.28" />
            <rect x="21" y="8.5" width="10" height="5.5" rx="1.5" />
            <rect x="21" y="22" width="10" height="5.5" rx="1.5" />
            <line x1="12" y1="16.5" x2="24" y2="16.5" strokeWidth="2" />
            <line x1="12" y1="19.5" x2="24" y2="19.5" strokeWidth="2" />
          </>
        );
      case "unitRuler":
        return (
          <>
            <rect x="4" y="19" width="28" height="9" rx="2" />
            <line x1="10" y1="19" x2="10" y2="23.5" />
            <line x1="16" y1="19" x2="16" y2="25" />
            <line x1="22" y1="19" x2="22" y2="23.5" />
            <line x1="27" y1="19" x2="27" y2="25" />
            <path d="M 8 11 L 28 11 M 12 7.5 L 8 11 L 12 14.5 M 24 7.5 L 28 11 L 24 14.5" strokeWidth="2.2" />
          </>
        );
      case "patternSeq":
        return (
          <>
            <circle cx="7" cy="24" r="3" fill="currentColor" fillOpacity="0.3" />
            <circle cx="18" cy="18" r="3.4" fill="currentColor" fillOpacity="0.3" />
            <circle cx="29" cy="11.5" r="3.8" fill="currentColor" fillOpacity="0.3" />
            <path d="M 9.5 21 Q 12.5 14.5, 14.8 17" strokeWidth="2" />
            <path d="M 20.8 15 Q 23.8 8.5, 25.8 10.8" strokeWidth="2" />
          </>
        );
      case "appliedTarget":
        return (
          <>
            <circle cx="17" cy="19" r="11" />
            <circle cx="17" cy="19" r="6" />
            <circle cx="17" cy="19" r="2.2" fill="currentColor" stroke="none" />
            <line x1="29.5" y1="6.5" x2="18.5" y2="17.5" strokeWidth="2.5" />
            <path d="M 25.5 6.5 L 29.8 6.2 L 29.5 10.5" strokeWidth="2.2" />
          </>
        );
      case "polyOps":
        return (
          <>
            <rect x="4" y="13" width="6.5" height="10" rx="1.6" fill="currentColor" fillOpacity="0.25" />
            <path d="M 12 18 L 15 18 M 13.5 16.5 L 13.5 19.5" strokeWidth="2" />
            <rect x="16.5" y="11" width="6.5" height="12" rx="1.6" fill="currentColor" fillOpacity="0.25" />
            <path d="M 24.5 18 L 27 18" strokeWidth="2" />
            <rect x="28" y="15" width="4.5" height="8" rx="1.2" />
          </>
        );
      case "specialProduct":
        return (
          <>
            <rect x="6" y="6" width="24" height="24" rx="2" />
            <rect x="6" y="6" width="15" height="15" fill="currentColor" fillOpacity="0.26" />
            <rect x="21" y="21" width="9" height="9" fill="currentColor" fillOpacity="0.18" />
            <line x1="21" y1="6" x2="21" y2="30" strokeWidth="2" />
            <line x1="6" y1="21" x2="30" y2="21" strokeWidth="2" />
          </>
        );
      case "longDivision":
        return (
          <>
            <path d="M 9.5 27 Q 13.5 19, 10.5 11 L 30 11" strokeWidth="2.6" />
            <line x1="15" y1="6.5" x2="26" y2="6.5" strokeWidth="2.2" opacity="0.8" />
            <line x1="15" y1="18" x2="27" y2="18" strokeWidth="2.2" />
            <line x1="15" y1="24" x2="23" y2="24" strokeWidth="2" opacity="0.65" />
          </>
        );
      case "inequalitySign":
        return (
          <>
            <line x1="4" y1="21" x2="32" y2="21" opacity="0.55" />
            <circle cx="12.5" cy="21" r="3.4" fill="none" strokeWidth="2.5" />
            <line x1="16" y1="21" x2="31" y2="21" strokeWidth="3.2" />
            <path d="M 27 17 L 31.5 21 L 27 25" strokeWidth="2.5" />
          </>
        );
      case "intersectLines":
        return (
          <>
            <line x1="5" y1="27" x2="31" y2="9" strokeWidth="2.4" />
            <line x1="6" y1="10" x2="30" y2="26" strokeWidth="2.4" />
            <circle cx="18" cy="18" r="3.2" fill="currentColor" stroke="none" />
          </>
        );
      case "expCurve":
        return (
          <>
            <line x1="5" y1="28" x2="31" y2="28" opacity="0.5" />
            <line x1="7" y1="6" x2="7" y2="30" opacity="0.5" />
            <path d="M 7.5 25 C 15 24, 21 21, 26.5 8" strokeWidth="2.8" />
            <path d="M 22.8 9.5 L 26.8 7.5 L 28.5 11.8" strokeWidth="2.3" />
          </>
        );
      case "logCurve":
        return (
          <>
            <line x1="9" y1="5" x2="9" y2="30" strokeDasharray="3 2.2" opacity="0.6" />
            <line x1="5" y1="27" x2="31" y2="27" opacity="0.5" />
            <path d="M 12.5 29 C 13 18, 17 12, 30 9.5" strokeWidth="2.8" />
            <path d="M 26.5 7.5 L 30.5 9.5 L 27.5 13" strokeWidth="2.2" />
          </>
        );
      case "functionMachine":
        return (
          <>
            <circle cx="6.5" cy="18" r="2.8" fill="currentColor" fillOpacity="0.35" />
            <rect x="13" y="10" width="10" height="16" rx="3" fill="currentColor" fillOpacity="0.2" />
            <path d="M 16 14.5 Q 18 14, 20 18 Q 18 22, 16 21.5" strokeWidth="2" />
            <line x1="9.3" y1="18" x2="13" y2="18" />
            <line x1="23" y1="18" x2="29" y2="18" />
            <path d="M 26.5 15.2 L 29.8 18 L 26.5 20.8" />
          </>
        );
      case "angleArc":
        return (
          <>
            <line x1="7" y1="27" x2="31" y2="27" strokeWidth="2.6" />
            <line x1="7" y1="27" x2="26" y2="8.5" strokeWidth="2.6" />
            <path d="M 17 27 A 10 10 0 0 0 14.2 20" strokeWidth="2.2" />
            <circle cx="7" cy="27" r="2.2" fill="currentColor" stroke="none" />
          </>
        );
      case "obliqueTriangle":
        return (
          <>
            <path d="M 5.5 26.5 L 30.5 25 L 15 8.5 Z" strokeWidth="2.5" />
            <path d="M 11.5 26.2 A 6 6 0 0 0 9.6 22" opacity="0.85" />
            <path d="M 25.5 25.2 A 5 5 0 0 1 26.8 21" opacity="0.85" />
          </>
        );
      case "trigIdentity":
        return (
          <>
            <path d="M 5 12 Q 9 6, 13 12 T 21 12 T 29 12" opacity="0.7" />
            <line x1="8" y1="19" x2="28" y2="19" strokeWidth="2.6" />
            <line x1="8" y1="23.5" x2="28" y2="23.5" strokeWidth="2.6" />
            <line x1="8" y1="28" x2="28" y2="28" strokeWidth="2.6" />
          </>
        );
      case "complexPlane":
        return (
          <>
            <line x1="5" y1="24" x2="31" y2="24" opacity="0.5" />
            <line x1="12" y1="5" x2="12" y2="31" opacity="0.5" />
            <circle cx="12" cy="24" r="14" strokeDasharray="3 2.5" opacity="0.45" />
            <line x1="12" y1="24" x2="25.5" y2="10.5" strokeWidth="2.8" />
            <circle cx="25.5" cy="10.5" r="2.6" fill="currentColor" stroke="none" />
          </>
        );
      case "circleConic":
        return (
          <>
            <line x1="4" y1="18" x2="32" y2="18" opacity="0.4" />
            <line x1="18" y1="4" x2="18" y2="32" opacity="0.4" />
            <circle cx="18" cy="18" r="10.5" strokeWidth="2.6" />
            <line x1="18" y1="18" x2="25.8" y2="11" strokeWidth="2.3" />
            <circle cx="18" cy="18" r="2.2" fill="currentColor" stroke="none" />
          </>
        );
      case "locusCurve":
        return (
          <>
            <path d="M 6 26 Q 15 6, 30 18" strokeDasharray="3 2.4" strokeWidth="2.3" />
            <circle cx="7.5" cy="23.5" r="2.5" fill="currentColor" stroke="none" />
            <circle cx="17.5" cy="14" r="2.5" fill="currentColor" stroke="none" />
            <circle cx="28.5" cy="17.2" r="2.5" fill="currentColor" stroke="none" />
          </>
        );
      case "conicSection":
        return (
          <>
            <path d="M 18 5.5 L 7 27.5 M 18 5.5 L 29 27.5" strokeWidth="2.3" />
            <ellipse cx="18" cy="27.5" rx="11" ry="3.5" opacity="0.7" />
            <ellipse cx="18" cy="17.5" rx="6.8" ry="2.8" transform="rotate(-18 18 17.5)" fill="currentColor" fillOpacity="0.32" strokeWidth="2.3" />
          </>
        );
      case "sigmaSum":
        return (
          <path d="M 27 8 L 9 8 L 19.5 18 L 9 28 L 27 28" strokeWidth="3.2" />
        );
      case "taylorSeries":
        return (
          <>
            <path d="M 5 26 C 11 10, 21 10, 31 24" strokeWidth="2.6" />
            <path d="M 6 22 Q 18 9, 30 22" strokeDasharray="3 2.4" opacity="0.85" />
            <circle cx="18" cy="14.5" r="2.5" fill="currentColor" stroke="none" />
          </>
        );
      case "improperTail":
        return (
          <>
            <line x1="5" y1="26" x2="31" y2="26" opacity="0.5" />
            <line x1="7" y1="6" x2="7" y2="28" opacity="0.5" />
            <path d="M 8.5 7.5 C 12 20, 18 23.5, 29.5 23.8" strokeWidth="2.6" />
            <path d="M 26.5 20.8 L 31 23.8 L 26.5 26.8" strokeWidth="2.2" />
          </>
        );
      case "spaceCurve3D":
        return (
          <>
            <path d="M 10 28 C 28 28, 28 20, 10 20 C 28 20, 28 11, 10 11 C 18 11, 24 9, 25 6" strokeWidth="2.4" />
            <path d="M 21.5 7 L 25.4 5.5 L 26.6 9.6" strokeWidth="2.2" />
          </>
        );
      case "doubleGrid":
        return (
          <>
            <rect x="6" y="8" width="24" height="20" rx="5" fill="currentColor" fillOpacity="0.18" />
            <line x1="14" y1="8" x2="14" y2="28" strokeWidth="1.9" opacity="0.8" />
            <line x1="22" y1="8" x2="22" y2="28" strokeWidth="1.9" opacity="0.8" />
            <line x1="6" y1="18" x2="30" y2="18" strokeWidth="1.9" opacity="0.8" />
          </>
        );
      case "fluxSurface":
        return (
          <>
            <path d="M 5 24 Q 18 16, 31 22 L 29 29 Q 18 23, 7 30 Z" fill="currentColor" fillOpacity="0.22" />
            <path d="M 11 20 L 11 8 M 8.5 11 L 11 7.5 L 13.5 11" strokeWidth="2.1" />
            <path d="M 18 18 L 18 6 M 15.5 9 L 18 5.5 L 20.5 9" strokeWidth="2.1" />
            <path d="M 25 20 L 25 8 M 22.5 11 L 25 7.5 L 27.5 11" strokeWidth="2.1" />
          </>
        );
      case "detBars":
        return (
          <>
            <line x1="8" y1="7" x2="8" y2="29" strokeWidth="2.9" />
            <line x1="28" y1="7" x2="28" y2="29" strokeWidth="2.9" />
            <line x1="13" y1="12" x2="23" y2="24" strokeDasharray="2.5 2" opacity="0.6" />
            <line x1="23" y1="12" x2="13" y2="24" strokeDasharray="2.5 2" opacity="0.6" />
            <circle cx="13" cy="12" r="2.1" fill="currentColor" stroke="none" />
            <circle cx="23" cy="12" r="2.1" fill="currentColor" stroke="none" />
            <circle cx="13" cy="24" r="2.1" fill="currentColor" stroke="none" />
            <circle cx="23" cy="24" r="2.1" fill="currentColor" stroke="none" />
          </>
        );
      case "subspacePlane":
        return (
          <>
            <polygon points="5,20 18,12 31,20 18,28" fill="currentColor" fillOpacity="0.18" />
            <polygon points="10,7 26,11 26,29 10,25" fill="currentColor" fillOpacity="0.14" />
          </>
        );
      case "orthoProj":
        return (
          <>
            <line x1="5" y1="26" x2="31" y2="26" strokeWidth="2.6" />
            <line x1="7" y1="26" x2="23" y2="9" strokeWidth="2.6" />
            <line x1="23" y1="9" x2="23" y2="26" strokeDasharray="2.5 2.2" opacity="0.85" />
            <path d="M 19 26 L 19 22 L 23 22" strokeWidth="1.9" />
            <circle cx="23" cy="9" r="2" fill="currentColor" stroke="none" />
          </>
        );
      case "spectralEllipse":
        return (
          <>
            <ellipse cx="18" cy="18" rx="13" ry="7" transform="rotate(-32 18 18)" fill="currentColor" fillOpacity="0.18" />
            <line x1="9" y1="23.5" x2="27" y2="12.5" strokeWidth="2.2" />
            <line x1="14.5" y1="12.5" x2="21.5" y2="23.5" strokeWidth="2" opacity="0.8" />
          </>
        );
      case "jordanBlock":
        return (
          <>
            <path d="M 11 7 L 7 7 L 7 29 L 11 29" strokeWidth="2.7" />
            <path d="M 25 7 L 29 7 L 29 29 L 25 29" strokeWidth="2.7" />
            <circle cx="13" cy="12" r="2" fill="currentColor" stroke="none" />
            <circle cx="18" cy="18" r="2" fill="currentColor" stroke="none" />
            <circle cx="23" cy="24" r="2" fill="currentColor" stroke="none" />
            <line x1="18.5" y1="12" x2="21" y2="12" strokeWidth="2" opacity="0.8" />
            <line x1="23" y1="18" x2="25.5" y2="18" strokeWidth="2" opacity="0.8" />
          </>
        );
      case "kinematics1D":
        return (
          <>
            <line x1="4" y1="25" x2="32" y2="25" opacity="0.55" />
            <circle cx="8" cy="19" r="2" opacity="0.55" />
            <circle cx="14.5" cy="19" r="2.4" opacity="0.8" />
            <circle cx="23" cy="19" r="3" fill="currentColor" fillOpacity="0.35" />
            <line x1="8" y1="11" x2="29" y2="11" strokeWidth="2.4" />
            <path d="M 25.5 7.5 L 29.8 11 L 25.5 14.5" strokeWidth="2.2" />
          </>
        );
      case "projectileArc":
        return (
          <>
            <line x1="4" y1="27.5" x2="32" y2="27.5" opacity="0.55" />
            <path d="M 6 26 Q 18 2, 30 26" strokeDasharray="3 2.4" strokeWidth="2.4" />
            <circle cx="18" cy="14" r="2.8" fill="currentColor" stroke="none" />
            <line x1="6" y1="26" x2="12" y2="16" strokeWidth="2.4" />
          </>
        );
      case "collisionBalls":
        return (
          <>
            <circle cx="11.5" cy="19" r="5" fill="currentColor" fillOpacity="0.25" />
            <circle cx="24.5" cy="19" r="5" fill="currentColor" fillOpacity="0.25" />
            <line x1="18" y1="8.5" x2="18" y2="12.5" strokeWidth="2" />
            <line x1="14.5" y1="10.5" x2="16" y2="13" strokeWidth="1.8" />
            <line x1="21.5" y1="10.5" x2="20" y2="13" strokeWidth="1.8" />
            <path d="M 6 28.5 L 13 28.5 M 30 28.5 L 23 28.5" strokeWidth="2" opacity="0.8" />
          </>
        );
      case "angularSpin":
        return (
          <>
            <line x1="18" y1="5.5" x2="18" y2="30.5" strokeDasharray="2.5 2.2" opacity="0.65" />
            <ellipse cx="18" cy="19" rx="11.5" ry="5" fill="currentColor" fillOpacity="0.22" strokeWidth="2.4" />
            <path d="M 11.5 11 A 9 4 0 1 1 25 11" strokeWidth="2.2" />
            <path d="M 22.8 8 L 25.5 11.4 L 21.5 12" strokeWidth="2" />
          </>
        );
      case "orbitPlanet":
        return (
          <>
            <ellipse cx="18" cy="18" rx="13.5" ry="6.2" transform="rotate(-24 18 18)" strokeDasharray="3 2" />
            <circle cx="18" cy="18" r="5.2" fill="currentColor" fillOpacity="0.32" />
            <circle cx="28.5" cy="13.2" r="2.6" fill="currentColor" stroke="none" />
          </>
        );
      case "theveninEq":
        return (
          <>
            <circle cx="9.5" cy="18" r="5.2" />
            <line x1="9.5" y1="15.5" x2="9.5" y2="20.5" strokeWidth="1.8" />
            <line x1="7.2" y1="17.8" x2="11.8" y2="17.8" strokeWidth="1.8" />
            <path d="M 14.7 18 L 17.2 18 L 18.8 12.5 L 21.8 23.5 L 24.8 12.5 L 26.5 18 L 29 18" strokeWidth="2.2" />
            <circle cx="30.8" cy="18" r="1.8" fill="none" />
          </>
        );
      case "opAmp":
        return (
          <>
            <path d="M 9.5 7.5 L 27.5 18 L 9.5 28.5 Z" fill="currentColor" fillOpacity="0.18" strokeWidth="2.5" />
            <line x1="3" y1="13" x2="9.5" y2="13" />
            <line x1="3" y1="23" x2="9.5" y2="23" />
            <line x1="27.5" y1="18" x2="33" y2="18" />
            <line x1="12" y1="13" x2="16" y2="13" strokeWidth="1.9" />
            <line x1="12" y1="23" x2="16" y2="23" strokeWidth="1.9" />
            <line x1="14" y1="21" x2="14" y2="25" strokeWidth="1.9" />
          </>
        );
      case "rlcTank":
        return (
          <>
            <path d="M 7 10 L 12 10 L 14 6.5 L 17 13.5 L 20 6.5 L 22 10 L 29 10" strokeWidth="2.1" />
            <path d="M 29 10 L 29 14 A 2.5 2.5 0 0 1 29 19 A 2.5 2.5 0 0 1 29 24 L 29 27" strokeWidth="2.1" />
            <line x1="29" y1="27" x2="7" y2="27" strokeWidth="2.1" />
            <line x1="7" y1="27" x2="7" y2="20.5" strokeWidth="2.1" />
            <line x1="7" y1="10" x2="7" y2="16" strokeWidth="2.1" />
            <line x1="3.5" y1="16" x2="10.5" y2="16" strokeWidth="2.4" />
            <line x1="3.5" y1="20.5" x2="10.5" y2="20.5" strokeWidth="2.4" />
          </>
        );
      case "threePhase":
        return (
          <>
            <line x1="18" y1="18" x2="18" y2="7.5" strokeWidth="2.5" />
            <line x1="18" y1="18" x2="8.8" y2="24" strokeWidth="2.5" />
            <line x1="18" y1="18" x2="27.2" y2="24" strokeWidth="2.5" />
            <circle cx="18" cy="18" r="2.2" fill="currentColor" stroke="none" />
            <circle cx="18" cy="5.8" r="2.2" />
            <circle cx="7" cy="25.2" r="2.2" />
            <circle cx="29" cy="25.2" r="2.2" />
          </>
        );
      case "acPowerTriangle":
        return (
          <>
            <line x1="6" y1="27" x2="30" y2="27" strokeWidth="2.4" />
            <line x1="30" y1="27" x2="30" y2="9" strokeWidth="2.4" strokeDasharray="3 2" />
            <line x1="6" y1="27" x2="29" y2="9.5" strokeWidth="2.8" />
            <path d="M 13.5 27 A 7.5 7.5 0 0 0 11.8 22.3" opacity="0.85" />
          </>
        );
      case "convolution":
        return (
          <>
            <rect x="4" y="13" width="14" height="12" rx="2" fill="currentColor" fillOpacity="0.18" />
            <rect x="18" y="13" width="14" height="12" rx="2" fill="currentColor" fillOpacity="0.18" />
            <path d="M 18 7 L 18 11 M 16 9 L 20 9" strokeWidth="2.2" />
            <circle cx="18" cy="19" r="3" fill="currentColor" fillOpacity="0.45" />
          </>
        );
      case "diracImpulse":
        return (
          <>
            <line x1="4" y1="27" x2="32" y2="27" strokeWidth="2.3" opacity="0.65" />
            <line x1="18" y1="27" x2="18" y2="7" strokeWidth="3" />
            <path d="M 13.5 11.5 L 18 6 L 22.5 11.5" strokeWidth="2.6" />
          </>
        );
      case "sampledWave":
        return (
          <>
            <path d="M 4 21 Q 11 7, 18 21 T 32 21" strokeDasharray="2.5 2.5" opacity="0.5" />
            <line x1="6" y1="27" x2="30" y2="27" opacity="0.6" />
            <line x1="8" y1="27" x2="8" y2="16" strokeWidth="2.1" />
            <circle cx="8" cy="15.5" r="2" fill="currentColor" stroke="none" />
            <line x1="13" y1="27" x2="13" y2="13" strokeWidth="2.1" />
            <circle cx="13" cy="12.5" r="2" fill="currentColor" stroke="none" />
            <line x1="18" y1="27" x2="18" y2="20" strokeWidth="2.1" />
            <circle cx="18" cy="19.5" r="2" fill="currentColor" stroke="none" />
            <line x1="23" y1="27" x2="23" y2="25" strokeWidth="2.1" />
            <circle cx="23" cy="24.5" r="2" fill="currentColor" stroke="none" />
            <line x1="28" y1="27" x2="28" y2="21" strokeWidth="2.1" />
            <circle cx="28" cy="20.5" r="2" fill="currentColor" stroke="none" />
          </>
        );
    }
  })();

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {body}
    </svg>
  );
}

export function SuperMapParentShapeSvg({
  theme,
  shape,
  state,
  isHighlighted,
  strokeWidth = 4,
  className = "w-full h-full",
}: {
  theme: SuperMapThemeConfig;
  shape: ParentSilhouetteId;
  state: NodeState;
  isHighlighted?: boolean;
  strokeWidth?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const gradId = `smap-grad-${uid}`;

  let topColor = theme.parentPalette.top;
  let bottomColor = theme.parentPalette.bottom;
  let strokeColor = theme.parentPalette.border;

  if (isHighlighted) {
    topColor = "#fde047";
    bottomColor = "#b45309";
    strokeColor = "#fef08a";
  } else if (state === "completed") {
    strokeColor = "#86efac";
  } else if (state === "locked") {
    topColor = theme.parentPalette.lockedTop;
    bottomColor = theme.parentPalette.lockedBottom;
    strokeColor = theme.parentPalette.lockedBorder;
  }

  const fillUrl = `url(#${gradId})`;

  const renderShape = () => {
    switch (shape) {
      case "medal":
        return (
          <>
            <circle cx="56" cy="48" r="40" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} />
            <circle cx="56" cy="48" r="31" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2" strokeDasharray="5 3" />
          </>
        );
      case "abacusTile":
        return (
          <>
            <rect x="14" y="10" width="84" height="76" rx="18" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} />
            <line x1="20" y1="32" x2="92" y2="32" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
            <line x1="20" y1="64" x2="92" y2="64" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          </>
        );
      case "shield":
        return (
          <>
            <path d="M 56 8 L 96 20 L 92 54 C 89 72, 74 84, 56 90 C 38 84, 23 72, 20 54 L 16 20 Z" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <path d="M 56 17 L 86 26 L 83 52 C 80 66, 69 75, 56 80 C 43 75, 32 66, 29 52 L 26 26 Z" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="1.8" />
          </>
        );
      case "hexDiamond":
        return (
          <>
            <path d="M 56 7 L 98 30 L 98 66 L 56 89 L 14 66 L 14 30 Z" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <path d="M 56 17 L 88 35 L 88 61 L 56 79 L 24 61 L 24 35 Z" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.8" />
          </>
        );
      case "unitDisc":
        return (
          <>
            <circle cx="56" cy="48" r="40" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} />
            <line x1="16" y1="48" x2="25" y2="48" stroke="rgba(255,255,255,0.4)" strokeWidth="2.5" />
            <line x1="87" y1="48" x2="96" y2="48" stroke="rgba(255,255,255,0.4)" strokeWidth="2.5" />
            <line x1="56" y1="8" x2="56" y2="17" stroke="rgba(255,255,255,0.4)" strokeWidth="2.5" />
            <line x1="56" y1="79" x2="56" y2="88" stroke="rgba(255,255,255,0.4)" strokeWidth="2.5" />
          </>
        );
      case "sectorWedge":
        return (
          <>
            <path d="M 12 72 A 46 46 0 0 1 100 72 L 88 86 L 24 86 Z" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <line x1="22" y1="72" x2="90" y2="72" stroke="rgba(255,255,255,0.25)" strokeWidth="2" />
          </>
        );
      case "coordSquare":
        return (
          <>
            <rect x="15" y="9" width="82" height="78" rx="16" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} />
            <line x1="56" y1="15" x2="56" y2="81" stroke="rgba(255,255,255,0.24)" strokeWidth="2" />
            <line x1="21" y1="48" x2="91" y2="48" stroke="rgba(255,255,255,0.24)" strokeWidth="2" />
            <line x1="36" y1="44" x2="36" y2="52" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
            <line x1="76" y1="44" x2="76" y2="52" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
          </>
        );
      case "conicArch":
        return (
          <>
            <ellipse cx="56" cy="48" rx="46" ry="37" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} />
            <circle cx="26" cy="48" r="3" fill="rgba(255,255,255,0.38)" />
            <circle cx="86" cy="48" r="3" fill="rgba(255,255,255,0.38)" />
          </>
        );
      case "curveCrest":
        return (
          <>
            <path d="M 14 78 L 14 34 C 34 10, 56 14, 72 16 C 84 18, 92 10, 98 10 L 98 78 Q 98 86 90 86 L 22 86 Q 14 86 14 78 Z" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <line x1="22" y1="68" x2="90" y2="26" stroke="rgba(255,255,255,0.22)" strokeWidth="2" strokeDasharray="4 3" />
          </>
        );
      case "slopeBevel":
        return (
          <path d="M 28 11 L 84 11 L 100 30 L 100 66 L 84 85 L 28 85 L 12 66 L 12 30 Z" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
        );
      case "areaDome":
        return (
          <>
            <path d="M 10 82 L 10 42 C 26 10, 50 6, 66 20 C 80 32, 92 32, 102 44 L 102 82 Q 102 86 98 86 L 14 86 Q 10 86 10 82 Z" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <line x1="34" y1="22" x2="34" y2="84" stroke="rgba(255,255,255,0.24)" strokeWidth="2" />
            <line x1="56" y1="16" x2="56" y2="84" stroke="rgba(255,255,255,0.24)" strokeWidth="2" />
            <line x1="78" y1="31" x2="78" y2="84" stroke="rgba(255,255,255,0.24)" strokeWidth="2" />
          </>
        );
      case "steppedArch":
        return (
          <>
            <path d="M 10 85 L 10 46 L 34 46 L 34 24 L 56 24 L 56 10 L 78 10 L 78 32 L 102 32 L 102 85 Z" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <line x1="34" y1="46" x2="34" y2="84" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
            <line x1="56" y1="24" x2="56" y2="84" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
            <line x1="78" y1="32" x2="78" y2="84" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          </>
        );
      case "isoPrism":
        return (
          <>
            <polygon points="56,6 98,27 98,69 56,90 14,69 14,27" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <path d="M 14 27 L 56 48 L 98 27 M 56 48 L 56 90" fill="none" stroke="rgba(255,255,255,0.26)" strokeWidth="2" />
          </>
        );
      case "contourHex":
        return (
          <>
            <polygon points="56,6 98,27 98,69 56,90 14,69 14,27" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <ellipse cx="56" cy="48" rx="30" ry="20" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="2" />
          </>
        );
      case "phaseRing":
        return (
          <>
            <ellipse cx="56" cy="48" rx="44" ry="38" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} />
            <path d="M 24 48 C 24 28, 42 18, 56 18 C 72 18, 86 30, 86 48 C 86 64, 72 74, 56 74" fill="none" stroke="rgba(255,255,255,0.26)" strokeWidth="2" strokeDasharray="5 3" />
          </>
        );
      case "flowCrest":
        return (
          <path d="M 16 14 L 96 14 C 102 32, 92 50, 98 68 C 80 86, 32 86, 14 68 C 20 50, 10 32, 16 14 Z" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
        );
      case "matrixFrame":
        return (
          <>
            <rect x="20" y="10" width="72" height="76" rx="8" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} />
            <path d="M 22 10 L 10 10 L 10 86 L 22 86" fill="none" stroke={strokeColor} strokeWidth={strokeWidth + 1.5} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M 90 10 L 102 10 L 102 86 L 90 86" fill="none" stroke={strokeColor} strokeWidth={strokeWidth + 1.5} strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case "parallelo":
        return (
          <>
            <polygon points="24,12 102,12 88,84 10,84" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <line x1="17" y1="48" x2="95" y2="48" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
            <line x1="63" y1="12" x2="49" y2="84" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
          </>
        );
      case "gearWheel":
        return (
          <>
            <path
              d="M 48 6 L 64 6 L 66 16 A 30 30 0 0 1 75 20 L 84 14 L 94 25 L 87 34 A 30 30 0 0 1 90 43 L 100 45 L 100 59 L 90 61 A 30 30 0 0 1 85 70 L 92 79 L 81 89 L 72 82 A 30 30 0 0 1 63 85 L 61 93 L 49 93 L 47 85 A 30 30 0 0 1 38 81 L 29 88 L 19 78 L 26 69 A 30 30 0 0 1 22 60 L 12 58 L 12 44 L 22 42 A 30 30 0 0 1 27 33 L 20 24 L 31 14 L 40 21 A 30 30 0 0 1 46 16 Z"
              fill={fillUrl}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinejoin="round"
            />
            <circle cx="56" cy="50" r="26" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="2" />
          </>
        );
      case "mechShield":
        return (
          <>
            <path d="M 24 10 L 88 10 L 99 24 L 99 64 L 78 86 L 34 86 L 13 64 L 13 24 Z" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <circle cx="25" cy="22" r="2.6" fill="rgba(255,255,255,0.45)" />
            <circle cx="87" cy="22" r="2.6" fill="rgba(255,255,255,0.45)" />
          </>
        );
      case "icChip":
        return (
          <>
            {/* Copper IC pins */}
            <g stroke={strokeColor} strokeWidth="4.2" strokeLinecap="round">
              <line x1="8" y1="30" x2="20" y2="30" />
              <line x1="8" y1="48" x2="20" y2="48" />
              <line x1="8" y1="66" x2="20" y2="66" />
              <line x1="92" y1="30" x2="104" y2="30" />
              <line x1="92" y1="48" x2="104" y2="48" />
              <line x1="92" y1="66" x2="104" y2="66" />
              <line x1="40" y1="5" x2="40" y2="14" />
              <line x1="72" y1="5" x2="72" y2="14" />
              <line x1="40" y1="82" x2="40" y2="91" />
              <line x1="72" y1="82" x2="72" y2="91" />
            </g>
            <rect x="20" y="13" width="72" height="70" rx="11" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} />
            <rect x="27" y="20" width="58" height="56" rx="6" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.8" />
            <circle cx="32" cy="26" r="2.6" fill="rgba(255,255,255,0.5)" />
          </>
        );
      case "pcbOctagon":
        return (
          <>
            <polygon points="30,9 82,9 99,26 99,70 82,87 30,87 13,70 13,26" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <polygon points="35,17 77,17 91,31 91,65 77,79 35,79 21,65 21,31" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="1.8" />
          </>
        );
      case "oscilloscope":
        return (
          <>
            <rect x="9" y="11" width="94" height="74" rx="14" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} />
            <rect x="17" y="19" width="78" height="58" rx="9" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.8" />
            <line x1="17" y1="48" x2="95" y2="48" stroke="rgba(255,255,255,0.18)" strokeWidth="1.6" strokeDasharray="4 3" />
            <line x1="56" y1="19" x2="56" y2="77" stroke="rgba(255,255,255,0.18)" strokeWidth="1.6" strokeDasharray="4 3" />
          </>
        );
      case "waveModule":
        return (
          <>
            <path d="M 14 26 Q 34 8, 56 26 Q 78 44, 98 26 L 98 76 Q 98 86 88 86 L 24 86 Q 14 86 14 76 Z" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <line x1="20" y1="54" x2="92" y2="54" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          </>
        );
      case "spectrumCrown":
        return (
          <>
            <path d="M 8 84 L 8 54 L 24 54 L 24 34 L 40 34 L 40 16 L 50 16 L 56 7 L 62 16 L 72 16 L 72 34 L 88 34 L 88 54 L 104 54 L 104 84 Z" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <line x1="24" y1="54" x2="24" y2="82" stroke="rgba(255,255,255,0.22)" strokeWidth="1.8" />
            <line x1="40" y1="34" x2="40" y2="82" stroke="rgba(255,255,255,0.22)" strokeWidth="1.8" />
            <line x1="72" y1="34" x2="72" y2="82" stroke="rgba(255,255,255,0.22)" strokeWidth="1.8" />
            <line x1="88" y1="54" x2="88" y2="82" stroke="rgba(255,255,255,0.22)" strokeWidth="1.8" />
          </>
        );
      case "wavePacket":
        return (
          <>
            <path d="M 6 48 Q 30 34, 56 8 Q 82 34, 106 48 Q 82 62, 56 88 Q 30 62, 6 48 Z" fill={fillUrl} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <line x1="22" y1="48" x2="90" y2="48" stroke="rgba(255,255,255,0.22)" strokeWidth="2" strokeDasharray="4 3" />
          </>
        );
    }
  };

  return (
    <svg viewBox="0 0 112 96" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={topColor} />
          <stop offset="100%" stopColor={bottomColor} />
        </linearGradient>
      </defs>
      {renderShape()}
    </svg>
  );
}

function getVariantClip(variant: ChildVariant): string | null {
  switch (variant) {
    case "hex":
      return HEXAGON_CLIP;
    case "chamfer":
      return CHAMFER_CLIP;
    case "integralArch":
      return INTEGRAL_ARCH_CLIP;
    default:
      return null;
  }
}

function getVariantRadiusClass(variant: ChildVariant): string {
  switch (variant) {
    case "circle":
      return "rounded-full";
    case "flowPill":
      return "rounded-[28px_14px_28px_14px]";
    case "rounded":
      return "rounded-[22px]";
    case "coordSquare":
    case "matrixCard":
      return "rounded-[14px]";
    case "pcbChip":
      return "rounded-[12px]";
    case "scopeCard":
      return "rounded-[18px]";
    case "spectralCard":
      return "rounded-[16px]";
    default:
      return "rounded-2xl";
  }
}

export function SuperMapChildNodeContent({
  theme,
  palette,
  state,
  symbolId,
}: {
  theme: SuperMapThemeConfig;
  palette: NodePaletteColors & { background: string };
  state: NodeState;
  symbolId: SubjectSymbolId;
}) {
  const variant = theme.childStyle.variant;
  const clipPath = getVariantClip(variant);

  const iconEl =
    state === "completed" ? (
      <motion.div
        animate={{ rotate: [0, 8, -8, 0] }}
        transition={{ repeat: Infinity, duration: 3.5 }}
      >
        <Star className="w-10 h-10 text-yellow-300 fill-yellow-400 drop-shadow-[0_0_10px_rgba(253,224,71,0.9)]" />
      </motion.div>
    ) : state === "locked" ? (
      <Lock className="w-8 h-8 text-amber-300/90 drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]" />
    ) : (
      <SubjectSymbolSvg symbol={symbolId} className="w-9 h-9 text-white drop-shadow-md" />
    );

  // Clipped polygon variants (hex, chamfer, integralArch)
  if (clipPath) {
    return (
      <span
        className="w-full h-full p-[3.5px] flex items-center justify-center"
        style={{ clipPath, background: palette.border }}
      >
        <span
          className={cnPaddingOffset(variant)}
          style={{ clipPath, background: palette.background }}
        >
          {iconEl}
        </span>
      </span>
    );
  }

  const radiusClass = getVariantRadiusClass(variant);

  return (
    <span className="relative w-full h-full flex items-center justify-center">
      {/* Subtle PCB copper pin nubs on Circuitos I */}
      {variant === "pcbChip" && (
        <>
          <span className="absolute -left-1.5 top-4 w-2 h-1.5 rounded-l-sm" style={{ background: palette.border }} />
          <span className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-2 h-1.5 rounded-l-sm" style={{ background: palette.border }} />
          <span className="absolute -left-1.5 bottom-4 w-2 h-1.5 rounded-l-sm" style={{ background: palette.border }} />
          <span className="absolute -right-1.5 top-4 w-2 h-1.5 rounded-r-sm" style={{ background: palette.border }} />
          <span className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-2 h-1.5 rounded-r-sm" style={{ background: palette.border }} />
          <span className="absolute -right-1.5 bottom-4 w-2 h-1.5 rounded-r-sm" style={{ background: palette.border }} />
        </>
      )}

      {/* Subtle protruding matrix brackets on Álgebra Lineal */}
      {variant === "matrixCard" && (
        <>
          <span className="absolute left-1 top-2 bottom-2 w-1.5 border-l-2 border-t-2 border-b-2 border-white/45 rounded-l-sm pointer-events-none z-10" />
          <span className="absolute right-1 top-2 bottom-2 w-1.5 border-r-2 border-t-2 border-b-2 border-white/45 rounded-r-sm pointer-events-none z-10" />
        </>
      )}

      <span
        className={`relative w-full h-full flex items-center justify-center overflow-hidden border-[3px] ring-1 ring-inset ring-white/25 ${radiusClass}`}
        style={{ background: palette.background, borderColor: palette.border }}
      >
        {/* Subtle coordinate grid for Geometría Analítica */}
        {variant === "coordSquare" && (
          <svg viewBox="0 0 80 80" className="absolute inset-0 w-full h-full pointer-events-none opacity-25" aria-hidden="true">
            <line x1="40" y1="6" x2="40" y2="74" stroke="#ffffff" strokeWidth="1.2" />
            <line x1="6" y1="40" x2="74" y2="40" stroke="#ffffff" strokeWidth="1.2" />
          </svg>
        )}

        {/* Subtle oscilloscope grid for Circuitos II */}
        {variant === "scopeCard" && (
          <svg viewBox="0 0 80 80" className="absolute inset-0 w-full h-full pointer-events-none opacity-25" aria-hidden="true">
            <line x1="6" y1="40" x2="74" y2="40" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="3 3" />
            <line x1="40" y1="6" x2="40" y2="74" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="3 3" />
          </svg>
        )}

        {/* Subtle spectral bottom bars for Fourier */}
        {variant === "spectralCard" && (
          <div className="absolute bottom-1.5 inset-x-3 flex items-end justify-between h-3 opacity-30 pointer-events-none">
            <span className="w-1 h-1.5 rounded-t bg-white" />
            <span className="w-1 h-2.5 rounded-t bg-white" />
            <span className="w-1 h-3 rounded-t bg-white" />
            <span className="w-1 h-2 rounded-t bg-white" />
            <span className="w-1 h-1 rounded-t bg-white" />
          </div>
        )}

        <span className="relative z-10 flex items-center justify-center">{iconEl}</span>
      </span>
    </span>
  );
}

function cnPaddingOffset(variant: ChildVariant): string {
  return variant === "integralArch"
    ? "w-full h-full flex items-center justify-center pt-1.5"
    : "w-full h-full flex items-center justify-center";
}

export function SuperMapLegendBadge({
  theme,
  state,
}: {
  theme: SuperMapThemeConfig;
  state: NodeState;
}) {
  const palette = getSuperMapChildPalette(theme, {
    state,
    isSpecial: false,
    isHighlighted: false,
  });
  const variant = theme.childStyle.variant;
  const clipPath = getVariantClip(variant);
  const symbolId = theme.legendSymbol;

  const miniIcon =
    state === "completed" ? (
      <Star className="w-3.5 h-3.5 text-yellow-300 fill-yellow-400" />
    ) : state === "locked" ? (
      <Lock className="w-3.5 h-3.5 text-amber-400" />
    ) : (
      <SubjectSymbolSvg symbol={symbolId} className="w-4 h-4 text-white" />
    );

  if (clipPath) {
    return (
      <div
        className="w-7 h-7 flex items-center justify-center shrink-0"
        style={{ filter: `drop-shadow(0 2px 0 ${palette.lip})` }}
      >
        <span
          className="w-full h-full p-[2px] flex items-center justify-center"
          style={{ clipPath, background: palette.border }}
        >
          <span
            className="w-full h-full flex items-center justify-center"
            style={{ clipPath, background: palette.background }}
          >
            {miniIcon}
          </span>
        </span>
      </div>
    );
  }

  const radiusClass =
    variant === "circle"
      ? "rounded-full"
      : variant === "flowPill"
      ? "rounded-[10px_5px_10px_5px]"
      : "rounded-lg";

  return (
    <div
      className={`w-7 h-7 border-2 ring-1 ring-inset ring-white/25 flex items-center justify-center shrink-0 ${radiusClass}`}
      style={{
        background: palette.background,
        borderColor: palette.border,
        boxShadow: `0 2px 0 ${palette.lip}`,
      }}
    >
      {miniIcon}
    </div>
  );
}

// Re-export OCTAGON_CLIP for convenience if needed by consumers
export { OCTAGON_CLIP };
