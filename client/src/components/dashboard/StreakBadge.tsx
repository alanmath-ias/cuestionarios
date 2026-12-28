import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Flame, Shield, Trophy, CheckCircle2, Loader2, Coins, AlertTriangle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export interface GlobalStreakResponse {
  current: number;
  longest: number;
  lastActivityDate: string | null;
  freezes: number;
  rewardedMilestones: number[];
  freezeUsedOnDate: string | null;
  isActiveToday: boolean;
  isAtRisk: boolean;
  nextMilestone: { days: number; reward: number } | null;
  freezeCost: number;
  maxFreezes: number;
}

const MILESTONES = [
  { days: 3, reward: 3 },
  { days: 7, reward: 8 },
  { days: 14, reward: 15 },
  { days: 30, reward: 30 },
];

interface StreakBadgeProps {
  targetUserId?: number | string | null;
  credits?: number;
  readOnly?: boolean;
  className?: string;
}

export function StreakBadge({
  targetUserId,
  credits = 0,
  readOnly = false,
  className,
}: StreakBadgeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isBuying, setIsBuying] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const queryUrl = targetUserId
    ? `/api/user/streak?user_id=${targetUserId}`
    : "/api/user/streak";

  const { data: streak } = useQuery<GlobalStreakResponse>({
    queryKey: ["/api/user/streak", targetUserId || "self"],
    queryFn: async () => {
      const res = await fetch(queryUrl, { credentials: "include" });
      if (!res.ok) throw new Error("No se pudo cargar la racha");
      return res.json();
    },
    staleTime: 1000 * 60,
  });

  const current = streak?.current ?? 0;
  const freezes = streak?.freezes ?? 0;
  const maxFreezes = streak?.maxFreezes ?? 2;
  const freezeCost = streak?.freezeCost ?? 15;

  const handleBuyFreeze = async () => {
    setIsBuying(true);
    try {
      const res = await apiRequest("POST", "/api/user/streak/buy-freeze");
      const data = await res.json();
      toast({
        title: "🛡️ ¡Protector adquirido!",
        description: `Ahora tienes ${data.freezes}/${maxFreezes} protector(es) activo(s).`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user/streak"] });
      queryClient.invalidateQueries({ queryKey: ["current-user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    } catch (err: any) {
      let message = "No se pudo comprar el Protector de Racha.";
      if (err?.message) {
        try {
          const jsonPart = err.message.split(": ").slice(1).join(": ");
          if (jsonPart) {
            const parsed = JSON.parse(jsonPart);
            message = parsed.message || message;
          } else {
            message = err.message;
          }
        } catch {
          message = err.message;
        }
      }
      toast({
        title: "No disponible",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsBuying(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={cn(
          "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold border transition-all cursor-pointer",
          current > 0
            ? streak?.isActiveToday
              ? "bg-orange-500/15 border-orange-400/45 text-orange-300 hover:bg-orange-500/25 shadow-[0_0_12px_rgba(249,115,22,0.2)]"
              : "bg-amber-500/10 border-amber-400/35 text-amber-300 hover:bg-amber-500/20"
            : "bg-slate-900/80 border-white/10 text-slate-400 hover:text-orange-300 hover:border-orange-400/30",
          className
        )}
        title="Ver racha global diaria"
      >
        <Flame className={cn("w-4 h-4", current > 0 ? "text-orange-400 fill-orange-400/40" : "text-slate-500")} />
        <span>{current} {current === 1 ? "día" : "días"}</span>
        {freezes > 0 && (
          <span className="inline-flex items-center gap-0.5 ml-0.5 pl-1.5 border-l border-white/15 text-cyan-300 text-xs">
            <Shield className="w-3 h-3 fill-cyan-400/30" />
            {freezes}
          </span>
        )}
      </button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[440px] bg-slate-950 border border-orange-500/30 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-extrabold">
              <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-400/35 flex items-center justify-center">
                <Flame className="w-5 h-5 text-orange-400 fill-orange-400/40" />
              </div>
              {readOnly ? "Racha Diaria del Estudiante" : "Tu Racha Global Diaria"}
            </DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">
              Cualquier cuestionario, Repasito Diario, Entrenamiento o Duelo completado suma a tu racha.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Main counters */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-gradient-to-b from-orange-500/15 to-slate-900 border border-orange-400/30 p-4 text-center">
                <div className="text-3xl font-black text-orange-300">{current}</div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
                  Racha actual
                </div>
              </div>
              <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-4 text-center">
                <div className="flex items-center justify-center gap-1 text-3xl font-black text-amber-300">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  {streak?.longest ?? 0}
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
                  Mejor racha
                </div>
              </div>
            </div>

            {/* Today status banner */}
            {streak?.isActiveToday ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-3.5 py-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>¡Excelente! Hoy ya sumaste actividad a tu racha.</span>
              </div>
            ) : streak?.isAtRisk ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-200 bg-cyan-500/10 border border-cyan-400/30 rounded-xl px-3.5 py-2.5">
                <Shield className="w-4 h-4 shrink-0 text-cyan-300" />
                <span>¡Aún puedes salvar la racha! Al practicar hoy se consumirá 1 Protector automáticamente.</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-200 bg-amber-500/10 border border-amber-400/25 rounded-xl px-3.5 py-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>Completa una actividad hoy para sumar un día más.</span>
              </div>
            )}

            {/* Milestones */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Recompensas por constancia
              </div>
              <div className="grid grid-cols-4 gap-2">
                {MILESTONES.map((m) => {
                  const achieved = current >= m.days || (streak?.rewardedMilestones || []).includes(m.days);
                  return (
                    <div
                      key={m.days}
                      className={cn(
                        "rounded-xl border p-2 text-center transition-colors",
                        achieved
                          ? "bg-amber-500/15 border-amber-400/40 text-amber-200"
                          : "bg-slate-900/60 border-white/10 text-slate-400"
                      )}
                    >
                      <div className="text-sm font-black">{m.days}d</div>
                      <div className="text-[10px] font-bold text-yellow-400">+{m.reward} cr.</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Streak Freeze */}
            <div className="rounded-2xl bg-slate-900/80 border border-cyan-500/25 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-cyan-400 fill-cyan-400/20 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-white">Protector de Racha</div>
                    <div className="text-[11px] text-slate-400">
                      Si faltas 1 día, protege tu racha automáticamente.
                    </div>
                  </div>
                </div>
                <span className="text-xs font-black px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 shrink-0">
                  {freezes}/{maxFreezes}
                </span>
              </div>

              {!readOnly && (
                <Button
                  type="button"
                  disabled={isBuying || freezes >= maxFreezes || credits < freezeCost}
                  onClick={handleBuyFreeze}
                  className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs"
                >
                  {isBuying ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                      Comprando...
                    </>
                  ) : freezes >= maxFreezes ? (
                    "Tienes el máximo de protectores"
                  ) : (
                    <>
                      <Coins className="w-3.5 h-3.5 mr-2" />
                      Comprar Protector ({freezeCost} créditos)
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
