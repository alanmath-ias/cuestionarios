// Definiciones de tipos para la aplicación


export interface User {
  id: number;
  username: string;
  name: string;
  email?: string | null;
  role?: string;
  createdAt?: Date;
  tourStatus?: Record<string, any>;
  hintCredits?: number;
  isImpersonating?: boolean;
}

export interface Category {
  id: number;
  name: string;
  description: string;
  colorClass?: string;
  youtubeLink?: string | null; // Opcional y puede ser null
  sortOrder?: number;
  assignedGrades?: string[];
}

export interface Quiz {
  id: number;
  title: string;
  description: string;
  categoryId: number;
  subcategoryId: number;
  timeLimit: number;
  difficulty: string;
  totalQuestions: number;
  isPublic: boolean | null;
  sortOrder?: number;
  isVerified?: boolean | null;
  youtubeLink?: string | null;
}
export interface Question {
  id: number;
  content: string;
  type: string;
  quizId: number;
  difficulty: number;
  points: number;
  variables?: Record<string, number>;
  imageUrl?: string; // 👈 nueva propiedad opcional
  answers?: Answer[];
}


export interface Answer {
  id: number;
  content: string;
  questionId: number;
  isCorrect: boolean;
  explanation?: string | null;
}

export interface StudentProgress {
  id: number;
  userId: number;
  quizId: number;
  status: 'not_started' | 'in_progress' | 'completed';
  score: number | null;
  completedQuestions: number | null;
  timeSpent: number | null;
  completedAt: Date | null;
}

export interface StudentAnswer {
  id: number;
  progressId: number;
  questionId: number;
  answerId: number | null;
  isCorrect: boolean | null;
  timeSpent: number | null;
  variables?: Record<string, number>;
}


export type UserQuiz = {
  id: number;
  title: string;
  categoryId: number;
  difficulty: string;
  status?: "not_started" | "in_progress" | "completed"; // Puede ser opcional
  reviewed?: boolean;
  completedQuestions?: number;
};

// Tipo para la subcategoría (basado en tu schema de Drizzle)
export interface Subcategory {
  id: number
  name: string
  description: string | null
  categoryId: number
  colorClass?: string | null
  youtube_sublink?: string | null
  sortOrder?: number
}


export interface RoadmapNode {
  id: string | number;
  title: string;
  description: string;
  status: 'locked' | 'available' | 'completed' | 'partial';
  type: 'subcategory' | 'quiz'; // This 'type' field is existing. I should rename the new one or reuse?
  // User's map data has 'type' as difficulty/category ('basic' | 'critical').
  // RoadmapNode has 'type' as 'subcategory' | 'quiz'.
  // I will add mapType and mapBehavior to avoid conflict, or check usage.
  // The existing 'type' in RoadmapNode seems unused in logic? 
  // Let's add specific props for the visual style.
  nodeType?: 'basic' | 'critical' | 'evaluation' | 'applied';
  behavior?: 'container' | 'quiz_list';
  progress?: number;
  hasContent?: boolean;
  onClick: () => void;
}
