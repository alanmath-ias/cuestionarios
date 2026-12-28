import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, X, BookOpen, CheckCircle2, HelpCircle, XCircle, Sparkles, Send, MessageCircle } from 'lucide-react';
import { AIMarkdown } from '@/components/ui/ai-markdown';
import { ContentRenderer } from '@/components/ContentRenderer';

interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

interface ExplanationModalProps {
    questionId: number;
    question: string;
    correctAnswer: string;
    quizTitle: string;
    imageUrl?: string | null;
    studentAnswer?: string | null;
    isCorrect?: boolean;
    onClose: () => void;
}

const MAX_FOLLOWUP_TURNS = 3;

export function ExplanationModal({
    questionId,
    question,
    correctAnswer,
    quizTitle,
    imageUrl,
    studentAnswer,
    isCorrect,
    onClose,
}: ExplanationModalProps) {
    const [explanation, setExplanation] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [chatInput, setChatInput] = useState('');
    const [isSendingFollowup, setIsSendingFollowup] = useState(false);
    const [chatError, setChatError] = useState<string | null>(null);
    const threadEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
            controller.abort();
            setError('Tiempo de espera agotado. Por favor intenta nuevamente.');
            setLoading(false);
        }, 20000);

        const fetchExplanation = async () => {
            try {
                const response = await fetch('/api/explain-answer', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        questionId,
                        question,
                        correctAnswer,
                        quizTitle,
                    }),
                    signal: controller.signal,
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
                }

                const data = await response.json();
                clearTimeout(timeoutId);

                if (!data.content) {
                    throw new Error('La API no devolvió contenido');
                }

                setExplanation(data.content);
                setLoading(false);
            } catch (err) {
                clearTimeout(timeoutId);
                setError(err instanceof Error ? err.message : 'Error al generar la explicación');
                setLoading(false);
            }
        };

        fetchExplanation();

        return () => {
            controller.abort();
            clearTimeout(timeoutId);
        };
    }, [questionId, question, correctAnswer, quizTitle]);

    useEffect(() => {
        if (chatMessages.length > 0 || isSendingFollowup) {
            threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }
    }, [chatMessages, isSendingFollowup]);

    const userTurnsUsed = chatMessages.filter((m) => m.role === 'user').length;
    const turnsRemaining = MAX_FOLLOWUP_TURNS - userTurnsUsed;

    const handleSendFollowup = async (rawMessage?: string) => {
        const messageText = (rawMessage ?? chatInput).trim();
        if (!messageText || isSendingFollowup || turnsRemaining <= 0) return;

        setChatError(null);
        setIsSendingFollowup(true);
        if (!rawMessage) setChatInput('');

        const prevHistory = chatMessages;
        const optimisticMessages: ChatMessage[] = [...prevHistory, { role: 'user', content: messageText }];
        setChatMessages(optimisticMessages);

        try {
            const response = await fetch('/api/tutor/followup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    question,
                    correctAnswer,
                    studentAnswer: studentAnswer ?? null,
                    isCorrect: Boolean(isCorrect),
                    baseExplanation: explanation,
                    quizTitle,
                    history: prevHistory,
                    userMessage: messageText,
                }),
            });

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.message || 'No se pudo obtener respuesta del Tutor IA.');
            }

            const data = await response.json();
            if (!data.reply) {
                throw new Error('La IA no devolvió respuesta.');
            }

            setChatMessages([...optimisticMessages, { role: 'assistant', content: data.reply }]);
        } catch (err) {
            setChatMessages(prevHistory);
            setChatError(err instanceof Error ? err.message : 'Error al consultar al Tutor IA.');
        } finally {
            setIsSendingFollowup(false);
        }
    };

    const quickPrompts = [
        ...(!isCorrect && studentAnswer
            ? ['¿Por qué falló mi respuesta?']
            : []),
        'Explícamelo más fácil',
        'Dame otro ejemplo parecido',
    ];

    return (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <Card className="w-full max-w-3xl mx-auto bg-slate-900 border-white/10 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
                <CardHeader className="relative border-b border-white/5 pb-4 shrink-0">
                    <CardTitle className="text-xl font-semibold text-white flex items-center gap-2 pr-10">
                        <BookOpen className="h-5 w-5 text-blue-400 shrink-0" />
                        <span className="truncate">
                            Explicación: <span className="text-slate-200 font-normal ml-1">{quizTitle}</span>
                        </span>
                    </CardTitle>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        className="absolute right-4 top-4 text-slate-400 hover:text-white hover:bg-white/10 rounded-full"
                    >
                        <X className="h-5 w-5" />
                    </Button>
                </CardHeader>

                <CardContent className="flex-1 min-h-0 p-0 relative overflow-hidden flex flex-col">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                            <Loader2 className="h-10 w-10 animate-spin text-blue-500 mb-4" />
                            <p>Generando explicación detallada...</p>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center py-12 px-6 text-center space-y-4">
                            <div className="bg-red-500/10 p-4 rounded-full">
                                <X className="h-8 w-8 text-red-500" />
                            </div>
                            <p className="text-red-400">{error}</p>
                            <Button
                                onClick={() => window.location.reload()}
                                variant="outline"
                                className="border-slate-700 text-slate-200 hover:bg-slate-800"
                            >
                                Reintentar
                            </Button>
                        </div>
                    ) : (
                        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                            <div className="space-y-6 pb-6">
                                <div className="p-5 bg-slate-800/50 rounded-xl border border-white/5">
                                    <h4 className="font-medium text-blue-400 mb-3 flex items-center gap-2">
                                        <HelpCircle className="h-4 w-4" />
                                        Pregunta
                                    </h4>
                                    <div className="text-white text-lg leading-relaxed">
                                        <ContentRenderer content={question} />
                                    </div>
                                    {imageUrl && (
                                        <div className="mt-4 flex justify-center">
                                            <img
                                                src={imageUrl}
                                                alt="Imagen de la pregunta"
                                                className="max-w-full h-auto max-h-72 rounded-xl shadow-lg border border-white/15 bg-slate-950/60"
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className={`grid grid-cols-1 gap-4 ${!isCorrect && studentAnswer ? 'sm:grid-cols-2' : ''}`}>
                                    {!isCorrect && studentAnswer && (
                                        <div className="p-5 bg-red-500/10 rounded-xl border border-red-500/25">
                                            <h4 className="font-medium text-red-400 mb-3 flex items-center gap-2">
                                                <XCircle className="h-4 w-4" />
                                                Tu respuesta
                                            </h4>
                                            <div className="text-slate-100 text-base font-medium">
                                                <ContentRenderer content={studentAnswer} />
                                            </div>
                                        </div>
                                    )}

                                    <div className="p-5 bg-green-500/10 rounded-xl border border-green-500/20">
                                        <h4 className="font-medium text-green-400 mb-3 flex items-center gap-2">
                                            <CheckCircle2 className="h-4 w-4" />
                                            Respuesta Correcta
                                        </h4>
                                        <div className="text-white text-lg font-medium">
                                            <ContentRenderer content={correctAnswer} />
                                        </div>
                                    </div>
                                </div>

                                <div className="relative">
                                    <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-blue-500/20"></div>
                                    <div className="pl-10 py-2">
                                        <h4 className="font-medium text-white text-lg mb-4">Solución paso a paso</h4>
                                        <div className="text-white space-y-4 leading-relaxed explanation-content">
                                            {explanation && <AIMarkdown content={explanation} className="text-white prose-invert" />}
                                        </div>
                                    </div>
                                </div>

                                {/* Tutor IA AlanMath - Mini-chat contextual */}
                                <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-b from-indigo-950/35 to-slate-900/70 p-4 sm:p-5 space-y-4">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
                                                <Sparkles className="w-4 h-4 text-indigo-300" />
                                            </div>
                                            <div>
                                                <h4 className="text-sm font-bold text-white leading-tight">Tutor IA AlanMath</h4>
                                                <p className="text-[11px] text-slate-400">
                                                    Pregunta dudas puntuales sobre este ejercicio
                                                </p>
                                            </div>
                                        </div>
                                        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/25 text-indigo-200 whitespace-nowrap">
                                            {turnsRemaining}/{MAX_FOLLOWUP_TURNS} restantes
                                        </span>
                                    </div>

                                    {turnsRemaining > 0 && (
                                        <div className="flex flex-wrap gap-2">
                                            {quickPrompts.map((promptText) => (
                                                <button
                                                    key={promptText}
                                                    type="button"
                                                    disabled={isSendingFollowup}
                                                    onClick={() => handleSendFollowup(promptText)}
                                                    className="text-xs font-medium px-3 py-1.5 rounded-full bg-slate-800/90 hover:bg-indigo-600/30 border border-white/10 hover:border-indigo-400/40 text-slate-200 hover:text-white transition-colors disabled:opacity-50"
                                                >
                                                    {promptText}
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {chatMessages.length > 0 && (
                                        <div className="space-y-3 pt-1">
                                            {chatMessages.map((msg, idx) => (
                                                <div
                                                    key={idx}
                                                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                                >
                                                    <div
                                                        className={
                                                            msg.role === 'user'
                                                                ? 'max-w-[85%] rounded-2xl rounded-tr-sm px-3.5 py-2 bg-indigo-600/80 text-white text-sm'
                                                                : 'max-w-[95%] rounded-2xl rounded-tl-sm px-4 py-3 bg-slate-800/90 border border-white/10 text-slate-100 text-sm leading-relaxed'
                                                        }
                                                    >
                                                        {msg.role === 'assistant' ? (
                                                            <>
                                                                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-300 mb-1.5">
                                                                    <MessageCircle className="w-3 h-3" />
                                                                    Tutor IA
                                                                </div>
                                                                <AIMarkdown content={msg.content} className="text-slate-100 prose-invert text-sm" />
                                                            </>
                                                        ) : (
                                                            msg.content
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {isSendingFollowup && (
                                        <div className="flex items-center gap-2 text-xs text-indigo-300 pl-1">
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            El Tutor IA está analizando tu pregunta...
                                        </div>
                                    )}

                                    {chatError && (
                                        <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                                            {chatError}
                                        </p>
                                    )}

                                    {turnsRemaining > 0 ? (
                                        <form
                                            onSubmit={(e) => {
                                                e.preventDefault();
                                                handleSendFollowup();
                                            }}
                                            className="flex items-center gap-2 pt-1"
                                        >
                                            <input
                                                type="text"
                                                value={chatInput}
                                                onChange={(e) => setChatInput(e.target.value)}
                                                maxLength={500}
                                                disabled={isSendingFollowup}
                                                placeholder="Escribe tu duda sobre este paso..."
                                                className="flex-1 bg-slate-950/80 border border-white/10 focus:border-indigo-400/60 focus:outline-none rounded-xl px-3.5 py-2 text-sm text-white placeholder:text-slate-500 disabled:opacity-60"
                                            />
                                            <Button
                                                type="submit"
                                                size="sm"
                                                disabled={!chatInput.trim() || isSendingFollowup}
                                                className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl px-3.5 h-9 shrink-0"
                                            >
                                                <Send className="w-4 h-4" />
                                            </Button>
                                        </form>
                                    ) : (
                                        <p className="text-xs text-center text-slate-400 bg-slate-800/50 rounded-xl py-2 px-3">
                                            Has usado tus 3 repreguntas para este ejercicio.
                                        </p>
                                    )}
                                    <div ref={threadEndRef} />
                                </div>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
