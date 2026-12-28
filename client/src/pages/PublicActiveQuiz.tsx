import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { QuestionProgress } from '@/components/QuestionProgress';
import { useTimer } from '@/hooks/use-timer';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, ArrowRight, Timer, Lightbulb, CheckCircle2, XCircle, Loader2, AlertCircle } from 'lucide-react';
import { shuffleArray } from '@/lib/mathUtils';
import { Badge } from '@/components/ui/badge';
import { ContentRenderer } from '@/components/ContentRenderer';
import { AIMarkdown } from '@/components/ui/ai-markdown';
import { Textarea } from '@/components/ui/textarea';
import { ZoomableImage } from "@/components/ui/ZoomableImage";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// IDs de quizzes públicos (tests de encuesta + diagnósticos de nivelación)
const PUBLIC_QUIZ_IDS = [68, 69, 72, 73, 278, 279, 280, 281, 282, 283, 285, 286];

interface Quiz {
  id: number;
  title: string;
  description: string;
  categoryId: number;
  timeLimit: number;
  difficulty: string;
  totalQuestions: number;
}

interface Question {
  id: number;
  quizId: number;
  content: string;
  type: 'text' | 'multiple_choice' | 'equation';
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  answers: Answer[];
  variables: Record<string, number>;
  imageUrl?: string;
}

interface Answer {
  id: number;
  questionId: number;
  content: string;
  isCorrect: boolean;
  explanation?: string;
}

interface StudentAnswer {
  questionId: number;
  answerId: number | null;
  textAnswer?: string;
  isCorrect: boolean;
  timeSpent: number;
}

