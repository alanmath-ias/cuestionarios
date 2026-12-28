import { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { MathDisplay } from '@/components/ui/math-display';
import { ArrowLeft, Download, Clock, CheckCircle, XCircle, BookOpen, Trophy, Timer, Target, ShieldCheck, ShieldOff, Crown, Sparkles } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { startQuizResultsTour } from "@/lib/tour";
import type { QuizResult } from '@shared/quiz-types.js';
import { ExplanationModal } from './explicacion';
import { PremiumUpgradeModal } from '@/components/dialogs/PremiumUpgradeModal';
import { useSession } from "@/hooks/useSession";
import { FloatingWhatsApp } from "@/components/ui/FloatingWhatsApp";
import { Brain, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { AIMarkdown } from "@/components/ui/ai-markdown";
import { cn } from "@/lib/utils";
import { arithmeticMapNodes } from "@/data/arithmetic-map-data";
import { algebraMapNodes } from "@/data/algebra-map-data";
import { trigonometryMapNodes } from "@/data/trigonometry-map-data";
import { calculusMapNodes } from "@/data/calculus-map-data";
import { integralCalculusMapNodes } from "@/data/integral-calculus-map-data";
import { differentialEquationsMapNodes } from "@/data/differential-equations-map-data";
import { linearAlgebraMapNodes } from "@/data/linear-algebra-map-data";
import { analyticGeometryMapNodes } from "@/data/analytic-geometry-map-data";
import { physicsMechanicsMapNodes } from "@/data/physics-mechanics-map-data";
import { multivariableCalculusMapNodes } from "@/data/multivariable-calculus-map-data";
import { circuits1MapNodes } from "@/data/circuits-1-map-data";
import { circuits2MapNodes } from "@/data/circuits-2-map-data";
import { fourierAnalysisMapNodes } from "@/data/fourier-analysis-map-data";
import { statisticsMapNodes } from "@/data/statistics-map-data";
import { calculateMasteryStats, getGradeNodes, getQuizzesForNode, getArithmeticQuizIds, getAlgebraQuizIds, CATEGORY_GRADES, MAP_DATA } from '@/lib/mastery-utils';
import { apiRequest } from '@/lib/queryClient';

interface Question {
  id: number;
  content: string;
  imageUrl?: string | null;
  variables?: Record<string, any> | null;
  answers: {
    id: number;
    content: string;
    isCorrect: boolean;
  }[];
}

function QuizResults() {
  const params = useParams();
  const progressId = params.progressId || params.categoryId;
  const [_, setLocation] = useLocation();
  const { session } = useSession();

  const initialSearchParams = useRef(new URLSearchParams(window.location.search)).current;
  const userId = initialSearchParams.get('user_id');
  const gradeFromUrl = initialSearchParams.get('grade');
  const originCatFromUrl = initialSearchParams.get('origin_cat');
  const originViewFromUrl = initialSearchParams.get('origin_view');
  const queryClient = useQueryClient();
  console.log('[QuizResults] Render. progressId:', progressId, 'userId param:', userId, 'gradeFromUrl:', gradeFromUrl, 'originCatFromUrl:', originCatFromUrl, 'originViewFromUrl:', originViewFromUrl);

  const [isVerified, setIsVerified] = useState<boolean | null>(null);

  const isTraining = window.location.pathname.includes('/results/training/');

  const { data: results, isLoading: loadingResults, error } = useQuery<QuizResult>({
    queryKey: [isTraining ? `/api/results/training/${progressId}` : `/api/results/${progressId}`, userId],
    queryFn: async () => {
      const baseUrl = isTraining 
        ? `/api/results/training/${progressId}`
        : `/api/results/${progressId}`;
      const url = userId ? `${baseUrl}?user_id=${userId}` : baseUrl;
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) throw new Error('Error fetching results');
      return res.json();
    },
    enabled: !!progressId,
    refetchInterval: (query) => {
      if (isTraining) return false;
      const data = query.state.data as QuizResult;
      const hasPending = data?.answers.some(a => a.userResponse && a.answerId === null && !a.aiEvaluation);
      return hasPending ? 3000 : false;
    }
  });

  const { data: quizQuestions, isLoading: loadingQuestions } = useQuery<Question[]>({
    queryKey: [`/api/quizzes/${results?.quiz?.id}/questions`],
    queryFn: async () => {
      const res = await fetch(`/api/quizzes/${results?.quiz?.id}/questions`);
      if (!res.ok) throw new Error('Error fetching quiz questions');
      return res.json();
    },
    enabled: !!results?.quiz?.id && !isTraining,
  });

  const { data: allUserQuizzes } = useQuery<any[]>({
    queryKey: ["user-quizzes"],
    queryFn: async () => {
      const res = await fetch("/api/user/quizzes", { credentials: "include" });
      if (!res.ok) throw new Error("Error fetching all quizzes");
      return res.json();
    },
    enabled: !!results && session?.role === 'student',
  });

  const categoryIdForMastery = results?.quiz?.categoryId;
  const { data: allCategoryQuizzes } = useQuery<any[]>({
    queryKey: ["category-quizzes-all", categoryIdForMastery],
    queryFn: async () => {
      const res = await fetch(`/api/categories/${categoryIdForMastery}/quizzes?_t=${Date.now()}`, { 
        credentials: "include",
        headers: { "Cache-Control": "no-cache" }
      });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!categoryIdForMastery && session?.role === 'student',
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
  });

  const { data: nodeMappings } = useQuery<any[]>({
    queryKey: [`/api/node-mappings/${categoryIdForMastery}`],
    queryFn: async () => {
      const res = await fetch(`/api/node-mappings/${categoryIdForMastery}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!categoryIdForMastery && session?.role === 'student',
  });

  // Fetch ALL quizzes across all categories to capture cross-category guest quizzes
  const { data: allQuizzesPool } = useQuery<any[]>({
    queryKey: ["/api/quizzes"],
    queryFn: async () => {
      const res = await fetch("/api/quizzes");
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 1000 * 60 * 30,
    enabled: session?.role === 'student',
  });

  // Track if this visit came directly from completing an active quiz session.
  // We capture it once on mount and clean the URL so subsequent back navigation / refresh
  // is treated as reviewing past results, never re-triggering celebrations or awards.
  const isFreshQuiz = useRef(new URLSearchParams(window.location.search).get('source') === 'quiz').current;

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('source') === 'quiz') {
      searchParams.delete('source');
      const cleanSearch = searchParams.toString();
      const cleanUrl = window.location.pathname + (cleanSearch ? `?${cleanSearch}` : '');
      window.history.replaceState({}, '', cleanUrl);
    }
  }, []);

  // Guard ref: ensure the achievement check fires at most once per mount,
  // preventing re-awards when session/data dependencies reload asynchronously.
  const hasCheckedAchievements = useRef(false);

  // Return destination: strictly determined by where the user entered the quiz from (origin)
  const returnGrade = useMemo(() => {
    if (gradeFromUrl) {
      return gradeFromUrl.replace('grade-', '');
    }
    if (results?.quiz?.id) {
      const savedOrigin = sessionStorage.getItem(`active_quiz_origin_${results.quiz.id}`);
      if (savedOrigin === 'category') {
        return null;
      }
      const savedGrade = sessionStorage.getItem(`active_quiz_grade_${results.quiz.id}`);
      if (savedGrade) return savedGrade.replace('grade-', '');
    }
    return null;
  }, [gradeFromUrl, results?.quiz]);

  const returnCategoryId = useMemo(() => {
    if (originCatFromUrl) return Number(originCatFromUrl);
    if (returnGrade) {
      if (returnGrade === '8' || returnGrade === '9') return 2;
      const gNum = parseInt(returnGrade, 10);
      if (gNum >= 1 && gNum <= 7) return 1;
    }
    return results?.quiz?.categoryId || Number(params.categoryId) || 1;
  }, [originCatFromUrl, returnGrade, results?.quiz, params.categoryId]);

  // Merge current quiz progress into userQuizzes pool so real-time completion check is NEVER evaluated against stale cache
  const currentUserQuizzesPool = useMemo(() => {
    const pool = [...(allUserQuizzes || [])];
    if (results?.quiz && results?.progress) {
      const qId = Number(results.quiz.id);
      const existingIdx = pool.findIndex(q => Number(q.id) === qId);
      const currentEntry = {
        id: qId,
        status: 'completed',
        userStatus: 'completed',
        score: Number(results.progress.score) || 10,
        categoryId: results.quiz.categoryId,
        subcategoryId: results.quiz.subcategoryId,
        title: results.quiz.title,
      };
      if (existingIdx >= 0) {
        pool[existingIdx] = { ...pool[existingIdx], ...currentEntry };
      } else {
        pool.push(currentEntry);
      }
    }
    return pool;
  }, [allUserQuizzes, results]);

  // Earn Medal / Map Completion Checking Effect
  useEffect(() => {
    // Only check achievements if returning freshly from completing a quiz!
    // Never when reviewing/viewing previous results.
    if (!isFreshQuiz) return;

    // All required data must be ready before checking
    if (!results?.quiz || session?.role !== 'student') return;
    if (!allUserQuizzes || !allCategoryQuizzes) return;

    // Only run once per component mount — prevents double-awarding when
    // session or query dependencies update after the initial check.
    if (hasCheckedAchievements.current) return;
    hasCheckedAchievements.current = true;

    const checkAchievements = async () => {
      const quizId = results.quiz.id;
      const score = Number(results.progress?.score) || 0;
      const tourStatus = (session as any).tourStatus || {};
      const seenMedals = tourStatus.seenMedals || {};
      const currentMedal = seenMedals[quizId];

      // 1. Check if eligible for medal (first time completing this quiz)
      const eligibleForMedal = !currentMedal;

      if (eligibleForMedal) {
        try {
          const res = await apiRequest('POST', '/api/user/earn-medal', {
            quizId,
            score,
            categoryId: returnCategoryId,
            grade: returnGrade
          });
          const updatedUser = await res.json();
          // Update session cache locally
          queryClient.setQueryData(['/api/user'], updatedUser);
        } catch (e) {
          console.error('Error earning medal in frontend:', e);
        }
      }

      // 2. Check map completion (Copa de Oro)
      if (currentUserQuizzesPool.length > 0) {
        const mergedPool = [...(allQuizzesPool || []), ...(allCategoryQuizzes || [])];
        const completedMaps = tourStatus.completedMaps || {};

        // A. Check the current origin map
        if (returnGrade) {
          const gradeNodes = getGradeNodes(returnGrade);
          const gradeKey = `grade-${returnGrade}`;
          if (gradeNodes && !completedMaps[gradeKey]) {
            const stats = calculateMasteryStats(returnCategoryId, currentUserQuizzesPool, mergedPool, nodeMappings, false, gradeNodes);
            if (stats.goldTrophies === 1) {
              try {
                const res = await apiRequest('POST', '/api/user/complete-map', {
                  categoryId: returnCategoryId,
                  grade: returnGrade
                });
                const updatedUser = await res.json();
                queryClient.setQueryData(['/api/user'], updatedUser);
              } catch (e) {
                console.error('Error completing grade map in frontend:', e);
              }
            }
          }
        } else {
          const stats = calculateMasteryStats(returnCategoryId, currentUserQuizzesPool, mergedPool, nodeMappings);
          const catKey = String(returnCategoryId);
          if (stats.goldTrophies === 1 && !completedMaps[catKey] && !completedMaps[returnCategoryId]) {
            try {
              const res = await apiRequest('POST', '/api/user/complete-map', { categoryId: returnCategoryId });
              const updatedUser = await res.json();
              queryClient.setQueryData(['/api/user'], updatedUser);
            } catch (e) {
              console.error('Error completing map in frontend:', e);
            }
          }
        }

        // B. Cross-completion check: if this quiz also belongs to any grade map(s), check if that grade map was completed too!
        const quizIdNum = Number(results.quiz.id);
        const subIdNum = results.quiz.subcategoryId != null ? Number(results.quiz.subcategoryId) : null;
        const allGrades = [...CATEGORY_GRADES[1], ...CATEGORY_GRADES[2]];
        for (const g of allGrades) {
          const gNum = g.key.replace('grade-', '');
          if (completedMaps[g.key] || returnGrade === gNum) continue;

          const quizInGrade = g.nodes.some(n => {
            if (n.id.endsWith('mastery') || n.behavior === 'container') return false;
            const matchesQuiz = Array.isArray(n.additionalQuizzes) && n.additionalQuizzes.map(Number).includes(quizIdNum);
            const matchesSub = subIdNum !== null && (
              Number(n.subcategoryId) === subIdNum ||
              (Array.isArray(n.additionalSubcategories) && n.additionalSubcategories.map(Number).includes(subIdNum))
            );
            return matchesQuiz || matchesSub;
          });

          if (quizInGrade) {
            const gCatId = g.key.startsWith('grade-8') || g.key.startsWith('grade-9') ? 2 : 1;
            const gStats = calculateMasteryStats(gCatId, currentUserQuizzesPool, mergedPool, nodeMappings, false, g.nodes);
            if (gStats.goldTrophies === 1) {
              try {
                const res = await apiRequest('POST', '/api/user/complete-map', {
                  categoryId: gCatId,
                  grade: gNum
                });
                const updatedUser = await res.json();
                queryClient.setQueryData(['/api/user'], updatedUser);
              } catch (e) {
                console.error(`Error completing cross-map grade ${gNum}:`, e);
              }
            }
          }
        }
      }
    };

    checkAchievements();
  }, [results, session, currentUserQuizzesPool, allCategoryQuizzes, returnGrade, returnCategoryId, allQuizzesPool, nodeMappings, isFreshQuiz, queryClient]);

  // Current node detection for origin map (navigation & celebration)
  const currentNode = useMemo(() => {
    if (!results) return null;

    let nodes: any[] = [];
    if (returnGrade) {
      nodes = getGradeNodes(returnGrade) || [];
    } else {
      if (returnCategoryId === 1) nodes = arithmeticMapNodes;
      else if (returnCategoryId === 2) nodes = algebraMapNodes;
      else if (returnCategoryId === 3) nodes = trigonometryMapNodes;
      else if (returnCategoryId === 4) nodes = calculusMapNodes;
      else if (returnCategoryId === 5) nodes = integralCalculusMapNodes;
      else if (returnCategoryId === 6) nodes = differentialEquationsMapNodes;
      else if (returnCategoryId === 10) nodes = physicsMechanicsMapNodes;
      else if (returnCategoryId === 16) nodes = analyticGeometryMapNodes;
      else if (returnCategoryId === 17) nodes = linearAlgebraMapNodes;
      else if (returnCategoryId === 18) nodes = fourierAnalysisMapNodes;
      else if (returnCategoryId === 23) nodes = multivariableCalculusMapNodes;
      else if (returnCategoryId === 24) nodes = circuits1MapNodes;
      else if (returnCategoryId === 25) nodes = circuits2MapNodes;
      else if (returnCategoryId === 19 || returnCategoryId === 9) nodes = statisticsMapNodes;
      else nodes = MAP_DATA[returnCategoryId] || arithmeticMapNodes;
    }

    if (nodes.length === 0) return null;

    return nodes.find(n => {
      if (n.id.endsWith('mastery')) return false;
      const mapping = nodeMappings?.find(m => m.nodeId === n.id);
      const subId = mapping?.subcategoryId != null ? mapping.subcategoryId : n.subcategoryId;
      const addSubIds = mapping?.additionalSubcategories || n.additionalSubcategories || [];
      const addQuizIds = mapping?.additionalQuizzes || n.additionalQuizzes || [];

      const isSubMatch = Number(subId) === Number(results.quiz?.subcategoryId) ||
        (addSubIds && addSubIds.map(Number).includes(Number(results.quiz?.subcategoryId))) ||
        (addQuizIds && addQuizIds.map(Number).includes(Number(results.quiz?.id)));

      return isSubMatch;
    }) || null;
  }, [results, nodeMappings, returnGrade, returnCategoryId]);

  const handleGoBack = () => {
    // Invalidate queries to ensure map progress is fresh
    queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
    queryClient.invalidateQueries({ queryKey: ["/api/progress"] });
    queryClient.invalidateQueries({ queryKey: ["user-quizzes"] });
    queryClient.invalidateQueries({ queryKey: ["category-quizzes-all"] });
    queryClient.invalidateQueries({ queryKey: [`/api/categories/${returnCategoryId}`] });

    if (userId) {
      setLocation(`/admin/users?viewProgress=${userId}`);
    } else {
      if (isFreshQuiz) {
        const categoryId = returnCategoryId;
        let p = '';
        if (currentNode) {
          const quizTitle = results?.quiz?.title ? encodeURIComponent(results.quiz.title) : '';
          let isNodeComplete = false;
          let isFamilyComplete = false;

          // Combine pool of all quizzes to ensure guest/grade quizzes are included
          const poolMap = new Map<number, any>();
          (allQuizzesPool || []).forEach(q => { if (q && q.id) poolMap.set(Number(q.id), q); });
          (allCategoryQuizzes || []).forEach(q => { if (q && q.id) poolMap.set(Number(q.id), q); });
          const combinedPool = Array.from(poolMap.values());

          if (results?.quiz && combinedPool.length > 0) {
            const nodeQuizzes = getQuizzesForNode(currentNode, combinedPool, nodeMappings);

            console.log('[NodeComplete] node:', currentNode.id, 'nodeQuizzes:', nodeQuizzes.length);
            console.log('[NodeComplete] current quiz id:', results.quiz.id, 'score:', results.progress?.score);

            const tourStatus = (session?.tourStatus as any) || {};
            const awardedNodes = tourStatus.awardedNodes || {};
            const awardedUnits = tourStatus.awardedUnits || {};

            const isQuizDone = (q: any) => {
              if (Number(q.id) === Number(results.quiz.id)) return true;
              if (q.userStatus === 'completed' || q.status === 'completed') return true;
              if (currentUserQuizzesPool?.some(uq => Number(uq.id) === Number(q.id) && (uq.status === 'completed' || uq.userStatus === 'completed'))) return true;
              return false;
            };

            let hasActiveNodeEffort = true;
            if (returnGrade) {
              const gNum = parseInt(returnGrade, 10);
              const baseQuizIds = (gNum >= 8)
                ? getAlgebraQuizIds(combinedPool, nodeMappings)
                : getArithmeticQuizIds(combinedPool, nodeMappings);

              const hasGradeSpecificQuiz = nodeQuizzes.some(q => !baseQuizIds.has(Number(q.id)));
              const completedFreshBaseQuiz = nodeQuizzes.some(q => {
                const qId = Number(q.id);
                return baseQuizIds.has(qId) && !tourStatus.seenMedals?.[qId];
              });
              hasActiveNodeEffort = hasGradeSpecificQuiz || completedFreshBaseQuiz;
            }

            if (nodeQuizzes.length > 0) {
              const completedCount = nodeQuizzes.filter(q => isQuizDone(q)).length;
              console.log('[NodeComplete] completedCount:', completedCount, '/', nodeQuizzes.length);
              const allDone = completedCount >= nodeQuizzes.length;
              isNodeComplete = allDone && !awardedNodes[currentNode.id] && hasActiveNodeEffort;
            }

            // Calculate family completion
            let mapNodes: any[] = [];
            if (returnGrade) mapNodes = getGradeNodes(returnGrade) || [];
            if (mapNodes.length === 0) {
              if (returnCategoryId === 1) mapNodes = arithmeticMapNodes;
              else if (returnCategoryId === 2) mapNodes = algebraMapNodes;
              else if (returnCategoryId === 3) mapNodes = trigonometryMapNodes;
              else if (returnCategoryId === 4) mapNodes = calculusMapNodes;
              else if (returnCategoryId === 5) mapNodes = integralCalculusMapNodes;
              else if (returnCategoryId === 6) mapNodes = differentialEquationsMapNodes;
              else if (returnCategoryId === 10) mapNodes = physicsMechanicsMapNodes;
              else if (returnCategoryId === 16) mapNodes = analyticGeometryMapNodes;
              else if (returnCategoryId === 17) mapNodes = linearAlgebraMapNodes;
              else if (returnCategoryId === 18) mapNodes = fourierAnalysisMapNodes;
              else if (returnCategoryId === 23) mapNodes = multivariableCalculusMapNodes;
              else if (returnCategoryId === 24) mapNodes = circuits1MapNodes;
              else if (returnCategoryId === 25) mapNodes = circuits2MapNodes;
              else if (returnCategoryId === 19 || returnCategoryId === 9) mapNodes = statisticsMapNodes;
              else mapNodes = MAP_DATA[returnCategoryId] || arithmeticMapNodes;
            }

            const findParentContainer = (startNodeId: string) => {
              if (startNodeId.endsWith('mastery')) return null;
              const queue = [startNodeId];
              const visited = new Set<string>();
              while (queue.length > 0) {
                const cid = queue.shift()!;
                if (visited.has(cid)) continue;
                visited.add(cid);
                const cnode = mapNodes.find(n => n.id === cid);
                if (!cnode) continue;
                for (const rid of cnode.requires) {
                  const rnode = mapNodes.find(n => n.id === rid);
                  if (rnode?.behavior === 'container') return rnode;
                  queue.push(rid);
                }
              }
              return null;
            };

            const parentContainer = findParentContainer(currentNode.id);
            if (parentContainer) {
              const getDescendantIds = (rootId: string) => {
                const descendants: string[] = [rootId];
                const queue = [rootId];
                const visited = new Set<string>();
                while (queue.length > 0) {
                  const currentId = queue.shift()!;
                  if (visited.has(currentId)) continue;
                  visited.add(currentId);
                  const children = mapNodes.filter(n => n.requires.includes(currentId));
                  for (const child of children) {
                    if (child.behavior !== 'container' && !child.id.endsWith('mastery')) {
                      descendants.push(child.id);
                      queue.push(child.id);
                    }
                  }
                }
                return descendants;
              };

              const familyIds = getDescendantIds(parentContainer.id);
              const familyNodes = mapNodes.filter(n => familyIds.includes(n.id));

              const familyQuizzes: any[] = [];
              familyNodes.forEach(fn => {
                const fQuizzes = getQuizzesForNode(fn, combinedPool, nodeMappings);
                familyQuizzes.push(...fQuizzes);
              });

              const seenIds = new Set<number>();
              const uniqueFamilyQuizzes = familyQuizzes.filter(q => {
                if (seenIds.has(q.id)) return false;
                seenIds.add(q.id);
                return true;
              });

              if (uniqueFamilyQuizzes.length > 0) {
                const completedCount = uniqueFamilyQuizzes.filter(q => isQuizDone(q)).length;
                const allDone = completedCount >= uniqueFamilyQuizzes.length;

                let hasActiveFamilyEffort = true;
                if (returnGrade) {
                  const gNum = parseInt(returnGrade, 10);
                  const baseQuizIds = (gNum >= 8)
                    ? getAlgebraQuizIds(combinedPool, nodeMappings)
                    : getArithmeticQuizIds(combinedPool, nodeMappings);

                  const hasGradeSpecificQuiz = uniqueFamilyQuizzes.some(q => !baseQuizIds.has(Number(q.id)));
                  const completedFreshBaseQuiz = uniqueFamilyQuizzes.some(q => {
                    const qId = Number(q.id);
                    return baseQuizIds.has(qId) && !tourStatus.seenMedals?.[qId];
                  });
                  hasActiveFamilyEffort = hasGradeSpecificQuiz || completedFreshBaseQuiz;
                }

                isFamilyComplete = allDone && !awardedUnits[parentContainer.id] && hasActiveFamilyEffort;
                console.log('[FamilyComplete] parent:', parentContainer.id, 'completed:', isFamilyComplete, completedCount, '/', uniqueFamilyQuizzes.length);
              }
            }
          } else {
            console.log('[NodeComplete] Missing data - combinedPool length is 0');
          }

          p = `&focusNode=${currentNode.id}&source=quiz${quizTitle ? `&quizTitle=${quizTitle}` : ''}&quizScore=${results?.progress?.score || 0}${isNodeComplete ? '&nodeCompleted=true' : ''}${isFamilyComplete ? '&familyCompleted=true' : ''}`;
        }
        const gradeParamStr = returnGrade ? `&grade=${returnGrade}` : '';
        const viewParam = originViewFromUrl ? `view=${originViewFromUrl}` : 'view=roadmap';
        setLocation(`/category/${categoryId}?${viewParam}${gradeParamStr}${p}`);
      } else if (isTraining && results?.quiz?.categoryId) {
        // Redirigir al dashboard con parámetro para reabrir el diálogo de entrenamiento
        setLocation(`/dashboard?reopenTraining=${results.quiz.categoryId}`);
      } else {
        const categoryId = returnCategoryId;
        const gradeParamStr = returnGrade ? `&grade=${returnGrade}` : '';
        const viewParam = originViewFromUrl ? `view=${originViewFromUrl}` : 'view=roadmap';
        if (categoryId) {
          setLocation(`/category/${categoryId}?${viewParam}${gradeParamStr}`);
        } else {
          // Fallback si no hay categoría
          setLocation('/dashboard');
        }
      }
    }
  };

  // Sync isVerified state from quiz data when results load
  useEffect(() => {
    if (results?.quiz && isVerified === null) {
      setIsVerified((results.quiz as any).isVerified ?? false);
    }
  }, [results?.quiz]);

  const verifyMutation = useMutation({
    mutationFn: async (quizId: number) => {
      const res = await fetch(`/api/quizzes/${quizId}/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVerified: !isVerified }),
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Error al verificar');
      return res.json();
    },
    onSuccess: (data) => {
      setIsVerified(data.isVerified);
      queryClient.invalidateQueries({ queryKey: ['/api/quizzes'] });
    },
  });

  const { data: feedback, isLoading: loadingFeedback } = useQuery({
    queryKey: ['quiz-feedback', progressId],
    queryFn: async () => {
      const res = await fetch(`/api/quiz-feedback/${progressId}`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!progressId,
  });

  const isLoading = loadingResults || loadingQuestions || loadingFeedback;

  useEffect(() => {
    window.scrollTo(0, 0);
    // Invalidate queries on mount as well to ensure latest progress if navigating via URL
    queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
    queryClient.invalidateQueries({ queryKey: ["/api/progress"] });
    queryClient.invalidateQueries({ queryKey: ["user-quizzes"] });
  }, [queryClient]);

  useEffect(() => {
    if (!isLoading && session?.userId && !session.tourStatus?.quizResults) {
      setTimeout(() => {
        startQuizResultsTour();
        fetch('/api/user/tour-seen', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tourType: 'quizResults' })
        });
      }, 1000);
    }
  }, [isLoading, session]);

  // Mark feedback as read when viewed by student
  useEffect(() => {
    if (results && feedback?.feedback && session?.userId && session.role === 'student' && !userId) {
      fetch(`/api/quiz-submissions/${progressId}/read`, {
        method: 'PATCH',
        credentials: 'include'
      }).catch(err => console.error('Error marking feedback as read:', err));
    }
  }, [results, feedback, session, progressId, userId]);

  const correctAnswers = results?.answers.filter((a) => a.isCorrect).length || 0;
  const totalQuestions = results?.answers.length || 0;
  const hasPendingAI = results?.answers.some(a => a.userResponse && a.answerId === null && !a.aiEvaluation);

  const formatTimeSpent = (seconds?: number | null) => {
    if (!seconds) return '0 s';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes === 0) return `${remainingSeconds} s`;
    return `${minutes} min ${remainingSeconds} s`;
  };

  const getCorrectAnswerContent = (answer: any): string | undefined => {
    // For training results, the options are embedded in the answer.question object
    if (isTraining && answer.question?.options) {
      const correctAnswer = answer.question.options.find((o: any) => o.isCorrect);
      return correctAnswer?.text;
    }
    
    if (!quizQuestions) return undefined;
    const fullQuestion = quizQuestions.find((q: any) => q.id === answer.question?.id);
    const correctAnswer = fullQuestion?.answers.find((a: any) => a.isCorrect);
    return correctAnswer?.content;
  };

  const renderContent = (content: string) => {
    if (!content) return null;
    // Split by both symmetric ¡...¡ and asymmetric ¡...! delimiters
    const parts = content.split(/(¡.*?¡|¡.*?!)/g);
    return parts.map((part, i) => {
      if (part.startsWith('¡') && (part.endsWith('¡') || part.endsWith('!'))) {
        // Extract content inside delimiters
        const mathContent = part.slice(1, -1);
        return <MathDisplay key={i} math={mathContent.trim()} inline />;
      } else {
        return <span key={i}>{part}</span>;
      }
    });
  };

  const preciseScore = totalQuestions > 0 ? ((correctAnswers / totalQuestions) * 10).toFixed(1) : "0.0";

  const sortedAnswers = useMemo(() => {
    if (!results?.answers) return [];
    return [...results.answers].sort((a, b) => (a.question?.id || a.questionId || 0) - (b.question?.id || b.questionId || 0));
  }, [results?.answers]);

  // Desglose por tema para simulacros creados desde nodos del mapa (variables.sourceTopic)
  const topicBreakdown = useMemo(() => {
    if (!sortedAnswers || sortedAnswers.length === 0) return [];
    const stats = new Map<string, { topic: string; correct: number; total: number }>();

    for (const answer of sortedAnswers) {
      const qId = answer.question?.id || answer.questionId;
      const fromAnswer = (answer.question as any)?.variables?.sourceTopic;
      const fromPool = quizQuestions?.find((q) => q.id === qId)?.variables?.sourceTopic;
      const topic = typeof fromAnswer === 'string' && fromAnswer.trim()
        ? fromAnswer.trim()
        : typeof fromPool === 'string' && fromPool.trim()
        ? fromPool.trim()
        : null;
      if (!topic) continue;

      const prev = stats.get(topic) || { topic, correct: 0, total: 0 };
      prev.total += 1;
      if (answer.isCorrect) prev.correct += 1;
      stats.set(topic, prev);
    }

    return Array.from(stats.values())
      .map((item) => ({
        ...item,
        pct: item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0,
      }))
      .sort((a, b) => a.pct - b.pct);
  }, [sortedAnswers, quizQuestions]);

  const handleDownloadResults = () => {
    if (!results) return;

    const headers = ['Pregunta', 'Tu Respuesta', 'Respuesta Correcta', 'Tiempo'];
    const rows = sortedAnswers.map((answer, index) => [
      `Pregunta ${index + 1}`,
      answer.answerDetails?.content || 'No respondida',
      getCorrectAnswerContent(answer) || 'No disponible',
      formatTimeSpent(answer.timeSpent)
    ]);

    rows.push([
      `Puntuación: ${preciseScore}/10`,
      `Correctas: ${correctAnswers}/${totalQuestions}`,
      `Tiempo total: ${formatTimeSpent(results.progress.timeSpent)}`,
      ''
    ]);

    const csvContent = [
      `Resultados: ${results.quiz?.title || 'Entrenamiento'}`,
      '',
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `resultados_${results.quiz.title.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const [showExplanation, setShowExplanation] = useState(false);
  const [currentExplanation, setCurrentExplanation] = useState<{
    questionId: number;
    question: string;
    correctAnswer: string;
    imageUrl?: string | null;
    studentAnswer?: string | null;
    isCorrect?: boolean;
  } | null>(null);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [premiumModalData, setPremiumModalData] = useState({
    title: "Desbloquea las Explicaciones Detalladas",
    description: "Accede al paso a paso con explicaciones matemáticas formales y resolución guiada suscribiéndote a AlanMath Premium."
  });

  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const handleOpenTheory = () => {
    if (!session?.isPremium) {
      setPremiumModalData({
        title: "Desbloquea Fórmulas y Conceptos Clave",
        description: "Accede a las fórmulas, resúmenes teóricos y propiedades del tema para repasar en cualquier momento con AlanMath Premium."
      });
      setShowPremiumModal(true);
      return;
    }
    setIsTheoryOpen(true);
  };

  const handleRequestExplanation = (
    questionId: number,
    question: string,
    correctAnswer: string,
    studentAnswer?: string | null,
    isCorrect?: boolean,
    imageUrl?: string | null
  ) => {
    if (!session?.isPremium) {
      setPremiumModalData({
        title: "Desbloquea las Explicaciones Detalladas",
        description: "Accede al paso a paso con explicaciones matemáticas formales y resolución guiada suscribiéndote a AlanMath Premium."
      });
      setShowPremiumModal(true);
      return;
    }
    const resolvedImage =
      imageUrl || quizQuestions?.find((q: any) => q.id === questionId)?.imageUrl || null;
    setCurrentExplanation({
      questionId,
      question,
      correctAnswer,
      imageUrl: resolvedImage,
      studentAnswer: studentAnswer ?? null,
      isCorrect,
    });
    setShowExplanation(true);
  };

  return (
    <div className="min-h-screen bg-slate-950 relative overflow-hidden">
      {/* Ambient Background */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="theme-results-orb-1 absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[100px]" />
        <div className="theme-results-orb-2 absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/10 rounded-full blur-[100px]" />
      </div>

      <div id="quizResults" className="container mx-auto px-4 py-8 max-w-4xl relative z-10">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center">
            <Button
              variant="ghost"
              size="icon"
              className="mr-4 text-slate-400 hover:text-white hover:bg-white/10 rounded-full"
              onClick={handleGoBack}
            >
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <h2 className="theme-results-title text-3xl font-bold text-white">Resultados</h2>
          </div>

          <div className="flex items-center gap-3">
            {/* Botón Fórmulas y Conceptos Clave */}
            {results?.quiz && (
              <button
                type="button"
                onClick={handleOpenTheory}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 border shadow-md cursor-pointer select-none",
                  isTheoryOpen
                    ? "bg-indigo-600 text-white shadow-[0_0_15px_rgba(99,102,241,0.5)] border-indigo-400"
                    : session?.isPremium
                      ? "bg-slate-900/90 text-indigo-300 border-indigo-500/40 hover:bg-indigo-950/90 hover:text-white hover:border-indigo-400 hover:shadow-[0_0_15px_rgba(99,102,241,0.3)]"
                      : "bg-slate-900/90 text-amber-300 border-amber-500/40 hover:bg-amber-500/20 hover:text-amber-100 hover:border-amber-400 hover:shadow-[0_0_15px_rgba(245,158,11,0.35)]"
                )}
                title={session?.isPremium ? "Repasar fórmulas y conceptos clave del cuestionario" : "Fórmulas y conceptos clave (Función Premium)"}
              >
                <BookOpen className={cn("h-4 w-4 shrink-0 transition-colors", session?.isPremium ? "text-indigo-400" : "text-amber-400")} />
                <span>Fórmulas</span>
                {!session?.isPremium && (
                  <Crown className="w-3.5 h-3.5 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.7)] ml-0.5" />
                )}
              </button>
            )}

            {/* Botón Verificar — visible solo para Alan (id=2) */}
            {session?.userId === 2 && results?.quiz.id && (
              <button
                onClick={() => verifyMutation.mutate(results.quiz.id)}
                disabled={verifyMutation.isPending}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all border ${isVerified
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                  }`}
              >
                {isVerified ? (
                  <><ShieldCheck className="h-4 w-4" /> Verificado</>
                ) : (
                  <><ShieldOff className="h-4 w-4" /> Verificar cuestionario</>
                )}
              </button>
            )}
            {[68, 69, 72, 73].includes(results?.quiz.id || 0) && (
              <Button
                onClick={() => {
                  if (!results) return;

                  // Calcular puntaje en escala 0-20 (el quiz es sobre 10)
                  const score = (results.answers.filter(a => a.isCorrect).length / results.answers.length) * 20;

                  // Determinar si es G1 (Lenguaje) o G2 (Matemáticas)
                  const field = [68, 69].includes(results.quiz.id) ? 'G1' : 'G2';

                  // Guardar resultado para que la encuesta lo procese
                  sessionStorage.setItem('quizResult', JSON.stringify({
                    field,
                    value: Math.round(score), // Redondear a entero
                    quizId: results.quiz.id
                  }));

                  // Volver a la encuesta
                  setLocation('/encuestapage');
                }}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg shadow-blue-500/20"
              >
                <BookOpen className="mr-2 h-4 w-4" />
                Volver a la Encuesta
              </Button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="animate-pulse">
            <Card className="mb-6 bg-slate-900/50 border-white/10">
              <CardContent className="p-6">
                <div className="h-64 bg-slate-800/50 rounded-xl"></div>
              </CardContent>
            </Card>
          </div>
        ) : results ? (
          <div className="space-y-8">
            {hasPendingAI && (
              <div className="p-6 rounded-2xl bg-blue-600/10 border border-blue-500/30 flex flex-col items-center text-center animate-in fade-in zoom-in duration-500">
                <div className="bg-blue-500/20 p-3 rounded-full mb-3 relative">
                  <Brain className="h-8 w-8 text-blue-400" />
                  <div className="absolute -top-1 -right-1">
                    <Loader2 className="h-4 w-4 text-blue-400 animate-spin" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-blue-300 mb-2">¡Cuestionario en revisión!</h3>
                <p className="text-slate-400 max-w-md">
                  Nuestra inteligencia artificial está evaluando tus respuestas abiertas.
                  Los resultados se actualizarán automáticamente en unos segundos.
                </p>
              </div>
            )}

            {/* Header Card */}
            <Card className={`theme-results-card bg-slate-900/50 border-white/10 backdrop-blur-xl shadow-2xl transition-opacity duration-500 ${hasPendingAI ? 'opacity-50' : 'opacity-100'}`}>
              <CardContent className="p-8">
                <div className="text-center mb-8">
                  <h3 className="text-2xl font-bold mb-3 text-white">{results.quiz.title}</h3>
                  {Number(preciseScore) >= 8.0 && (
                    <div className="theme-activequiz-adornment inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold border border-current/30 bg-current/10 [color:var(--color-primary)] mb-3 shadow-lg">
                      <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                      <span>¡Excelente Rendimiento!</span>
                    </div>
                  )}
                  <div>
                    <div className="inline-flex items-center bg-blue-500/10 text-blue-300 px-4 py-1.5 rounded-full text-sm border border-blue-500/20">
                      <Clock className="mr-2 h-4 w-4" />
                      Completado en {results.progress ? formatTimeSpent(results.progress.timeSpent) : '--'}
                    </div>
                  </div>
                </div>

                <div id="tour-score-summary" className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="theme-score-card bg-slate-800/50 rounded-2xl p-6 text-center border border-white/5 hover:border-blue-500/30 transition-colors group">
                    <div className="flex justify-center mb-3">
                      <div className="theme-trophy-badge p-3 bg-blue-500/10 rounded-full group-hover:bg-blue-500/20 transition-colors">
                        <Trophy className="h-6 w-6 text-blue-400" />
                      </div>
                    </div>
                    <div className="text-sm font-medium text-slate-400 mb-1">Puntuación</div>
                    <div className="text-4xl font-bold text-white">
                      <span className="theme-score-value">{preciseScore}</span><span className="text-xl text-slate-500">/10</span>
                    </div>
                  </div>

                  <div className="bg-slate-800/50 rounded-2xl p-6 text-center border border-white/5 hover:border-green-500/30 transition-colors group">
                    <div className="flex justify-center mb-3">
                      <div className="p-3 bg-green-500/10 rounded-full group-hover:bg-green-500/20 transition-colors">
                        <Target className="h-6 w-6 text-green-400" />
                      </div>
                    </div>
                    <div className="text-sm font-medium text-slate-400 mb-1">Aciertos</div>
                    <div className="text-4xl font-bold text-white">
                      {correctAnswers}<span className="text-xl text-slate-500">/{totalQuestions}</span>
                    </div>
                  </div>

                  <div className="bg-slate-800/50 rounded-2xl p-6 text-center border border-white/5 hover:border-purple-500/30 transition-colors group">
                    <div className="flex justify-center mb-3">
                      <div className="p-3 bg-purple-500/10 rounded-full group-hover:bg-purple-500/20 transition-colors">
                        <Timer className="h-6 w-6 text-purple-400" />
                      </div>
                    </div>
                    <div className="text-sm font-medium text-slate-400 mb-1">Tiempo/Pregunta</div>
                    <div className="text-4xl font-bold text-white">
                      {results.progress ? Math.floor((results.progress.timeSpent || 0) / totalQuestions / 60) : 0}
                      <span className="text-xl text-slate-500">
                        :{results.progress ? Math.floor((results.progress.timeSpent || 0) / totalQuestions % 60).toString().padStart(2, '0') : '00'}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {topicBreakdown.length > 0 && (
              <Card className="bg-slate-900/50 border-white/10 backdrop-blur-md">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-lg text-white flex items-center gap-2">
                      <Target className="w-5 h-5 text-amber-400" />
                      Desglose por Tema
                    </h4>
                    <span className="text-xs text-slate-400">
                      {topicBreakdown.length} tema(s) evaluados
                    </span>
                  </div>
                  <div className="space-y-3">
                    {topicBreakdown.map((item) => {
                      const status =
                        item.pct >= 80
                          ? { label: 'Dominado', text: 'text-emerald-300', badge: 'bg-emerald-500/15 border-emerald-500/30', bar: 'bg-emerald-500' }
                          : item.pct >= 60
                          ? { label: 'En progreso', text: 'text-amber-300', badge: 'bg-amber-500/15 border-amber-500/30', bar: 'bg-amber-500' }
                          : { label: 'Reforzar', text: 'text-red-300', badge: 'bg-red-500/15 border-red-500/30', bar: 'bg-red-500' };
                      return (
                        <div key={item.topic} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-3 text-sm">
                            <span className="font-medium text-slate-200 truncate">{item.topic}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono text-xs text-slate-300">
                                {item.correct}/{item.total} ({item.pct}%)
                              </span>
                              <span className={cn("text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border", status.badge, status.text)}>
                                {status.label}
                              </span>
                            </div>
                          </div>
                          <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={cn("h-full rounded-full transition-all duration-500", status.bar)}
                              style={{ width: `${item.pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            <h4 className="font-bold text-xl text-white px-2">Revisión de Preguntas</h4>

            <div className="space-y-6">
              {sortedAnswers.map((answer, index) => {
                const correctContent = getCorrectAnswerContent(answer);

                return (
                  <div key={answer.id} className="bg-slate-900/30 border border-white/5 rounded-2xl overflow-hidden backdrop-blur-sm">
                    <div className="bg-slate-900/80 p-4 flex justify-between items-center border-b border-white/5">
                      <div className="font-medium text-slate-300">Pregunta {index + 1}</div>
                      {answer.isCorrect ? (
                        <div className="text-green-400 font-medium flex items-center bg-green-500/10 px-3 py-1 rounded-full border border-green-500/20">
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Correcta
                        </div>
                      ) : (
                        <div className="text-red-400 font-medium flex items-center bg-red-500/10 px-3 py-1 rounded-full border border-red-500/20">
                          <XCircle className="h-4 w-4 mr-2" />
                          Incorrecta
                        </div>
                      )}
                    </div>

                    <div className="p-6">
                      <div className="mb-6 text-lg text-slate-200">
                        {renderContent(answer.question?.content || "Pregunta no disponible")}
                        {/* Display image if the question has one */}
                        {(() => {
                           const qId = answer.question?.id;
                           const fullQuestion = quizQuestions?.find((q: any) => q.id === qId);
                           const imageUrl = fullQuestion?.imageUrl || answer.question?.imageUrl;
                          if (imageUrl) {
                            return (
                              <div className="mt-4 flex justify-center">
                                <img src={imageUrl} alt="Imagen de la pregunta" className="max-w-full h-auto max-h-64 rounded-lg shadow-md border border-white/10" />
                              </div>
                            );
                          }
                          return null;
                        })()}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className={`border rounded-xl p-4 ${answer.isCorrect
                          ? 'bg-green-500/10 border-green-500/30'
                          : 'bg-red-500/10 border-red-500/30'
                          }`}>
                          <div className={`text-sm font-medium mb-2 ${answer.isCorrect ? 'text-green-400' : 'text-red-400'}`}>
                            Tu respuesta:
                          </div>
                          {answer.answerDetails ? (
                            <div className="text-slate-200">
                              {renderContent(answer.answerDetails.content)}
                            </div>
                          ) : answer.userResponse ? (
                            <div className="text-slate-200 italic">
                              {renderContent(answer.userResponse)}
                            </div>
                          ) : (
                            <span className="text-slate-500 italic">No respondida</span>
                          )}
                        </div>

                        {answer.isCorrect ? (
                          <div className="border rounded-xl p-4 bg-emerald-500/10 border-emerald-500/30 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <div className="text-sm font-medium text-emerald-400 flex items-center gap-1.5">
                                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                                  ¡Acierto confirmado!
                                </div>
                                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                                  <Crown className="w-3 h-3 text-amber-400" />
                                  Premium
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 leading-relaxed">
                                Revisa el procedimiento matemático formal y compara los pasos de resolución.
                              </p>
                            </div>
                            <div className="pt-3 flex justify-end">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  handleRequestExplanation(
                                    answer.question?.id || 0,
                                    answer.question?.content || '',
                                    correctContent || answer.answerDetails?.content || '',
                                    answer.answerDetails?.content || answer.userResponse || null,
                                    true,
                                    answer.question?.imageUrl || null
                                  )
                                }
                                className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 hover:text-white transition-all text-xs font-semibold gap-1.5"
                              >
                                <BookOpen className="h-3.5 w-3.5" />
                                Ver procedimiento
                                {!session?.isPremium && (
                                  <Crown className="w-3 h-3 text-amber-300 ml-0.5" />
                                )}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="border rounded-xl p-4 bg-green-500/10 border-green-500/30">
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="text-sm font-medium mb-2 text-green-400">
                                  Respuesta correcta:
                                </div>
                                {correctContent ? (
                                  <div className="text-slate-200">
                                    {renderContent(correctContent)}
                                  </div>
                                ) : (
                                  <span className="text-slate-500">
                                    {loadingQuestions ? 'Cargando...' : 'No disponible'}
                                  </span>
                                )}
                              </div>
                              <Button
                                id="tour-explanation-button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  handleRequestExplanation(
                                    answer.question?.id || 0,
                                    answer.question?.content || '',
                                    correctContent || '',
                                    answer.answerDetails?.content || answer.userResponse || null,
                                    false,
                                    answer.question?.imageUrl || null
                                  )
                                }
                                className="ml-2 border-white/10 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white transition-colors text-xs font-semibold gap-1.5 shrink-0"
                              >
                                <BookOpen className="h-4 w-4" />
                                Explicación
                                {!session?.isPremium && (
                                  <Crown className="w-3 h-3 text-amber-300 ml-0.5" />
                                )}
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>

                      {answer.aiEvaluation && (
                        <div className="mt-4 p-4 rounded-xl bg-blue-500/5 border border-blue-500/20">
                          <div className="flex items-center gap-2 text-blue-400 font-semibold mb-2">
                            <BookOpen className="h-4 w-4" />
                            Evaluación por IA
                          </div>
                          <div className="text-slate-300 text-sm italic">
                            {renderContent(answer.aiEvaluation.feedback || answer.aiEvaluation.explanation || (typeof answer.aiEvaluation === 'string' ? answer.aiEvaluation : ''))}
                          </div>
                        </div>
                      )}


                    </div>
                  </div>
                );
              })}
            </div>

            {!loadingFeedback && (
              <Card className="mt-8 border border-purple-500/30 bg-purple-500/5 backdrop-blur-sm">
                <CardContent className="p-6">
                  <h4 className="text-lg font-semibold mb-3 text-purple-400">Comentarios del profesor</h4>
                  {feedback?.feedback ? (
                    <div className="text-slate-300 whitespace-pre-wrap bg-purple-500/10 p-4 rounded-xl border border-purple-500/20">
                      {feedback.feedback}
                    </div>
                  ) : (
                    <p className="text-slate-500 italic">Tu profesor aún no ha enviado comentarios.</p>
                  )}
                </CardContent>
              </Card>
            )}

            <div className="flex justify-center mt-8 pb-8">
              <Button
                className="flex items-center bg-white text-slate-900 hover:bg-slate-200 px-6 py-6 text-lg h-auto rounded-xl shadow-lg transition-all transform hover:scale-105"
                onClick={handleDownloadResults}
              >
                <Download className="mr-3 h-5 w-5" />
                Descargar resultados
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 text-slate-500">
            No se encontraron resultados.
          </div>
        )}

        {showExplanation && currentExplanation && (
          <ExplanationModal
            questionId={currentExplanation.questionId}
            question={currentExplanation.question}
            correctAnswer={currentExplanation.correctAnswer}
            quizTitle={results?.quiz.title || 'Matemáticas'}
            imageUrl={currentExplanation.imageUrl}
            studentAnswer={currentExplanation.studentAnswer}
            isCorrect={currentExplanation.isCorrect}
            onClose={() => setShowExplanation(false)}
          />
        )}

        <PremiumUpgradeModal
          open={showPremiumModal}
          onOpenChange={setShowPremiumModal}
          title={premiumModalData.title}
          description={premiumModalData.description}
        />

        {/* Panel Lateral Deslizable: Fórmulas y Conceptos Clave */}
        <Sheet open={isTheoryOpen} onOpenChange={setIsTheoryOpen}>
          <SheetContent 
            side="right" 
            overlayClassName="z-[190] bg-black/60 backdrop-blur-sm"
            className="w-full sm:max-w-xl md:max-w-2xl bg-slate-950/95 border-l border-white/10 text-slate-100 p-0 flex flex-col shadow-2xl backdrop-blur-2xl z-[200]"
          >
            {/* Header del Sheet */}
            <div className="p-6 border-b border-white/10 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500/20 to-purple-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-400 shadow-lg shadow-indigo-500/10 shrink-0">
                  <BookOpen className="w-5 h-5 text-indigo-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-white tracking-tight truncate">
                      Fórmulas y Conceptos Clave
                    </h3>
                    <Badge variant="outline" className="bg-indigo-500/10 border-indigo-500/30 text-indigo-300 text-[10px] px-1.5 py-0 font-medium">
                      Repaso Teórico
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-400 truncate mt-0.5">
                    {results?.quiz?.title || "Cuestionario de Matemáticas"}
                  </p>
                </div>
              </div>
            </div>

            {/* Contenido scrolleable */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {results?.quiz?.theoryNotes && results.quiz.theoryNotes.trim().length > 0 ? (
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-200 text-xs flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <span>
                      Guía condensada y fórmulas de apoyo para afianzar tus conocimientos y repasar los conceptos fundamentales evaluados.
                    </span>
                  </div>
                  <div className="bg-slate-900/60 p-6 rounded-2xl border border-white/5 shadow-inner">
                    <AIMarkdown 
                      content={results.quiz.theoryNotes} 
                      className="prose-invert text-slate-200 text-sm leading-relaxed max-w-none [&_h1]:text-white [&_h2]:text-white [&_h3]:text-indigo-200 [&_h3]:font-bold [&_h3]:text-base [&_h3]:mt-6 [&_h3]:mb-2 [&_hr]:border-white/10 [&_hr]:my-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1.5 [&_strong]:text-indigo-300 [&_blockquote]:border-l-2 [&_blockquote]:border-indigo-400 [&_blockquote]:bg-indigo-500/10 [&_blockquote]:py-2 [&_blockquote]:px-4 [&_blockquote]:rounded-r-xl [&_p]:my-2.5 [&_.katex]:text-indigo-200 [&_.katex-display]:my-3 [&_.katex-display]:overflow-x-auto [&_.katex-display]:py-1" 
                    />
                  </div>
                </div>
              ) : (
                /* Estado amigable cuando aún no hay fórmulas cargadas */
                <div className="flex flex-col items-center justify-center text-center py-10 px-4 space-y-6">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/30 via-purple-500/20 to-amber-500/20 blur-2xl rounded-full" />
                    <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-tr from-slate-900 to-indigo-950 border border-indigo-500/30 flex items-center justify-center shadow-xl">
                      <Sparkles className="w-10 h-10 text-indigo-400 animate-pulse" />
                    </div>
                  </div>

                  <div className="space-y-2 max-w-md">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
                      <Clock className="w-3.5 h-3.5" />
                      Próximamente disponible
                    </div>
                    <h4 className="text-xl font-bold text-white">
                      Fórmulas y Conceptos en Preparación
                    </h4>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      Estamos redactando el formulario condensado y las definiciones teóricas para este cuestionario (<span className="text-indigo-300 font-medium">{results?.quiz?.title}</span>).
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer con botón de cerrar */}
            <div className="p-4 border-t border-white/10 bg-slate-900/50 flex justify-end shrink-0">
              <Button 
                variant="ghost"
                size="sm"
                className="h-9 px-4 text-xs font-semibold rounded-xl border border-white/15 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white hover:border-white/30 transition-all shadow-md active:scale-95"
                onClick={() => setIsTheoryOpen(false)}
              >
                Cerrar Guía
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}

export default QuizResults;