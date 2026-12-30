import { useEffect, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Users, GraduationCap, Building2, CheckCircle2, AlertCircle } from "lucide-react";

export default function JoinClassroomPage() {
  const [, params] = useRoute("/join/:code");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const code = (params?.code || "").toUpperCase();
  const [joinedMsg, setJoinedMsg] = useState<string | null>(null);

  const { data: user, isLoading: userLoading } = useQuery<any>({
    queryKey: ["/api/user"],
    retry: false,
  });

  const { data: info, isLoading, error } = useQuery<any>({
    queryKey: [`/api/public/join/${code}`],
    enabled: !!code,
    retry: false,
  });

  useEffect(() => {
    if (code) {
      localStorage.setItem("pendingJoinCode", code);
    }
  }, [code]);

  const joinMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/student/join-classroom", { code });
      return res.json();
    },
    onSuccess: (data: any) => {
      localStorage.removeItem("pendingJoinCode");
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student/classrooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/categories"] });
      const msg =
        data?.status === "pending"
          ? "Solicitud enviada. Tu profesor debe aprobarte para entrar al grupo."
          : `¡Ya haces parte de ${data?.classroomName || data?.classroom?.name || info?.classroomName || "la clase"}!`;
      setJoinedMsg(msg);
      toast({ title: "Grupo vinculado", description: msg });
      setTimeout(() => setLocation("/dashboard"), 1800);
    },
    onError: (err: any) => {
      toast({
        title: "No se pudo unir",
        description: err?.message || "Verifica el código o contacta a tu profesor.",
        variant: "destructive",
      });
    },
  });

  if (isLoading || userLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-slate-900 border-white/10 shadow-2xl">
        <CardHeader className="text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center mb-3">
            <Users className="h-7 w-7 text-blue-400" />
          </div>
          <CardTitle className="text-2xl font-black">Unirse a una clase</CardTitle>
          <CardDescription className="text-slate-400">
            Código: <span className="font-mono text-blue-300 font-bold">{code}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error || !info?.classroomId || !info.joinEnabled ? (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-center space-y-2">
              <AlertCircle className="h-8 w-8 text-red-400 mx-auto" />
              <p className="text-sm text-red-200">
                {info?.message || (!info?.joinEnabled && info?.classroomId
                  ? "Este código de clase se encuentra deshabilitado por el profesor."
                  : "Este código de clase no es válido, está archivado o deshabilitado.")}
              </p>
              <Button variant="outline" onClick={() => setLocation("/")} className="border-white/10 mt-2">
                Volver al inicio
              </Button>
            </div>
          ) : joinedMsg ? (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 text-center space-y-2">
              <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
              <p className="text-emerald-200 font-semibold">{joinedMsg}</p>
              <p className="text-xs text-slate-400">Redirigiendo a tu panel...</p>
            </div>
          ) : (
            <>
              <div className="bg-slate-950/70 border border-white/10 rounded-xl p-4 space-y-2">
                <div className="text-lg font-bold text-white">{info.classroomName}</div>
                {info.description && <p className="text-xs text-slate-400">{info.description}</p>}
                {info.grade && <Badge variant="outline" className="border-white/15 text-slate-300">Grado {info.grade}</Badge>}
                <div className="text-sm text-slate-300 flex items-center gap-2 pt-1">
                  <GraduationCap className="h-4 w-4 text-cyan-400" />
                  <span>Profesor: <strong>{info.teacherName}</strong></span>
                </div>
                {info.schoolName && (
                  <div className="text-sm text-slate-300 flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-indigo-400" />
                    <span>{info.schoolName}</span>
                  </div>
                )}
                {Array.isArray(info.defaultCategories) && info.defaultCategories.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {info.defaultCategories.map((cat: any) => (
                      <Badge key={cat.id} variant="outline" className="border-blue-500/30 text-blue-300 text-[10px]">
                        {cat.name}
                      </Badge>
                    ))}
                  </div>
                )}
                {info.full && (
                  <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg p-2 mt-1">
                    Este grupo alcanzó el cupo máximo de estudiantes del plan del profesor. Contacta a tu docente.
                  </p>
                )}
                {info.requiresApproval && (
                  <p className="text-xs text-amber-300 pt-1">
                    Este grupo requiere aprobación del profesor antes de activar tu ingreso.
                  </p>
                )}
              </div>

              {!user ? (
                <div className="space-y-2">
                  <Button
                    className="w-full bg-blue-600 hover:bg-blue-500"
                    disabled={!!info.full}
                    onClick={() => setLocation(`/auth?mode=register&join=${code}`)}
                  >
                    Crear cuenta y unirme
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full border-white/10 text-slate-200"
                    disabled={!!info.full}
                    onClick={() => setLocation(`/auth?mode=login&join=${code}`)}
                  >
                    Ya tengo cuenta (iniciar sesión)
                  </Button>
                </div>
              ) : (
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-500"
                  disabled={joinMutation.isPending || !!info.full}
                  onClick={() => joinMutation.mutate()}
                >
                  {joinMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Confirmar ingreso al grupo
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
