import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, Zap, Star, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { hasActiveSubscription } from "@shared/subscription-utils";

export default function SubscriptionPage() {
    const [, setLocation] = useLocation();
    const { toast } = useToast();
    const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

    const { data: user, isLoading: isUserLoading } = useQuery<any>({
        queryKey: ["/api/me"],
    });

    const createPreferenceMutation = useMutation({
        mutationFn: async (plan: { name: string }) => {
            const res = await apiRequest("POST", "/api/create-preference", {
                planName: plan.name,
            });
            return res.json();
        },
        onSuccess: (data) => {
            const targetUrl =
                data?.checkoutUrl ||
                data?.init_point ||
                data?.sandbox_init_point ||
                (data?.id ? `https://www.mercadopago.com.co/checkout/v1/redirect?pref_id=${data.id}` : null);
            if (targetUrl) {
                window.location.href = targetUrl;
            } else {
                setLoadingPlan(null);
                toast({
                    title: "Error",
                    description: "No se recibió el enlace de pago. Inténtalo de nuevo.",
                    variant: "destructive",
                });
            }
        },
        onError: () => {
            setLoadingPlan(null);
            toast({
                title: "Error",
                description: "No se pudo iniciar el pago. Inténtalo de nuevo.",
                variant: "destructive",
            });
        },
    });

    const handleSubscribe = (planName: string) => {
        setLoadingPlan(planName);
        createPreferenceMutation.mutate({ name: planName });
    };

    if (isUserLoading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-400">Cargando información de suscripción...</p>
                </div>
            </div>
        );
    }

    if (user?.role === "teacher") {
        const tp = user?.teacherProfile;
        const usedStudents = tp?.usedStudents ?? 0;
        const maxStudents = tp?.effectiveMaxStudents ?? "∞";
        const usedClassrooms = tp?.usedClassrooms ?? 0;
        const maxClassrooms = tp?.effectiveMaxClassrooms ?? "∞";
        const maxCategories = tp?.effectiveMaxCategories ?? "∞";
        const isTrial = tp?.subscriptionStatus === "trial";
        const isSchool = Boolean(tp?.schoolId);

        return (
            <div className="min-h-screen bg-slate-950 py-16 px-4 flex items-center justify-center">
                <div className="max-w-lg w-full bg-slate-900 border border-cyan-500/40 rounded-2xl p-8 text-center shadow-2xl shadow-cyan-900/20 space-y-6">
                    <div className="w-16 h-16 bg-cyan-500/15 rounded-2xl flex items-center justify-center mx-auto border border-cyan-500/30">
                        <Zap className="w-8 h-8 text-cyan-400" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-black text-white mb-2">
                            {isSchool ? "Plan Institucional" : isTrial ? "Planes para Profesores" : "Licencia Docente"}
                        </h1>
                        <p className="text-slate-400 text-sm">
                            {isSchool
                                ? `Tu cuenta está cubierta por ${tp?.schoolName || "tu colegio"}.`
                                : isTrial
                                ? "Estás disfrutando tu prueba gratuita de 14 días. Amplía tu cupo de estudiantes, grupos o materias cuando lo necesites."
                                : "Gestiona o amplía los cupos de tu licencia docente directamente con nuestro equipo."}
                        </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-slate-950/70 rounded-xl p-3 border border-white/10">
                            <div className="text-lg font-black text-white">{usedStudents}/{maxStudents}</div>
                            <div className="text-[10px] text-slate-400 uppercase font-bold">Alumnos</div>
                        </div>
                        <div className="bg-slate-950/70 rounded-xl p-3 border border-white/10">
                            <div className="text-lg font-black text-white">{usedClassrooms}/{maxClassrooms}</div>
                            <div className="text-[10px] text-slate-400 uppercase font-bold">Grupos</div>
                        </div>
                        <div className="bg-slate-950/70 rounded-xl p-3 border border-white/10">
                            <div className="text-lg font-black text-white">{maxCategories}</div>
                            <div className="text-[10px] text-slate-400 uppercase font-bold">Materias</div>
                        </div>
                    </div>
                    <div className="space-y-3">
                        <a
                            href={`https://wa.me/573208056799?text=${encodeURIComponent(
                                `Hola, soy el profesor ${user?.name || user?.username} y quiero información para ampliar mi plan docente en AlanMath.`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="block"
                        >
                            <Button className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-6">
                                Cotizar / Ampliar por WhatsApp
                            </Button>
                        </a>
                        <Button
                            variant="outline"
                            className="w-full border-white/15 text-slate-200 hover:bg-white/5"
                            onClick={() => setLocation("/teacher")}
                        >
                            Volver al Panel Docente
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    const isEffectivePremium = Boolean(user?.effectivePremium ?? user?.isPremium ?? hasActiveSubscription(user));
    const sponsorNote =
        user?.premiumSource === "school"
            ? `Cubierto por tu colegio${user?.premiumSponsorName ? ` (${user.premiumSponsorName})` : ""}`
            : user?.premiumSource === "teacher"
            ? `Cubierto por tu profesor${user?.premiumSponsorName ? ` (${user.premiumSponsorName})` : ""}`
            : null;

    if (isEffectivePremium) {
        return (
            <div className="min-h-screen bg-slate-950 py-20 px-4 flex items-center justify-center">
                <div className="max-w-md w-full bg-slate-900 border border-purple-500/50 rounded-2xl p-8 text-center shadow-2xl shadow-purple-900/20">
                    <div className="w-20 h-20 bg-purple-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Zap className="w-10 h-10 text-yellow-400 fill-yellow-400" />
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-2">¡Eres Premium!</h1>
                    <p className="text-slate-400 mb-6">
                        {sponsorNote ? (
                            <>
                                <strong>{sponsorNote}</strong>. Disfrutas de acceso completo mientras permanezcas en el grupo activo.
                            </>
                        ) : (
                            <>
                                Tu suscripción <strong>{user.subscriptionPlan || 'Premium'}</strong> está activa
                                {user.subscriptionEndDate && !isNaN(new Date(user.subscriptionEndDate).getTime()) && new Date(user.subscriptionEndDate).getFullYear() > 2000
                                    ? ` hasta el ${new Date(user.subscriptionEndDate).toLocaleDateString()}`
                                    : ' con acceso continuo'}
                                .
                            </>
                        )}
                    </p>
                    <div className="space-y-4">
                        <div className="bg-slate-800/50 p-4 rounded-lg text-left">
                            <h3 className="font-bold text-white mb-2 flex items-center gap-2">
                                <Check className="w-4 h-4 text-green-500" /> Beneficios Activos
                            </h3>
                            <ul className="text-sm text-slate-400 space-y-1 ml-6 list-disc">
                                <li>Acceso ilimitado a cuestionarios</li>
                                <li>Explicaciones detalladas con IA</li>
                                <li>Soporte prioritario</li>
                            </ul>
                        </div>
                        <Button
                            className="w-full bg-slate-700 hover:bg-slate-600"
                            onClick={() => window.location.href = "/dashboard"}
                        >
                            Ir al Dashboard
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 py-20 px-4">
            <div className="max-w-5xl mx-auto">
                <div className="text-center mb-16">
                    <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent mb-4">
                        Mejora tu Aprendizaje
                    </h1>
                    <p className="text-slate-400 text-lg max-w-2xl mx-auto">
                        Desbloquea todo el potencial de AlanMath con nuestra suscripción premium. Acceso ilimitado a cuestionarios, explicaciones detalladas y seguimiento avanzado.
                    </p>
                </div>

                <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
                    {/* Free Plan */}
                    <Card className="bg-slate-900/50 border-slate-800 text-slate-200 relative overflow-hidden">
                        <CardHeader>
                            <CardTitle className="text-2xl font-bold text-white">Gratis</CardTitle>
                            <CardDescription className="text-slate-400">Para empezar a practicar</CardDescription>
                            <div className="mt-4">
                                <span className="text-4xl font-bold text-white">$0</span>
                                <span className="text-slate-500">/mes</span>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-3">
                                <li className="flex items-center gap-2">
                                    <Check className="w-5 h-5 text-green-500" />
                                    <span>Acceso limitado a cuestionarios</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-5 h-5 text-green-500" />
                                    <span>50 créditos de pistas iniciales</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-5 h-5 text-green-500" />
                                    <span>Explicaciones limitadas con IA</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-5 h-5 text-green-500" />
                                    <span>Seguimiento básico</span>
                                </li>
                            </ul>
                        </CardContent>
                        <CardFooter>
                            <Button variant="secondary" className="w-full bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-not-allowed opacity-100" disabled>
                                Plan Actual
                            </Button>
                        </CardFooter>
                    </Card>

                    {/* Premium Plan - Featured */}
                    <Card className="bg-slate-900 border-purple-500/50 text-slate-200 relative transform md:-translate-y-4 shadow-2xl shadow-purple-900/20">
                        <div className="absolute top-0 right-0 bg-purple-600 text-white text-xs font-bold px-3 py-1 rounded-bl-lg">
                            RECOMENDADO
                        </div>
                        <CardHeader>
                            <CardTitle className="text-2xl font-bold text-white flex items-center gap-2">
                                Premium <Zap className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                            </CardTitle>
                            <CardDescription className="text-purple-200/70">La mejor experiencia</CardDescription>
                            <div className="mt-4">
                                <span className="text-4xl font-bold text-white">$16.500</span>
                                <span className="text-slate-400"> COP/mes</span>
                                <p className="text-xs text-slate-500 mt-1">≈ $3.9 USD · pago único por 30 días</p>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-3">
                                <li className="flex items-center gap-2">
                                    <Check className="w-5 h-5 text-purple-400" />
                                    <span>Acceso ilimitado a todo</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-5 h-5 text-purple-400" />
                                    <span>Explicaciones detalladas e ilimitadas con IA</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-5 h-5 text-purple-400" />
                                    <span>120 créditos de pistas iniciales</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-5 h-5 text-purple-400" />
                                    <span>Soporte prioritario</span>
                                </li>
                            </ul>
                        </CardContent>
                        <CardFooter>
                            <Button
                                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-6"
                                onClick={() => handleSubscribe("Premium Mensual")}
                                disabled={loadingPlan !== null}
                            >
                                {loadingPlan === "Premium Mensual" ? (
                                    <div className="flex items-center gap-2">
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        Redirigiendo a pago...
                                    </div>
                                ) : "Suscribirse Ahora"}
                            </Button>
                        </CardFooter>
                    </Card>

                    {/* Annual Plan */}
                    <Card className="bg-slate-900/50 border-slate-800 text-slate-200">
                        <CardHeader>
                            <CardTitle className="text-2xl font-bold text-white">Anual</CardTitle>
                            <CardDescription className="text-slate-400">Ahorra 2 meses</CardDescription>
                            <div className="mt-4">
                                <span className="text-4xl font-bold text-white">$165.000</span>
                                <span className="text-slate-400"> COP/año</span>
                                <p className="text-xs text-slate-500 mt-1">≈ $39 USD · pago único por 12 meses</p>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-3">
                                <li className="flex items-center gap-2">
                                    <Check className="w-5 h-5 text-blue-500" />
                                    <span>Todos los beneficios Premium</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-5 h-5 text-blue-500" />
                                    <span>2 meses gratis</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-5 h-5 text-blue-500" />
                                    <span>Acceso anticipado a novedades</span>
                                </li>
                            </ul>
                        </CardContent>
                        <CardFooter>
                            <Button
                                variant="secondary"
                                className="w-full hover:bg-slate-800"
                                onClick={() => handleSubscribe("Premium Anual")}
                                disabled={loadingPlan !== null}
                            >
                                {loadingPlan === "Premium Anual" ? "Redirigiendo a pago..." : "Elegir Anual"}
                            </Button>
                        </CardFooter>
                    </Card>
                </div>

                <div className="mt-20 text-center">
                    <h2 className="text-2xl font-bold text-white mb-8">Preguntas Frecuentes</h2>
                    <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto text-left">
                        <div className="bg-slate-900/30 p-6 rounded-xl border border-white/5">
                            <h3 className="font-bold text-lg text-slate-200 mb-2">¿Se renueva automáticamente?</h3>
                            <p className="text-slate-400">No. Es un pago único sin débito automático, así que no tendrás cobros sorpresa. Al terminar el periodo pagado vuelves al plan gratuito salvo que decidas renovar.</p>
                        </div>
                        <div className="bg-slate-900/30 p-6 rounded-xl border border-white/5">
                            <h3 className="font-bold text-lg text-slate-200 mb-2">¿Qué métodos de pago aceptan?</h3>
                            <p className="text-slate-400">Aceptamos tarjetas de crédito, débito, PSE y efectivo a través de Mercado Pago, la plataforma más segura de Latam.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
