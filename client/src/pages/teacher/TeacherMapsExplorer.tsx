import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TeacherHint } from "@/components/teacher/TeacherHint";
import { useSmartBack } from "@/lib/smart-back";
import {
  buildTeacherRestrictedMapHref,
  formatTeacherGradeRestrictionLabel,
} from "@shared/subject-grades";
import {
  Map,
  ArrowLeft,
  Eye,
  CheckCircle2,
  Lock,
  Loader2,
  Sparkles,
  AlertTriangle,
  Crown,
} from "lucide-react";

export default function TeacherMapsExplorer() {
  const goBack = useSmartBack("/teacher");
  const { data: categories = [], isLoading: catsLoading } = useQuery<any[]>({
    queryKey: ["/api/categories"],
  });

  const { data: dashData } = useQuery<any>({
    queryKey: ["/api/teacher/dashboard"],
  });

  const profile = dashData?.profile;
  const licenseActive = profile ? Boolean(profile.licenseActive) : true;
  const isUnlimited = profile ? Boolean(profile.isUnlimitedCategories) : true;
  const allowedIds: number[] | null = profile?.effectiveAllowedCategoryIds || null;
  const allowedGrades: Record<string, string[]> | null = profile?.effectiveAllowedCategoryGrades || null;
  const maxCats: number | null = profile?.effectiveMaxCategories ?? null;
  const usedCatIds: number[] = profile?.usedCategoryIds || [];

  const isUnlockedForTeacher = (catId: number) => {
    if (!profile) return true; // admin or loading
    if (!licenseActive) return false;
    if (isUnlimited) return true;
    if (allowedIds && allowedIds.length > 0) return allowedIds.includes(catId);
    if (maxCats !== null) return usedCatIds.length < maxCats || usedCatIds.includes(catId);
    return true;
  };

  const unlockedCategories = categories.filter((c: any) => isUnlockedForTeacher(c.id));
  const lockedCategories = categories.filter((c: any) => !isUnlockedForTeacher(c.id));

  const renderMapCard = (cat: any, compactLocked = false) => {
    const inUse = usedCatIds.includes(cat.id);
    const unlocked = isUnlockedForTeacher(cat.id);
    const restrictedMap = !isUnlimited ? allowedGrades : null;
    const gradeBadgeLabel = formatTeacherGradeRestrictionLabel(Number(cat.id), restrictedMap);
    const mapHref = buildTeacherRestrictedMapHref(Number(cat.id), restrictedMap);

    return (
      <Card
        key={cat.id}
        className={
          unlocked
            ? "bg-slate-900/75 border-emerald-500/25 hover:border-emerald-400/60 transition flex flex-col justify-between shadow-lg shadow-emerald-950/20"
            : compactLocked
              ? "bg-slate-950/70 border-white/5 opacity-75 hover:opacity-95 transition flex flex-col justify-between"
              : "bg-slate-950/75 border-white/5 opacity-80 flex flex-col justify-between"
        }
      >
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className={unlocked ? "text-lg text-white" : "text-base text-slate-400"}>
              {cat.name}
            </CardTitle>
            {!unlocked ? (
              <Badge variant="outline" className="border-amber-500/35 text-amber-300 bg-amber-500/10 shrink-0 text-[10px]">
                <Lock className="h-3 w-3 mr-1" /> Plan Pro
              </Badge>
            ) : gradeBadgeLabel ? (
              <Badge className="bg-cyan-500/20 text-cyan-200 border-cyan-500/35 shrink-0">
                {gradeBadgeLabel}
              </Badge>
            ) : inUse ? (
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 shrink-0">
                <CheckCircle2 className="h-3 w-3 mr-1" /> En uso
              </Badge>
            ) : (
              <Badge className="bg-cyan-500/15 text-cyan-300 border-cyan-500/30 shrink-0">
                Incluido
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className={compactLocked ? "text-xs text-slate-500 line-clamp-2" : "text-xs text-slate-400 line-clamp-3"}>
            {cat.description}
          </p>
          {unlocked ? (
            <TeacherHint content="Mapa Oficial completo (inmutable). Adentro puedes revisarlo o crear una versión adaptada para un grupo.">
              <Link href={mapHref} className="block w-full">
                <Button variant="outline" className="w-full border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/15 hover:text-emerald-100">
                  <Eye className="h-4 w-4 mr-2" /> Ver mapa oficial
                </Button>
              </Link>
            </TeacherHint>
          ) : (
            <Link href="/subscription">
              <Button variant="outline" size={compactLocked ? "sm" : "default"} className="w-full border-amber-500/30 text-amber-300 hover:bg-amber-500/15 hover:text-amber-100">
                <Lock className="h-3.5 w-3.5 mr-2" /> Desbloquear con Plan Pro
              </Button>
            </Link>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <TooltipProvider delayDuration={450}>
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={goBack} className="text-slate-400 hover:text-white" title="Volver">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white flex items-center gap-2">
                <Map className="h-7 w-7 text-emerald-400" />
                Mapas Oficiales
              </h1>
              <p className="text-sm text-slate-400">
                {!profile || isUnlimited
                  ? "Catálogo base completo e inmutable. Cada grupo puede tener su propia versión adaptada sin alterar el mapa oficial."
                  : !licenseActive
                    ? "Tu periodo de prueba o licencia docente ha vencido. Renueva tu plan para reactivar tus mapas."
                    : `${categories.filter((c: any) => isUnlockedForTeacher(c.id)).length} mapa(s) oficial(es) incluido(s) en tu plan actual (inmutables; las personalizaciones son por grupo).`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/teacher/class-assistant">
              <Button variant="outline" className="border-indigo-400/40 text-indigo-200 hover:bg-indigo-500/20 gap-1.5">
                <Sparkles className="h-4 w-4 text-indigo-300" />
                Asistente IA de Clase
              </Button>
            </Link>
            <Link href="/teacher/classrooms">
              <Button className="bg-cyan-600 hover:bg-cyan-500">Gestionar mis grupos</Button>
            </Link>
          </div>
        </div>

        {profile && !licenseActive && (
          <Card className="bg-amber-950/45 border-amber-500/40">
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm text-amber-100">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                <span>
                  Tu prueba gratuita o licencia docente expiró. Mejora tu plan para desbloquear todos los mapas y seguir asignando actividades.
                </span>
              </div>
              <Link href="/subscription">
                <Button size="sm" className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shrink-0">
                  <Crown className="h-4 w-4 mr-1.5" /> Ver planes
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

        <div className="p-3.5 rounded-xl bg-indigo-950/35 border border-indigo-400/25 text-xs text-indigo-100/90 flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-indigo-300 shrink-0" />
          <span>
            Estos son los <strong>Mapas Oficiales completos</strong> (no se modifican). Para ocultar temas o marcar metas solo para un grupo, abre el mapa y pulsa <strong>«Personalizar para grupo»</strong> o entra a la pestaña <strong>Personalizar Mapa</strong> dentro del grupo.
          </span>
        </div>

        {catsLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
          </div>
        ) : !isUnlimited && unlockedCategories.length > 0 && lockedCategories.length > 0 ? (
          <div className="space-y-8">
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  Tus mapas disponibles
                  <Badge className="bg-emerald-500/20 text-emerald-200 border-emerald-500/30 text-xs">
                    {unlockedCategories.length}
                  </Badge>
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {unlockedCategories.map((cat: any) => renderMapCard(cat, false))}
              </div>
            </section>

            <section className="space-y-3 pt-4 border-t border-white/10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Lock className="h-4 w-4 text-amber-400" />
                  Más mapas con Plan Pro ({lockedCategories.length})
                </h2>
                <Link href="/subscription">
                  <Button size="sm" variant="outline" className="border-amber-500/35 text-amber-300 hover:bg-amber-500/15 h-8 text-xs">
                    <Crown className="h-3.5 w-3.5 mr-1.5" /> Desbloquear todos
                  </Button>
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {lockedCategories.map((cat: any) => renderMapCard(cat, true))}
              </div>
            </section>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat: any) => renderMapCard(cat, false))}
          </div>
        )}
      </div>
    </div>
    </TooltipProvider>
  );
}
