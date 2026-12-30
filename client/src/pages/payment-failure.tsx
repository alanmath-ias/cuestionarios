import { Button } from "@/components/ui/button";
import { AlertTriangle, Clock } from "lucide-react";
import { useLocation } from "wouter";

export default function PaymentFailurePage() {
    const [, setLocation] = useLocation();
    const params = new URLSearchParams(window.location.search);
    const urlStatus = (params.get("status") || params.get("collection_status") || "").toLowerCase();
    const isPending = urlStatus === "pending" || urlStatus === "in_process";

    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
            <div className={`max-w-md w-full bg-slate-900 rounded-2xl p-8 text-center shadow-2xl border ${isPending ? "border-amber-500/30 shadow-amber-900/20" : "border-red-500/20 shadow-red-900/20"}`}>
                <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${isPending ? "bg-amber-500/10" : "bg-red-500/10"}`}>
                    {isPending ? (
                        <Clock className="w-10 h-10 text-amber-400" />
                    ) : (
                        <AlertTriangle className="w-10 h-10 text-red-500" />
                    )}
                </div>
                <h1 className="text-3xl font-bold text-white mb-2">
                    {isPending ? "Pago en Validación" : "Pago No Completado"}
                </h1>
                <p className="text-slate-400 mb-8">
                    {isPending
                        ? "Tu pago está siendo procesado (por ejemplo, en efectivo o transferencia bancaria). Apenas Mercado Pago lo confirme, activaremos tu plan Premium automáticamente."
                        : "Hubo un problema procesando tu pago o fue cancelado. Si crees que es un error o se descontó dinero, contáctanos."}
                </p>
                <div className="space-y-3">
                    {!isPending && (
                        <Button
                            className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-6"
                            onClick={() => setLocation("/subscription")}
                        >
                            Intentar de Nuevo
                        </Button>
                    )}
                    <Button
                        variant={isPending ? "default" : "ghost"}
                        className={isPending ? "w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-6" : "w-full text-slate-400 hover:text-white"}
                        onClick={() => setLocation("/dashboard")}
                    >
                        Volver al Dashboard
                    </Button>
                </div>
            </div>
        </div>
    );
}
