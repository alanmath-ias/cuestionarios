import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Map, Flame, Sparkles, ArrowRight, X, MessageCircle, Award, Layers, RotateCcw } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { User } from "@/types/types";

interface OnboardingTourProps {
    isOpen: boolean;
    user: User;
    onComplete: () => void;
}

export function OnboardingTour({ isOpen, user, onComplete }: OnboardingTourProps) {
    const [step, setStep] = useState(0);
    const queryClient = useQueryClient();

    const updateTourStatusMutation = useMutation({
        mutationFn: async () => {
            await apiRequest('PATCH', '/api/user', { tourStatus: { onboarding: true } });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['/api/user'] });
            queryClient.invalidateQueries({ queryKey: ['current-user'] });
            queryClient.invalidateQueries({ queryKey: ['authenticated-user'] });

            // Persist to localStorage to prevent immediate reappearance
            localStorage.setItem(`onboardingTour_${user.id}`, 'true');

            onComplete();
        }
    });

    const handleNext = () => {
        if (step < slides.length - 1) {
            setStep(step + 1);
        } else {
            updateTourStatusMutation.mutate();
        }
    };

    const handleSkip = () => {
        if (!updateTourStatusMutation.isPending) {
            updateTourStatusMutation.mutate();
        }
    };

    const slides = [
        {
            icon: <Map className="w-10 h-10 text-cyan-400" />,
            title: "Super Mapas Interactivos",
            description: "Sigue una ruta visual paso a paso diseñada por materia y grado:",
            content: (
                <div className="space-y-3 mt-4">
                    {[
                        { icon: <Check className="w-3.5 h-3.5 text-cyan-400" />, text: "Avanza tema por tema con progreso en vivo" },
                        { icon: <Layers className="w-3.5 h-3.5 text-purple-400" />, text: "Arma parciales o simulacros combinando varios nodos" },
                        { icon: <Award className="w-3.5 h-3.5 text-amber-400" />, text: "Obtén certificados verificables con QR al completar un mapa" },
                    ].map((item, i) => (
                        <div key={i} className="flex items-center gap-3 bg-white/5 p-3 rounded-xl border border-white/5">
                            <div className="bg-slate-800 p-1.5 rounded-lg shrink-0">
                                {item.icon}
                            </div>
                            <span className="text-sm text-slate-200">{item.text}</span>
                        </div>
                    ))}
                </div>
            )
        },
        {
            icon: <Flame className="w-10 h-10 text-orange-400" />,
            title: "Práctica Inteligente",
            description: "Herramientas diseñadas para que no olvides lo que aprendes:",
            content: (
                <div className="space-y-3 mt-4">
                    {[
                        { icon: <RotateCcw className="w-3.5 h-3.5 text-rose-400" />, text: "Cuaderno de Errores: practica tus fallos hasta graduarlos" },
                        { icon: <Flame className="w-3.5 h-3.5 text-orange-400" />, text: "Racha Global diaria con protectores e hitos de créditos" },
                        { icon: <Check className="w-3.5 h-3.5 text-emerald-400" />, text: "Repasito Diario de 5 minutos mezclado según tu historial" },
                    ].map((item, i) => (
                        <div key={i} className="flex items-center gap-3 bg-white/5 p-3 rounded-xl border border-white/5">
                            <div className="bg-slate-800 p-1.5 rounded-lg shrink-0">
                                {item.icon}
                            </div>
                            <span className="text-sm text-slate-200">{item.text}</span>
                        </div>
                    ))}
                </div>
            )
        },
        {
            icon: <Sparkles className="w-10 h-10 text-purple-400" />,
            title: "Tutor IA + Profesores Reales",
            description: "Nunca te quedes atascado en un ejercicio:",
            content: (
                <div className="space-y-3 mt-4">
                    <div className="p-4 bg-purple-950/30 border border-purple-500/20 rounded-xl space-y-2">
                        <div className="flex items-center gap-2 text-purple-300 font-semibold text-sm">
                            <Sparkles className="w-4 h-4" />
                            Explicaciones y Tutor IA en vivo
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                            En cada error ves el procedimiento paso a paso y puedes hacerle preguntas de seguimiento al Tutor IA, además de usar pistas y Cuestionarios Mágicos.
                        </p>
                    </div>
                    <div className="p-4 bg-emerald-950/30 border border-emerald-500/20 rounded-xl space-y-2">
                        <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
                            <MessageCircle className="w-4 h-4" />
                            Clases personalizadas
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                            Si necesitas refuerzo humano, usa el botón flotante de <strong>WhatsApp (↘)</strong> en cualquier momento.
                        </p>
                    </div>
                </div>
            )
        }
    ];

    return (
        <Dialog open={isOpen} onOpenChange={(open) => { if (!open) handleSkip(); }}>
            <DialogContent className="sm:max-w-md bg-slate-950/95 backdrop-blur-xl border-white/10 text-white p-0 gap-0 overflow-hidden shadow-2xl shadow-blue-900/20 [&>button]:hidden">
                <div className="absolute top-0 w-full h-1 bg-slate-800">
                    <motion.div
                        className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                        initial={{ width: "0%" }}
                        animate={{ width: `${((step + 1) / slides.length) * 100}%` }}
                        transition={{ duration: 0.3 }}
                    />
                </div>

                <button
                    type="button"
                    onClick={handleSkip}
                    disabled={updateTourStatusMutation.isPending}
                    aria-label="Omitir tour"
                    className="absolute top-3.5 right-3.5 z-10 p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                    <X className="w-4 h-4" />
                </button>

                <div className="p-6 pt-8">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={step}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.2 }}
                            className="min-h-[270px] flex flex-col"
                        >
                            <div className="flex items-center gap-4 mb-4 pr-6">
                                <div className="p-3 bg-slate-900 rounded-xl border border-white/10 shadow-lg shrink-0">
                                    {slides[step].icon}
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-white leading-tight">{slides[step].title}</h2>
                                    <p className="text-xs text-slate-400">Paso {step + 1} de {slides.length}</p>
                                </div>
                            </div>

                            <p className="text-slate-300 text-sm">{slides[step].description}</p>

                            <div className="flex-1">
                                {slides[step].content}
                            </div>
                        </motion.div>
                    </AnimatePresence>
                </div>

                <div className="p-4 bg-slate-900 border-t border-white/5 flex justify-between items-center gap-3">
                    <div className="flex items-center gap-3">
                        <div className="flex gap-1">
                            {slides.map((_, i) => (
                                <div
                                    key={i}
                                    className={`h-2 rounded-full transition-all duration-300 ${i === step ? 'bg-blue-500 w-5' : 'bg-slate-700 w-2'}`}
                                />
                            ))}
                        </div>
                        {step < slides.length - 1 && (
                            <button
                                type="button"
                                onClick={handleSkip}
                                disabled={updateTourStatusMutation.isPending}
                                className="text-xs text-slate-400 hover:text-white transition-colors"
                            >
                                Omitir
                            </button>
                        )}
                    </div>

                    <Button
                        onClick={handleNext}
                        className="bg-white text-slate-950 hover:bg-slate-200 font-bold transition-all"
                        disabled={updateTourStatusMutation.isPending}
                    >
                        {updateTourStatusMutation.isPending ? (
                            <span className="animate-pulse">Guardando...</span>
                        ) : (
                            <>
                                {step === slides.length - 1 ? "¡Comenzar!" : "Siguiente"}
                                <ArrowRight className="w-4 h-4 ml-2" />
                            </>
                        )}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
