import { arithmeticMapNodes } from "./arithmetic-map-data";
import { grade1MapNodes } from "./grade-1-map-data";
import { grade2MapNodes } from "./grade-2-map-data";
import { grade3MapNodes } from "./grade-3-map-data";
import { grade4MapNodes } from "./grade-4-map-data";
import { grade5MapNodes } from "./grade-5-map-data";
import { grade6MapNodes } from "./grade-6-map-data";
import { grade7MapNodes } from "./grade-7-map-data";
import { grade8MapNodes } from "./grade-8-map-data";
import { grade9MapNodes } from "./grade-9-map-data";
import { algebraMapNodes } from "./algebra-map-data";
import { trigonometryMapNodes } from "./trigonometry-map-data";
import { calculusMapNodes } from "./calculus-map-data";
import { integralCalculusMapNodes } from "./integral-calculus-map-data";
import { differentialEquationsMapNodes } from "./differential-equations-map-data";
import { linearAlgebraMapNodes } from "./linear-algebra-map-data";
import { analyticGeometryMapNodes } from "./analytic-geometry-map-data";
import { physicsMechanicsMapNodes } from "./physics-mechanics-map-data";
import { multivariableCalculusMapNodes } from "./multivariable-calculus-map-data";
import { circuits1MapNodes } from "./circuits-1-map-data";
import { circuits2MapNodes } from "./circuits-2-map-data";
import { fourierAnalysisMapNodes } from "./fourier-analysis-map-data";
import { statisticsMapNodes } from "./statistics-map-data";
import { geometryMapNodes } from "./geometry-map-data";
import { grade1GeometryNodes } from "./grade-1-geometry-map-data";
import { grade2GeometryNodes } from "./grade-2-geometry-map-data";
import { grade3GeometryNodes } from "./grade-3-geometry-map-data";
import { grade4GeometryNodes } from "./grade-4-geometry-map-data";
import { grade5GeometryNodes } from "./grade-5-geometry-map-data";
import { grade6GeometryNodes } from "./grade-6-geometry-map-data";
import { grade7GeometryNodes } from "./grade-7-geometry-map-data";
import { grade8GeometryNodes } from "./grade-8-geometry-map-data";
import { grade9GeometryNodes } from "./grade-9-geometry-map-data";
import { grade1StatisticsNodes } from "./grade-1-statistics-map-data";
import { grade2StatisticsNodes } from "./grade-2-statistics-map-data";
import { grade3StatisticsNodes } from "./grade-3-statistics-map-data";
import { grade4StatisticsNodes } from "./grade-4-statistics-map-data";
import { grade5StatisticsNodes } from "./grade-5-statistics-map-data";
import { grade6StatisticsNodes } from "./grade-6-statistics-map-data";
import { grade7StatisticsNodes } from "./grade-7-statistics-map-data";
import { grade8StatisticsNodes } from "./grade-8-statistics-map-data";
import { grade9StatisticsNodes } from "./grade-9-statistics-map-data";
import { grade10StatisticsNodes } from "./grade-10-statistics-map-data";
import { grade11StatisticsNodes } from "./grade-11-statistics-map-data";

export interface RoadmapNodeSummary {
  id: string;
  label: string;
  description?: string;
  tier?: number;
  parentId?: string;
}

export function getMapNodesForCategory(categoryId: number | string, grade?: string | null): RoadmapNodeSummary[] {
  const cat = String(categoryId);
  const g = String(grade || "").trim();

  let rawNodes: any[] = [];
  if (cat === "22") {
    rawNodes =
      g === "1" ? grade1GeometryNodes :
      g === "2" ? grade2GeometryNodes :
      g === "3" ? grade3GeometryNodes :
      g === "4" ? grade4GeometryNodes :
      g === "5" ? grade5GeometryNodes :
      g === "6" ? grade6GeometryNodes :
      g === "7" ? grade7GeometryNodes :
      g === "8" ? grade8GeometryNodes :
      g === "9" ? grade9GeometryNodes :
      geometryMapNodes;
  } else if (cat === "19") {
    rawNodes =
      g === "1" ? grade1StatisticsNodes :
      g === "2" ? grade2StatisticsNodes :
      g === "3" ? grade3StatisticsNodes :
      g === "4" ? grade4StatisticsNodes :
      g === "5" ? grade5StatisticsNodes :
      g === "6" ? grade6StatisticsNodes :
      g === "7" ? grade7StatisticsNodes :
      g === "8" ? grade8StatisticsNodes :
      g === "9" ? grade9StatisticsNodes :
      g === "10" ? grade10StatisticsNodes :
      g === "11" ? grade11StatisticsNodes :
      statisticsMapNodes;
  } else if ((cat === "1" || cat === "2") && g) {
    rawNodes =
      g === "1" ? grade1MapNodes :
      g === "2" ? grade2MapNodes :
      g === "3" ? grade3MapNodes :
      g === "4" ? grade4MapNodes :
      g === "5" ? grade5MapNodes :
      g === "6" ? grade6MapNodes :
      g === "7" ? grade7MapNodes :
      g === "8" ? grade8MapNodes :
      g === "9" ? grade9MapNodes :
      cat === "2" ? algebraMapNodes : arithmeticMapNodes;
  } else if (cat === "2") rawNodes = algebraMapNodes;
  else if (cat === "3") rawNodes = trigonometryMapNodes;
  else if (cat === "4") rawNodes = calculusMapNodes;
  else if (cat === "5") rawNodes = integralCalculusMapNodes;
  else if (cat === "6") rawNodes = differentialEquationsMapNodes;
  else if (cat === "10") rawNodes = physicsMechanicsMapNodes;
  else if (cat === "16") rawNodes = analyticGeometryMapNodes;
  else if (cat === "17") rawNodes = linearAlgebraMapNodes;
  else if (cat === "18") rawNodes = fourierAnalysisMapNodes;
  else if (cat === "23") rawNodes = multivariableCalculusMapNodes;
  else if (cat === "24") rawNodes = circuits1MapNodes;
  else if (cat === "25") rawNodes = circuits2MapNodes;
  else if (cat === "1") rawNodes = arithmeticMapNodes;
  else rawNodes = [];

  return rawNodes.map((n: any) => ({
    id: String(n.id),
    label: String(n.label || n.title || n.name || n.id),
    description: n.description ? String(n.description) : undefined,
    tier: typeof n.tier === "number" ? n.tier : undefined,
    parentId: n.parentId || n.dependencies?.[0] || undefined,
  }));
}

export function getAvailableGradesForCategory(categoryId: number | string): string[] {
  const cat = String(categoryId);
  if (cat === "19") return ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"];
  if (cat === "22" || cat === "1" || cat === "2") return ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
  return [];
}
