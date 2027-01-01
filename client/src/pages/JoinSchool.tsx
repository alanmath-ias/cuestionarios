import { useEffect, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Building2, CheckCircle2, AlertCircle } from "lucide-react";

export default function JoinSchoolPage() {
  const [, params] = useRoute("/join-school/:code");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const code = (params?.code || "").toUpperCase();
  const [done, setDone] = useState(false);

  const { data: user, isLoading: userLoading } = useQuery<any>({
    queryKey: ["/api/user"],
    retry: false,
  });

  const { data: info, isLoading, error } = useQuery<any>({
    queryKey: [`/api/public/join-school/${code}`],
    enabled: !!code,
    retry: false,
  });

  // Clear stale pending code if this invite is invalid, inactive, disabled, or full
  useEffect(() => {
    if (!code) return;
    if (isLoading) return;
    if (error || !info?.schoolId || !info.joinEnabled || !info.active || info.full) {
      if (localStorage.getItem("pendingSchoolJoinCode") === code) {
        localStorage.removeItem("pendingSchoolJoinCode");
      }
    }
  }, [code, isLoading, error, info]);

  const joinMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/teacher/join-school", { code });
      return res.json();
    },
    onSuccess: () => {
      localStorage.removeItem("pendingSchoolJoinCode");
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/dashboard"] });
      setDone(true);
      toast({ title: "¡Vinculado al colegio!", description: "Ya tienes acceso a tu panel docente." });
      setTimeout(() => setLocation("/teacher"), 1500);
    },
    onError: (err: any) => {
      toast({
        title: "No se pudo vincular",
        description: err?.message || "Verifica el código institucional.",
        variant: "destructive",
      });
    },
  });

  if (isLoading || userLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-slate-900 border-white/10 shadow-2xl">
        <CardHeader className="text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center mb-3">
            <Building2 className="h-7 w-7 text-indigo-400" />
          </div>
          <CardTitle className="text-2xl font-black">Invitación Docente</CardTitle>
          <CardDescription className="text-slate-400">
            Código institucional: <span className="font-mono text-indigo-300 font-bold">{code}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error || !info?.schoolId || !info.joinEnabled || !info.active ? (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-center space-y-2">
              <AlertCircle className="h-8 w-8 text-red-400 mx-auto" />
              <p className="text-sm text-red-200">
                {info?.message || (!info?.active && info?.schoolId
                  ? "La licencia de este colegio no se encuentra vigente."
                  : !info?.joinEnabled && info?.schoolId
                  ? "El enlace de vinculación docente está deshabilitado."
                  : "Este código de colegio no es válido o está deshabilitado.")}
              </p>
              <Button variant="outline" onClick={() => setLocation("/")} className="border-white/10 mt-2">
                Volver al inicio
              </Button>
            </div>
          ) : done ? (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 text-center space-y-2">
              <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
              <p className="text-emerald-200 font-semibold">¡Tu cuenta ahora es docente de {info.schoolName}!</p>
              <p className="text-xs text-slate-400">Redirigiendo a tu panel docente...</p>
            </div>
          ) : (
            <>
              <div className="bg-slate-950/70 border border-white/10 rounded-xl p-4 text-center space-y-2">
                <div className="text-xl font-bold text-white">{info.schoolName}</div>
                <p className="text-xs text-slate-400">
                  Únete como profesor para crear grupos y gestionar tus estudiantes con acceso institucional.
                </p>
                {info.full && (
                  <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg p-2">
                    Este colegio alcanzó su cupo máximo de profesores. Contacta al coordinador o administrador.
                  </p>
                )}
              </div>

              {!user ? (
                <div className="space-y-2">
                  <Button
                    className="w-full bg-indigo-600 hover:bg-indigo-500"
                    disabled={!!info.full}
                    onClick={() => {
                      localStorage.setItem("pendingSchoolJoinCode", code);
                      setLocation(`/auth?mode=register&school=${code}`);
                    }}
                  >
                    Registrarme como docente
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full border-white/10 text-slate-200"
                    disabled={!!info.full}
                    onClick={() => {
                      localStorage.setItem("pendingSchoolJoinCode", code);
                      setLocation(`/auth?mode=login&school=${code}`);
                    }}
                  >
                    Ya tengo cuenta (vincularme)
                  </Button>
                </div>
              ) : (
                <Button
                  className="w-full bg-indigo-600 hover:bg-indigo-500"
                  disabled={joinMutation.isPending || !!info.full}
                  onClick={() => joinMutation.mutate()}
                >
                  {joinMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Vincularme a {info.schoolName}
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