function PublicActiveQuiz() {
  const { quizId } = useParams<{ quizId: string }>();
  const searchParams = new URLSearchParams(window.location.search);
  const ageGroup = searchParams.get('ageGroup') as 'child' | 'teen' | null;

  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const numericQuizId = parseInt(quizId || '0');

  // State
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswerId, setSelectedAnswerId] = useState<number | null>(null);
  const [answeredQuestions, setAnsweredQuestions] = useState<Record<number, boolean>>({});
  const [studentAnswers, setStudentAnswers] = useState<StudentAnswer[]>([]);
  const [shuffledAnswers, setShuffledAnswers] = useState<Answer[]>([]);
  const [textAnswers, setTextAnswers] = useState<Record<number, string>>({});
  const [isNavigating, setIsNavigating] = useState(false);
  const [isIncompleteDialogOpen, setIsIncompleteDialogOpen] = useState(false);
  const [lastQuestionFinishTime, setLastQuestionFinishTime] = useState(0);

  // Hint State
  const [isHintDialogOpen, setIsHintDialogOpen] = useState(false);
  const [hintsRevealed, setHintsRevealed] = useState<Record<number, string[]>>({});
  const [requestingHint, setRequestingHint] = useState(false);
  const [hintsUsedCount, setHintsUsedCount] = useState(0);
  // Track used hint types per question
  const [usedHintTypes, setUsedHintTypes] = useState<Record<number, ('regular' | 'super')[]>>({});

  // Fetch quiz data
  const { data: quiz, isLoading: loadingQuiz } = useQuery<Quiz>({
    queryKey: [`/api/quizzes/${quizId}`],
    queryFn: async () => {
      const res = await fetch(`/api/quizzes/${quizId}`);
      if (!res.ok) throw new Error('Error fetching quiz');
      return await res.json();
    },
  });

  // Fetch questions with public quiz handling
  const { data: questions, isLoading: loadingQuestions, error: questionsError } = useQuery<Question[]>({
    queryKey: [`/api/quizzes/${quizId}/questions`],
    queryFn: async () => {
      try {
        const res = await fetch(`/api/quizzes/${quizId}/questions`);

        // Si es quiz público y falla por autenticación, reintentar sin credenciales (aunque el backend ya debería permitirlo)
        if (res.status === 401 && PUBLIC_QUIZ_IDS.includes(numericQuizId)) {
          const publicRes = await fetch(`/api/quizzes/${quizId}/questions`, {
            credentials: 'omit'
          });
          if (!publicRes.ok) throw new Error('Error fetching public quiz questions');
          const data = await publicRes.json();
          return ageGroup === 'child'
            ? data.filter((q: Question) => !q.content.includes('alcohol'))
            : data;

        }

        if (res.status === 401 && !PUBLIC_QUIZ_IDS.includes(numericQuizId)) {
          // Quiz privado sin sesión — reintentar una vez en silencio antes de redirigir
          await new Promise(resolve => setTimeout(resolve, 1500));
          const retry = await fetch(`/api/quizzes/${quizId}/questions`, { credentials: 'include' });
          if (retry.ok) {
            const data = await retry.json();
            return ageGroup === 'child' ? data.filter((q: Question) => !q.content.includes('alcohol')) : data;
          }
          // Si sigue fallando tras retry, redirigir a auth sin mostrar aviso
          window.location.href = '/auth';
          return [];
        }

        if (!res.ok) throw new Error('Error fetching questions');
        const data = await res.json();
        return ageGroup === 'child'
          ? data.filter((q: Question) => !q.content.includes('alcohol'))
          : data;
      } catch (error) {
        console.error('Error fetching questions:', error);
        throw error;
      }
    },
    retry: (failureCount, error) => {
      return PUBLIC_QUIZ_IDS.includes(numericQuizId) && failureCount < 2;
    }
  });

  // Onboarding Tooltip State
  const [showHintTooltip, setShowHintTooltip] = useState(false);
  const [showNavTooltip, setShowNavTooltip] = useState(false);

  useEffect(() => {
    const hasSeenHint = localStorage.getItem('hasSeenHintTooltip_v3');
    const hasSeenNav = localStorage.getItem('hasSeenNavTooltip_v3');

    if (!loadingQuestions && questions && questions.length > 0) {
      if (!hasSeenHint) {
        // Step 1: Show Hint Tooltip
        const timer = setTimeout(() => setShowHintTooltip(true), 1500);
        return () => clearTimeout(timer);
      } else if (!hasSeenNav) {
        // Step 2: Show Nav Tooltip (if hint already seen)
        const timer = setTimeout(() => setShowNavTooltip(true), 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [loadingQuestions, questions]);

  const dismissTooltip = () => {
    setShowHintTooltip(false);
    localStorage.setItem('hasSeenHintTooltip_v3', 'true');

    // Trigger next step
    setTimeout(() => {
      if (!localStorage.getItem('hasSeenNavTooltip_v3')) {
        setShowNavTooltip(true);
      }
    }, 500);
  };

  const dismissNavTooltip = () => {
    setShowNavTooltip(false);
    localStorage.setItem('hasSeenNavTooltip_v3', 'true');
  };

  const handleHintClick = () => {
    dismissTooltip();
    setIsHintDialogOpen(true);
  };

  // Timer
  const {
    formattedTime,
    elapsedTime,
    start: startTimer,
    pause: pauseTimer,
    reset: resetTimer
  } = useTimer({
    initialTime: quiz?.timeLimit ?? 1800,
    onTimeUp: () => handleFinishQuiz(),
  });

  // Initialize timer
  useEffect(() => {
    if (quiz && !loadingQuiz) {
      resetTimer(quiz.timeLimit);
      startTimer();
    }
  }, [quiz, loadingQuiz]);

  // Shuffle answers when question changes
  useEffect(() => {
    if (questions && questions[currentQuestionIndex]) {
      const currentQuestion = questions[currentQuestionIndex];
      if (currentQuestion.type === 'multiple_choice') {
        setShuffledAnswers(shuffleArray(currentQuestion.answers));
      }

      const currentAnswer = studentAnswers.find(a => a.questionId === currentQuestion.id);
      setSelectedAnswerId(currentAnswer?.answerId || null);
    }
  }, [questions, currentQuestionIndex]);

  const handleSelectAnswer = (answerId: number) => {
    if (!questions || answeredQuestions[currentQuestionIndex]) return;
    setSelectedAnswerId(answerId);
  };

  const submitCurrentAnswer = (): StudentAnswer | null => {
    if (!questions || !selectedAnswerId || answeredQuestions[currentQuestionIndex]) {
      console.log('submitCurrentAnswer: returning null', { questions: !!questions, selectedAnswerId, answered: answeredQuestions[currentQuestionIndex] });
      return null;
    }

    const currentQuestion = questions[currentQuestionIndex];
    const selectedAnswer = currentQuestion.answers.find(a => a.id === selectedAnswerId);
    const isCorrect = selectedAnswer?.isCorrect || false;

    // Calculate delta time
    const deltaTime = elapsedTime - lastQuestionFinishTime;
    setLastQuestionFinishTime(elapsedTime);

    const studentAnswer: StudentAnswer = {
      questionId: currentQuestion.id,
      answerId: selectedAnswerId,
      isCorrect,
      timeSpent: deltaTime,
    };

    console.log('submitCurrentAnswer: generated answer', studentAnswer);

    setStudentAnswers(prev => {
      const filtered = prev.filter(ans => ans.questionId !== studentAnswer.questionId);
      return [...filtered, studentAnswer];
    });
    setAnsweredQuestions({ ...answeredQuestions, [currentQuestionIndex]: true });
    return studentAnswer;
  };

  const handleTextAnswerSubmit = (): StudentAnswer | null => {
    if (!questions || !textAnswers[questions[currentQuestionIndex].id]) return null;

    const currentQuestion = questions[currentQuestionIndex];
    const answerText = textAnswers[currentQuestion.id];

    // Calculate delta time
    const deltaTime = elapsedTime - lastQuestionFinishTime;
    setLastQuestionFinishTime(elapsedTime);

    const studentAnswer: StudentAnswer = {
      questionId: currentQuestion.id,
      answerId: null,
      textAnswer: answerText,
      isCorrect: false, // Text answers usually need manual grading or specific logic
      timeSpent: deltaTime,
    };

    setStudentAnswers(prev => {
      const filtered = prev.filter(ans => ans.questionId !== studentAnswer.questionId);
      return [...filtered, studentAnswer];
    });
    setAnsweredQuestions({ ...answeredQuestions, [currentQuestionIndex]: true });
    return studentAnswer;
  };

  const handleFinishQuiz = async (finalAnswer?: StudentAnswer) => {
    if (!questions) return;

    console.log('handleFinishQuiz called', { finalAnswer, currentStudentAnswersLength: studentAnswers.length });

    // Save final state
    const answersToSave = [...studentAnswers];
    if (finalAnswer) {
      answersToSave.push(finalAnswer);
    }

    console.log('answersToSave length', answersToSave.length);
    // alert(`Saving ${answersToSave.length} answers. Final answer present: ${!!finalAnswer}`);

    // Deduplicar respuestas por ID de pregunta para asegurar conteo exacto
    const uniqueAnswers = Array.from(
      new Map(answersToSave.map(a => [a.questionId, a])).values()
    );

    // Calculate score
    const correctCount = uniqueAnswers.filter(a => a.isCorrect).length;
    const score = questions.length > 0 ? (correctCount / questions.length) * 10 : 0;

    const results = {
      quizId: quiz?.id || 0,
      studentAnswers: answersToSave,
      timestamp: Date.now()
    };

    sessionStorage.setItem('publicQuizResults', JSON.stringify(results));

    // Redirect to results
    setLocation(`/public-quiz-results?score=${score}&total=10&correct=${correctCount}&totalQuestions=${questions.length}&quizTitle=${encodeURIComponent(quiz?.title || '')}&quizId=${quiz?.id}`);
  };

  const checkCompletionAndFinish = async (extraCount = 0, latestAnswer?: StudentAnswer) => {
    if (!questions) return;
    const answeredCount = Object.keys(answeredQuestions).length + extraCount;
    console.log('checkCompletionAndFinish', { answeredCount, totalQuestions: questions.length, latestAnswer });

    if (answeredCount < questions.length) {
      setIsIncompleteDialogOpen(true);
      setIsNavigating(false); // Reset navigation state if blocked
      return;
    }
    await handleFinishQuiz(latestAnswer);
  };

  const handleNextQuestion = async () => {
    if (!questions) return;

    // If not answered yet, submit the current selection and SHOW FEEDBACK
    if (!answeredQuestions[currentQuestionIndex]) {
      let isSubmitting = false;
      let currentAnswer: StudentAnswer | null = null;

      if (questions[currentQuestionIndex].type === 'text') {
        if (textAnswers[questions[currentQuestionIndex].id]) {
          currentAnswer = handleTextAnswerSubmit();
          isSubmitting = true;
        }
      } else if (selectedAnswerId) {
        currentAnswer = submitCurrentAnswer();
        isSubmitting = true;
      }

      console.log('handleNextQuestion: submitting', { isSubmitting, currentAnswer });

      // Auto-advance after 1.5 seconds
      setIsNavigating(true); // Show processing state
      setTimeout(() => {
        // If this was the last unanswered question, finish the quiz
        // Or if we are on the last question index
        const totalAnswered = Object.keys(answeredQuestions).length + (isSubmitting ? 1 : 0);
        console.log('setTimeout callback', { totalAnswered, totalQuestions: questions.length, currentQuestionIndex, currentAnswer });

        if (totalAnswered >= questions.length || currentQuestionIndex >= questions.length - 1) {
          checkCompletionAndFinish(isSubmitting ? 1 : 0, currentAnswer || undefined);
        } else {
          setCurrentQuestionIndex(prev => prev + 1);
          setSelectedAnswerId(null);
          setIsNavigating(false);
        }
      }, 1500);

      return;
    }

    // If already answered (e.g. user clicked quickly or logic fell through), move immediately
    // Check if we should finish instead of moving next
    if (Object.keys(answeredQuestions).length >= questions.length) {
      await checkCompletionAndFinish();
    } else if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswerId(null);
    } else {
      // Finish quiz
      await checkCompletionAndFinish();
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleRequestHint = async (type: 'regular' | 'super') => {
    if (!questions) return;

    if (hintsUsedCount >= 2) {
      // This case should be handled by UI, but as a fallback
      return;
    }

    const currentQuestion = questions[currentQuestionIndex];

    // Prevent duplicate hint type for the same question
    if (usedHintTypes[currentQuestion.id]?.includes(type)) {
      toast({
        title: 'Pista ya utilizada',
        description: `Ya has utilizado una pista de tipo "${type === 'regular' ? 'Regular' : 'Súper'}" para esta pregunta.`,
        variant: 'destructive',
      });
      return;
    }

    setRequestingHint(true);
    try {
      const res = await fetch('/api/hints/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          hintType: type,
          hintIndex: (hintsRevealed[currentQuestion.id] || []).length + 1,
          progressId: 0 // Public users don't have progressId
        })
      });

      if (!res.ok) throw new Error('Error fetching hint');

      const data = await res.json();

      setHintsRevealed(prev => ({
        ...prev,
        [currentQuestion.id]: [...(prev[currentQuestion.id] || []), data.content]
      }));

      setUsedHintTypes(prev => ({
        ...prev,
        [currentQuestion.id]: [...(prev[currentQuestion.id] || []), type]
      }));

      setHintsUsedCount(prev => prev + 1);

      toast({
        title: 'Pista revelada',
        description: `¡Aquí tienes una ayuda! (${hintsUsedCount + 1}/2 pistas usadas)`,
      });
      setIsHintDialogOpen(false);
    } catch (error: any) {
      if (error.res?.status === 401 || (error.message && error.message.includes('401'))) {
        console.warn('[Quiz Público] Sesión requerida para pistas.');
        toast({
          title: "Sesión requerida",
          description: "Inicia sesión para usar las pistas con tu cuenta.",
          variant: "destructive",
        });
        return;
      }
      console.error(error);
      toast({
        title: 'Error',
        description: 'No se pudo obtener la pista.',
        variant: 'destructive',
      });
    } finally {
      setRequestingHint(false);
    }
  };

  if (loadingQuestions) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen p-4 text-center bg-slate-950 text-slate-200">
        <Loader2 className="h-12 w-12 text-blue-500 animate-spin mb-4" />
        <h2 className="text-xl font-medium mb-2">Cargando cuestionario...</h2>
        <p className="text-slate-400">Preparando las preguntas para ti.</p>
      </div>
    );
  }

  if (questionsError || !questions || questions.length === 0) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen p-4 text-center bg-slate-950 text-slate-200">
        <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold mb-4">Error al cargar las preguntas</h2>
        <p className="text-slate-400 mb-4">No se pudieron encontrar preguntas para este cuestionario.</p>
        <Button onClick={() => window.location.reload()} variant="outline" className="border-slate-700 text-slate-200 hover:bg-slate-900">Recargar</Button>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const correctAnswersMap = questions.reduce((acc: Record<number, boolean>, q, index) => {
    const ans = studentAnswers.find(a => a.questionId === q.id);
    if (ans) acc[index] = ans.isCorrect;
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-slate-950 relative overflow-hidden">
      {/* Ambient Background */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/10 rounded-full blur-[100px]" />
      </div>

      <div className="container mx-auto px-4 py-8 max-w-5xl relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <div className="flex items-center gap-4 mb-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-slate-400 hover:text-white hover:bg-white/10 -ml-2"
                onClick={() => window.history.back()}
              >
                <ArrowLeft className="h-5 w-5 mr-1" />
                Salir
              </Button>
            </div>
            <h1 className="text-2xl font-bold flex items-center gap-2 text-white">
              {quiz?.title}
              <Badge className="ml-2 bg-blue-500/20 text-blue-300 border-blue-500/50">Público</Badge>
            </h1>
            <div className="flex items-center gap-2 mt-2">
              <div className="flex items-center text-slate-400 bg-slate-900/50 px-3 py-1 rounded-full border border-white/5">
                <Timer className="h-4 w-4 mr-2 text-blue-400" />
                <span className={`font-mono font-medium ${elapsedTime > (quiz?.timeLimit || 0) * 0.9 ? 'text-red-400 animate-pulse' : 'text-slate-200'}`}>
                  {formattedTime()}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 bg-slate-900/50 p-2 rounded-xl border border-white/10 backdrop-blur-sm shadow-xl">
            <Badge variant="secondary" className="bg-slate-800 text-slate-300 hover:bg-slate-700 border-none">
              Pregunta {currentQuestionIndex + 1} / {questions.length}
            </Badge>
            <div className="h-4 w-px bg-white/10" />
            <div className="flex items-center gap-2 text-sm font-medium text-green-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>{studentAnswers.filter(a => a.isCorrect).length}</span>
            </div>
            <div className="h-4 w-px bg-white/10" />
            <div className="flex items-center gap-2 text-sm font-medium text-red-400">
              <XCircle className="w-4 h-4" />
              <span>{studentAnswers.filter(a => !a.isCorrect).length}</span>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="mb-8">
          <div className="flex justify-between items-start mb-6">
            <div className="flex gap-2">
              <Badge
                className={`${currentQuestion.difficulty === 'hard' ? 'bg-red-500/20 text-red-300' :
                  currentQuestion.difficulty === 'medium' ? 'bg-yellow-500/20 text-yellow-300' :
                    'bg-green-500/20 text-green-300'
                  } border-none`}
              >
                {currentQuestion.difficulty === 'hard' ? 'Difícil' :
                  currentQuestion.difficulty === 'medium' ? 'Medio' : 'Fácil'}
              </Badge>
            </div>
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm px-4 py-1 rounded-full font-medium shadow-lg shadow-blue-500/20">
              {currentQuestion.points} puntos
            </div>
          </div>

          <div className="mb-8">
            <h3 className="text-lg font-medium mb-4 text-slate-400">
              {currentQuestion.type === 'equation'
                ? 'Resuelve la siguiente ecuación:'
                : currentQuestion.type === 'text'
                  ? 'Responde la siguiente pregunta:'
                  : 'Selecciona la respuesta correcta'}
            </h3>

            {currentQuestion.imageUrl && (
              <div className="mb-6 flex justify-center">
                <ZoomableImage
                  src={currentQuestion.imageUrl}
                  alt="Imagen de la pregunta"
                />
              </div>
            )}

            <div className="text-lg md:text-xl mb-6 text-slate-200 leading-relaxed">
              <ContentRenderer content={currentQuestion.content} />
            </div>

            {hintsRevealed[currentQuestion.id]?.map((hint, index) => (
              <div key={index} className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl animate-in fade-in slide-in-from-top-2">
                <h4 className="font-medium text-yellow-400 mb-2 flex items-center">
                  <Lightbulb className="h-4 w-4 mr-2" />
                  Pista {index + 1}
                </h4>
                <div className="text-slate-300">
                  <AIMarkdown content={hint} className="text-slate-200 prose-invert" />
                </div>
              </div>
            ))}
          </div>

          {/* Answers */}
          {currentQuestion.type === 'text' ? (
            <div className="space-y-4">
              <Textarea
                value={textAnswers[currentQuestion.id] || ''}
                onChange={(e) => !answeredQuestions[currentQuestionIndex] && setTextAnswers({
                  ...textAnswers,
                  [currentQuestion.id]: e.target.value
                })}
                placeholder="Escribe tu respuesta aquí..."
                rows={4}
                disabled={answeredQuestions[currentQuestionIndex]}
                className="bg-slate-900/50 border-white/10 text-slate-200 placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/20 resize-none"
              />
              {!answeredQuestions[currentQuestionIndex] && (
                <Button
                  onClick={handleTextAnswerSubmit}
                  disabled={!textAnswers[currentQuestion.id]?.trim()}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Confirmar respuesta
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5">
              {shuffledAnswers.map((answer, index) => {
                const isSelected = selectedAnswerId === answer.id;
                const isAnswered = answeredQuestions[currentQuestionIndex];

                let variantClass = "bg-slate-800/30 border-white/5 hover:bg-slate-800/60 hover:border-blue-500/30 text-slate-300";

                if (isAnswered) {
                  if (answer.isCorrect) {
                    variantClass = "bg-green-500/10 border-green-500/50 text-green-400 shadow-[0_0_15px_rgba(34,197,94,0.1)]";
                  } else if (isSelected) {
                    variantClass = "bg-red-500/10 border-red-500/50 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.1)]";
                  } else {
                    variantClass = "opacity-60 border-white/5 bg-slate-900/20 text-slate-500";
                  }
                } else if (isSelected) {
                  variantClass = "bg-blue-600/20 border-blue-500 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.15)]";
                }

                return (
                  <button
                    key={answer.id}
                    onClick={() => !isAnswered && handleSelectAnswer(answer.id)}
                    disabled={isAnswered}
                    className={`w-full text-left py-3 px-5 rounded-xl border transition-all duration-200 flex items-center justify-between group relative overflow-hidden ${variantClass}`}
                  >
                    <div className="flex items-center gap-4 relative z-10 w-full">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center border text-sm font-bold shrink-0 transition-colors
                          ${isSelected || (isAnswered && answer.isCorrect)
                          ? 'bg-white/10 border-white/20 text-white'
                          : 'bg-slate-900/50 border-white/10 text-slate-500 group-hover:text-slate-300 group-hover:border-white/20'}
                        `}>
                        {String.fromCharCode(65 + index)}
                      </div>
                      <div className="font-medium flex-1 min-w-0 overflow-x-auto overflow-y-hidden custom-scrollbar py-0.5 text-base">
                        <ContentRenderer content={answer.content} tight={true} />
                      </div>
                    </div>
                    {isAnswered && answer.isCorrect && <CheckCircle2 className="h-6 w-6 text-green-400 drop-shadow-[0_0_8px_rgba(34,197,94,0.5)] shrink-0 ml-4" />}
                    {isAnswered && isSelected && !answer.isCorrect && <XCircle className="h-6 w-6 text-red-400 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)] shrink-0 ml-4" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex justify-between items-center mb-8">
          <Button
            variant="outline"
            className="flex items-center border-white/10 text-slate-300 hover:bg-slate-800 hover:text-white bg-slate-900/50"
            onClick={handlePreviousQuestion}
            disabled={currentQuestionIndex === 0}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Anterior
          </Button>

          <div className="relative">
            {showHintTooltip && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-48 z-50 animate-in fade-in slide-in-from-bottom-2">
                <div className="bg-blue-600 text-white text-xs p-3 rounded-xl shadow-xl border border-blue-400/50 relative">
                  <p className="font-bold mb-1">¿Necesitas ayuda?</p>
                  <p>Tienes 2 pistas en total. Si te atascas, úsalas sabiamente.</p>
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-blue-600 rotate-45 border-r border-b border-blue-400/50"></div>
                  <button
                    onClick={(e) => { e.stopPropagation(); dismissTooltip(); }}
                    className="absolute -top-2 -right-2 bg-blue-700 rounded-full p-0.5 border border-blue-400 hover:bg-blue-800"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
            <Button
              variant="outline"
              className="flex items-center border-yellow-500/50 text-yellow-400 bg-yellow-500/5 hover:bg-yellow-500 hover:text-slate-900 hover:shadow-[0_0_25px_rgba(234,179,8,0.6)] transition-all duration-300 scale-100 hover:scale-110"
              onClick={handleHintClick}
              disabled={answeredQuestions[currentQuestionIndex]}
            >
              <Lightbulb className="mr-2 h-4 w-4" />
              Pista
            </Button>
          </div>

          <Button
            onClick={handleNextQuestion}
            disabled={isNavigating || (
              !answeredQuestions[currentQuestionIndex] &&
              selectedAnswerId === null &&
              currentQuestion.type !== 'text'
            ) || (
              currentQuestion.type === 'text' &&
              !answeredQuestions[currentQuestionIndex] &&
              !textAnswers[currentQuestion.id]?.trim()
            )}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white border-none shadow-lg shadow-blue-500/20"
          >
            {isNavigating ? (
              'Procesando...'
            ) : (
              <>
                {/* Show Finalize if we are on the last question OR if all questions have been answered */}
                {(currentQuestionIndex >= (questions?.length || 0) - 1) || (Object.keys(answeredQuestions).length === (questions?.length || 0)) || (Object.keys(answeredQuestions).length === (questions?.length || 0) - 1 && !answeredQuestions[currentQuestionIndex]) ? 'Finalizar' : 'Siguiente'}
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </div>

        {/* Progress Bar */}
        <div className="mt-8 bg-slate-900/30 p-4 rounded-xl border border-white/5 backdrop-blur-sm relative">
          {showNavTooltip && (
            <div className="absolute top-1/2 right-4 -translate-y-1/2 w-64 z-50 animate-in fade-in slide-in-from-right-2 hidden md:block">
              <div className="bg-blue-600 text-white text-xs p-3 rounded-xl shadow-xl border border-blue-400/50 relative">
                <p className="font-bold mb-1">Navegación Libre</p>
                <p>Puedes saltar preguntas y volver luego haciendo clic en los círculos.</p>
                {/* Arrow pointing left */}
                <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-blue-600 rotate-45 border-l border-b border-blue-400/50"></div>
                <button
                  onClick={(e) => { e.stopPropagation(); dismissNavTooltip(); }}
                  className="absolute -top-2 -right-2 bg-blue-700 rounded-full p-0.5 border border-blue-400 hover:bg-blue-800"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          {/* Mobile Tooltip (Bottom) - Fallback for small screens */}
          {showNavTooltip && (
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-64 z-50 animate-in fade-in slide-in-from-bottom-2 md:hidden">
              <div className="bg-blue-600 text-white text-xs p-3 rounded-xl shadow-xl border border-blue-400/50 relative">
                <p className="font-bold mb-1">Navegación Libre</p>
                <p>Puedes saltar preguntas y volver luego haciendo clic en los círculos.</p>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-blue-600 rotate-45 border-r border-b border-blue-400/50"></div>
                <button
                  onClick={(e) => { e.stopPropagation(); dismissNavTooltip(); }}
                  className="absolute -top-2 -right-2 bg-blue-700 rounded-full p-0.5 border border-blue-400 hover:bg-blue-800"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          <QuestionProgress
            totalQuestions={questions?.length || 0}
            completedQuestions={Object.keys(answeredQuestions).length}
            currentQuestionIndex={currentQuestionIndex}
            onQuestionClick={(index) => {
              setCurrentQuestionIndex(index);
              if (showNavTooltip) dismissNavTooltip();
            }}
            disabled={false}
            correctAnswers={correctAnswersMap}
          />
        </div>

        {/* Hints Dialog */}
        <Dialog open={isHintDialogOpen} onOpenChange={setIsHintDialogOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-slate-200">
            <DialogHeader>
              <DialogTitle className="text-white">Solicitar Pista</DialogTitle>
              <DialogDescription className="text-slate-400">
                {hintsUsedCount >= 2
                  ? "Has alcanzado el límite de pistas gratuitas."
                  : (
                    <>
                      ¿Qué tipo de pista necesitas?
                      <br />
                      <span className="text-sm text-blue-400 font-medium mt-2 block">
                        Pistas disponibles: {2 - hintsUsedCount}/2
                      </span>
                    </>
                  )
                }
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              {requestingHint ? (
                <div className="flex flex-col items-center justify-center py-8 space-y-4">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                  <p className="text-center text-slate-400 animate-pulse font-medium">
                    Consultando a los sabios matemáticos...
                  </p>
                </div>
              ) : hintsUsedCount >= 2 ? (
                <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-yellow-500/30 rounded-xl p-6 text-center space-y-4 relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-yellow-500 via-orange-500 to-yellow-500" />

                  <div className="bg-yellow-500/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform duration-500">
                    <div className="bg-yellow-500/20 w-12 h-12 rounded-full flex items-center justify-center">
                      <Lightbulb className="h-6 w-6 text-yellow-400" />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">¡Has usado todas tus pistas gratuitas!</h3>
                    <p className="text-slate-400 text-sm leading-relaxed">
                      Pero tu aprendizaje no tiene por qué detenerse. Los usuarios registrados tienen acceso a herramientas avanzadas.
                    </p>
                  </div>

                  <div className="bg-slate-950/50 rounded-lg p-4 text-left space-y-2 border border-white/5">
                    <div className="flex items-center gap-2 text-sm text-slate-300">
                      <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0" />
                      <span>Muchas pistas para tus quices</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-300">
                      <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0" />
                      <span>Explicaciones detalladas paso a paso</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-300">
                      <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0" />
                      <span>Guarda tu progreso y estadísticas</span>
                    </div>
                  </div>

                  <div className="pt-2 space-y-3">
                    <Button
                      className="w-full bg-gradient-to-r from-yellow-500 to-orange-600 hover:from-yellow-600 hover:to-orange-700 text-white font-bold shadow-lg shadow-orange-500/20"
                      onClick={() => window.open('/auth?mode=register', '_blank')}
                    >
                      Crear Cuenta Gratis
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full text-slate-500 hover:text-slate-300 hover:bg-transparent text-xs"
                      onClick={() => setIsHintDialogOpen(false)}
                    >
                      Seguir intentando por mi cuenta
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <Button
                    variant="outline"
                    className="justify-between h-auto py-4 border-white/10 bg-slate-800/50 hover:bg-slate-800 hover:text-white group disabled:opacity-50"
                    onClick={() => handleRequestHint('regular')}
                    disabled={requestingHint || hintsUsedCount >= 2 || usedHintTypes[currentQuestion.id]?.includes('regular')}
                  >
                    <div className="text-left">
                      <div className="font-semibold text-slate-200 group-hover:text-white">Pista Regular</div>
                      <div className="text-sm text-slate-500 group-hover:text-slate-400">Ayuda sutil para guiarte</div>
                    </div>
                    <Badge variant="secondary" className="bg-green-500/20 text-green-300 border-green-500/50">Gratis</Badge>
                  </Button>

                  <Button
                    variant="outline"
                    className="justify-between h-auto py-4 border-yellow-500/30 bg-yellow-500/5 hover:bg-yellow-500/10 group disabled:opacity-50"
                    onClick={() => handleRequestHint('super')}
                    disabled={requestingHint || hintsUsedCount >= 2 || usedHintTypes[currentQuestion.id]?.includes('super')}
                  >
                    <div className="text-left">
                      <div className="font-semibold text-yellow-400 group-hover:text-yellow-300">Súper Pista</div>
                      <div className="text-sm text-yellow-500/70 group-hover:text-yellow-500/90">Muy reveladora (casi la respuesta)</div>
                    </div>
                    <Badge variant="secondary" className="bg-green-500/20 text-green-300 border-green-500/50">Gratis</Badge>
                  </Button>
                </>
              )}
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={isIncompleteDialogOpen} onOpenChange={setIsIncompleteDialogOpen}>
          <DialogContent className="bg-slate-900 border-white/10 text-slate-200">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-yellow-500" />
                Preguntas sin contestar
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Aún tienes {questions ? questions.length - Object.keys(answeredQuestions).length : 0} preguntas sin contestar.
                <br />
                Debes contestar todas las preguntas para poder finalizar el cuestionario.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end pt-4">
              <Button
                onClick={() => setIsIncompleteDialogOpen(false)}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Volver al cuestionario
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

export default PublicActiveQuiz;