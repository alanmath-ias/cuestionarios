import { useEffect, useState } from 'react';
import { useParams, useLocation } from 'wouter';
import { useSmartBack } from '@/lib/smart-back';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { MathDisplay } from '@/components/ui/math-display';
import { ArrowLeft, Clock, CheckCircle, XCircle } from 'lucide-react';
import type { QuizResult } from '@shared/quiz-types';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { ZoomableImage } from "@/components/ui/ZoomableImage";

function AdminQuizReview({ mode = 'admin' }: { mode?: 'admin' | 'teacher' }) {
  const isTeacherMode = mode === 'teacher';
  const goBack = useSmartBack(isTeacherMode ? '/teacher/grade' : '/admin/calificar');
  const { progressId } = useParams<{ progressId: string }>();
  const [_, setLocation] = useLocation();
  const [feedbackText, setFeedbackText] = useState('');
  const [isReviewed, setIsReviewed] = useState(false);
  const queryClient = useQueryClient();

  const reviewedEndpoint = isTeacherMode
    ? `/api/teacher/submissions/${progressId}/reviewed`
    : `/api/quiz-submissions/${progressId}/reviewed`;

  const handleMarkReviewed = async (checked: boolean) => {
    if (checked) {
      try {
        const res = await fetch(reviewedEndpoint, {
          method: 'PATCH'
        });
        if (!res.ok) throw new Error('Error al marcar como revisado');

        setIsReviewed(true);
        toast.success('Marcado como revisado');
      } catch (error) {
        console.error(error);
        toast.error('Error al actualizar estado');
      }
    }
  };

  const { data: results, isLoading: loadingResults } = useQuery<QuizResult>({
    queryKey: [`/api/results/${progressId}`],
  });

  const { data: quizQuestions, isLoading: loadingQuestions } = useQuery<any[]>({
    queryKey: [`/api/quizzes/${results?.quiz.id}/questions`],
    enabled: !!results?.quiz.id,
  });

  const { data: existingFeedback, refetch: refetchFeedback } = useQuery({
    queryKey: ['quiz-feedback', progressId],
    queryFn: async () => {
      const res = await fetch(`/api/quiz-feedback/${progressId}`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!progressId,
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/quiz-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          progressId,
          text: feedbackText,
          quizSubmissionId: results?.progress.id
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Error al guardar feedback');
      }

      // Mark as reviewed
      const reviewedRes = await fetch(reviewedEndpoint, {
        method: 'PATCH'
      });

      if (!reviewedRes.ok) {
        console.error('Error marking as reviewed');
      }

      return res.json();
    },
    onSuccess: () => {
      toast.success('Feedback enviado correctamente');
      setIsReviewed(true);
      // Manually update the cache to show the feedback immediately
      queryClient.setQueryData(['quiz-feedback', progressId], {
        progressId: Number(progressId),
        feedback: feedbackText,
        createdAt: new Date().toISOString()
      });
      refetchFeedback();
    },
    onError: (error) => {
      toast.error('Error al enviar el comentario: ' + error.message);
    },
  });

  const isLoading = mutation.status === "pending";

  const handleSendFeedback = () => {
    if (!feedbackText.trim()) {
      toast.warning('Escribe algo de comentario antes de enviarlo');
      return;
    }
    mutation.mutate();
  };

  useEffect(() => {
    if (existingFeedback?.feedback) {
      setFeedbackText(existingFeedback.feedback);
      setIsReviewed(true);
    }
  }, [existingFeedback]);


  const correctAnswers = results?.answers.filter(a => a.isCorrect).length || 0;
  const totalQuestions = results?.answers.length || 0;

  const formatTimeSpent = (seconds?: number | null) => {
    if (!seconds) return '0 s';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes === 0) return `${remainingSeconds} s`;
    return `${minutes} min ${remainingSeconds} s`;
  };

  const getCorrectAnswerContent = (answer: any): string | undefined => {
    if (!quizQuestions) return undefined;
    const fullQuestion = quizQuestions.find(q => q.id === answer.question?.id);
    const correctAnswer = fullQuestion?.answers.find((a: any) => a.isCorrect);
    return correctAnswer?.content;
  };

  // Función mejorada para parsear contenido
  const renderContent = (content: string) => {
    if (!content) return null;

    return content.split('¡').map((part, i) => {
      if (i % 2 === 0) {
        return <span key={i}>{part}</span>;
      } else {
        return <MathDisplay key={i} math={part.trim()} inline />;
      }
    });
  };


  return (
    <div className="min-h-screen bg-slate-950 p-8 text-slate-200">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 flex items-center">
          <Button
            variant="ghost"
            size="icon"
            className="mr-3 text-slate-400 hover:text-white hover:bg-white/5"
            onClick={goBack}
            title="Volver"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h2 className="text-2xl font-semibold text-slate-100">Revisión de Cuestionario</h2>
        </div>

        {loadingResults || loadingQuestions ? (
          <div className="animate-pulse">
            <Card className="mb-6 bg-slate-900 border-white/10">
              <CardContent className="p-6">
                <div className="h-64 bg-slate-800 rounded"></div>
              </CardContent>
            </Card>
          </div>
        ) : results ? (
          <Card className="mb-6 bg-slate-900 border-white/10 shadow-xl">
            <CardContent className="p-6">
              <div className="text-center mb-8">
                <h3 className="text-xl font-bold mb-2 text-slate-100">{results.quiz.title}</h3>
                <div className="inline-flex items-center bg-blue-500/10 text-blue-400 border border-blue-500/20 px-3 py-1.5 rounded-full text-sm">
                  <Clock className="text-blue-400 mr-1 h-4 w-4" />
                  Completado en {formatTimeSpent(results.progress.timeSpent)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-blue-500/10 rounded-lg p-4 text-center border border-blue-500/20">
                  <div className="text-sm font-medium text-blue-400 mb-1">Puntuación</div>
                  <div className="text-3xl font-bold text-blue-500">
                    {results.progress.score?.toFixed(1)}<span className="text-lg text-blue-400/70">/10</span>
                  </div>
                </div>
                <div className="bg-green-500/10 rounded-lg p-4 text-center border border-green-500/20">
                  <div className="text-sm font-medium text-green-400 mb-1">Correctas</div>
                  <div className="text-3xl font-bold text-green-500">
                    {correctAnswers}<span className="text-lg text-green-400/70">/{totalQuestions}</span>
                  </div>
                </div>
                <div className="bg-teal-500/10 rounded-lg p-4 text-center border border-teal-500/20">
                  <div className="text-sm font-medium text-teal-400 mb-1">Tiempo promedio</div>
                  <div className="text-3xl font-bold text-teal-500">
                    {Math.floor((results.progress.timeSpent || 0) / totalQuestions / 60)}
                    <span className="text-lg text-teal-400/70">
                      :{Math.floor((results.progress.timeSpent || 0) / totalQuestions % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                  <div className="text-xs text-teal-500/70">por pregunta</div>
                </div>
              </div>

              <h4 className="font-semibold text-lg mb-4 text-slate-200">Resumen de preguntas</h4>

              <div className="space-y-4 mb-10">
                {results.answers.map((answer, index) => {
                  const correctContent = getCorrectAnswerContent(answer);
                  const question = quizQuestions?.find((q) => q.id === answer.question?.id);
                  return (
                    <div key={answer.id} className="border border-white/10 rounded-lg overflow-hidden bg-slate-950">
                      <div className="bg-slate-900 p-3 flex justify-between items-center border-b border-white/5">
                        <div className="font-medium text-slate-300">Pregunta {index + 1}</div>
                        {answer.isCorrect ? (
                          <div className="text-green-400 font-medium flex items-center">
                            <CheckCircle className="h-4 w-4 mr-1" /> Correcta
                          </div>
                        ) : (
                          <div className="text-red-400 font-medium flex items-center">
                            <XCircle className="h-4 w-4 mr-1" /> Incorrecta
                          </div>
                        )}
                      </div>

                      <div className="p-4">
                        <div className="mb-3 text-slate-200">
                          {question?.imageUrl && (
                            <div className="mb-3 flex justify-center">
                              <ZoomableImage
                                src={question.imageUrl}
                                alt="Imagen de la pregunta"
                              />
                            </div>
                          )}
                          {question ? renderContent(question.content) : 'Contenido no disponible'}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className={`border rounded p-3 ${answer.isCorrect ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                            <div className={`text-sm font-medium mb-1 ${answer.isCorrect ? 'text-green-400' : 'text-red-400'}`}>Respuesta del estudiante:</div>
                            {answer.answerDetails ? (
                              <div className="text-slate-300">
                                {renderContent(answer.answerDetails.content)}
                              </div>
                            ) : (
                              <span className="text-slate-500">No respondida</span>
                            )}
                          </div>

                          {!answer.isCorrect && (
                            <div className="border rounded p-3 bg-green-500/10 border-green-500/20">
                              <div className="text-sm font-medium mb-1 text-green-400">Respuesta correcta:</div>
                              {correctContent ? (
                                <div className="text-slate-300">
                                  {renderContent(correctContent)}
                                </div>
                              ) : (
                                <span className="text-slate-500">No disponible</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <h4 className="font-semibold text-lg mb-2 text-slate-200">Retroalimentación para el estudiante</h4>

              {existingFeedback?.feedback && (
                <div className="mb-4 p-4 bg-purple-500/10 rounded-lg border border-purple-500/20">
                  <h5 className="font-medium text-purple-400 mb-1">Comentario existente:</h5>
                  <p className="text-purple-300 whitespace-pre-wrap">{existingFeedback.feedback}</p>
                </div>
              )}

              <Textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Escribe aquí tu retroalimentación general para el estudiante..."
                className="mb-4 min-h-[120px] bg-slate-950 border-slate-700 text-slate-200 placeholder:text-slate-500 focus:ring-blue-500/50"
              />

              <div className="flex items-center space-x-2 mb-4">
                <Checkbox
                  id="reviewed"
                  checked={isReviewed}
                  onCheckedChange={handleMarkReviewed}
                />
                <Label htmlFor="reviewed" className="text-slate-300 cursor-pointer">
                  Marcar como revisado (desaparecerá de pendientes)
                </Label>
              </div>

              <Button
                onClick={handleSendFeedback}
                disabled={isLoading}
                className="bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-500/20"
              >
                {isLoading ? 'Enviando...' : existingFeedback?.feedback ? 'Actualizar Comentario' : 'Enviar Comentario'}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="text-center py-8 text-slate-500">
            No se encontraron resultados para revisar.
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminQuizReview;