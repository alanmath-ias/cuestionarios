import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Map, ArrowLeft, Eye, CheckCircle2, Lock, Loader2, Sparkles } from "lucide-react";

export default function TeacherMapsExplorer() {
  const { data: categories = [], isLoading: catsLoading } = useQuery<any[]>({
    queryKey: ["/api/categories"],
  });

  const { data: dashData } = useQuery<any>({
    queryKey: ["/api/teacher/dashboard"],
  });

  const profile = dashData?.profile;
  const allowedIds: number[] | null = profile?.effectiveAllowedCategoryIds || null;
  const maxCats: number | null = profile?.effectiveMaxCategories ?? null;
  const usedCatIds: number[] = profile?.usedCategoryIds || [];

  const isAssignable = (catId: number) => {
    if (!profile) return true; // admin or loading
    if (allowedIds && !allowedIds.includes(catId)) return false;
    if (usedCatIds.includes(catId)) return true;
    if (maxCats !== null && usedCatIds.length >= maxCats) return false;
    return true;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/teacher">
              <Button variant="ghost" size="icon" className="text-slate-400 hover:text-white">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white flex items-center gap-2">
                <Map className="h-7 w-7 text-emerald-400" />
                Explorar Súper Mapas
              </h1>
              <p className="text-sm text-slate-400">
                Puedes explorar libremente todos los mapas curriculares.
                {maxCats !== null && ` Tu plan permite asignar hasta ${maxCats} materia(s) a tus grupos (${usedCatIds.length} en uso).`}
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

        <div className="p-3.5 rounded-xl bg-indigo-950/35 border border-indigo-400/25 text-xs text-indigo-100/90 flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-indigo-300 shrink-0" />
          <span>
            Al entrar a cualquier <strong>Súper Mapa</strong> o <strong>Mapa por Grado</strong> puedes ver todos los cuestionarios en <strong>Modo Espectador Docente</strong> o pulsar <strong>«Preparar Clase (IA)»</strong> para elegir nodos completos o temas específicos.
          </span>
        </div>

        {catsLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat: any) => {
              const inUse = usedCatIds.includes(cat.id);
              const assignable = isAssignable(cat.id);
              return (
                <Card key={cat.id} className="bg-slate-900/70 border-white/10 hover:border-emerald-500/40 transition flex flex-col justify-between">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-lg text-white">{cat.name}</CardTitle>
                      {inUse ? (
                        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 shrink-0">
                          <CheckCircle2 className="h-3 w-3 mr-1" /> En uso
                        </Badge>
                      ) : assignable ? (
                        <Badge className="bg-cyan-500/15 text-cyan-300 border-cyan-500/30 shrink-0">
                          Asignable
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-amber-500/30 text-amber-300 shrink-0">
                          <Lock className="h-3 w-3 mr-1" /> Solo vista
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-xs text-slate-400 line-clamp-3">{cat.description}</p>
                    <Link href={`/category/${cat.id}?view=roadmap`}>
                      <Button variant="outline" className="w-full border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10">
                        <Eye className="h-4 w-4 mr-2" /> Explorar mapa
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
