import { hashPassword } from "./password-utils.js";
import { sanitizeGradesForCategory } from "../shared/subject-grades.js";
import {
  users, categories, quizzes, questions, answers, studentProgress, studentAnswers,
  type User, type InsertUser,
  type Category, type InsertCategory,
  type Quiz, type InsertQuiz,
  type Question, type InsertQuestion,
  type Answer, type InsertAnswer,
  type StudentProgress, type InsertStudentProgress,
  type StudentAnswer, type InsertStudentAnswer,
  questionReports, type QuestionReport, type InsertQuestionReport,
  passwordResetTokens, type PasswordResetToken, type InsertPasswordResetToken,
  chiquiResults, chiquiHistory, trainingResults, trainingHistory,
  type TrainingResult, type InsertTrainingResult, type TrainingHistory, type InsertTrainingHistory,
  notifications, type Notification, notificationsRelations,
  duels, friendships,
  messages, type Message, type InsertMessage,
  managedChallenges, managedChallengeParticipants,
  type ManagedChallenge, type InsertManagedChallenge,
  type ManagedChallengeParticipant, type InsertManagedChallengeParticipant
} from "../shared/schema.js";

import { db, DbClient } from "./db.js";
import { eq, and, desc, asc, inArray, sql, ilike, or, isNotNull, isNull, gte, lt, gt } from "drizzle-orm";
import { IStorage } from "./storage.js";
import { userQuizzes } from "../shared/schema.js";
import { drizzle } from "drizzle-orm/postgres-js";
import type { QuizResult } from "../shared/quiz-types.js";
import type { QuizAnswerResult } from "../shared/quiz-types.js";

//chat gpt calificaciones
import { quizSubmissions } from "../shared/schema.js";
import { quizFeedback } from "../shared/schema.js";

//chat gpt dashboard personalizado
import { userCategories } from "../shared/schema.js";
import { subcategories, type Subcategory } from "../shared/schema.js";
import { parents, nodeContentMappings, type NodeContentMapping, type InsertNodeContentMapping } from "../shared/schema.js";
import bcrypt from 'bcryptjs';
import { Child } from '../shared/quiz-types.js'; // Ajusta la ruta
import { Pool } from 'pg';

interface QuizWithRelations extends Quiz {
  category?: Category | null;
  subcategory?: Subcategory | null;
}

export function toUtcIsoString(dateInput: string | Date | null | undefined): string | null {
  if (!dateInput) return null;
  if (dateInput instanceof Date) return dateInput.toISOString();
  const str = String(dateInput).trim();
  if (!str) return null;
  if (str.endsWith('Z') || /[+\-]\d{2}(:?\d{2})?$/.test(str)) return str;
  return str.replace(' ', 'T') + 'Z';
}

export class DatabaseStorage implements IStorage {
  constructor(private readonly db: DbClient) { }

  async updateCategory(id: number, category: Partial<Category>): Promise<Category> {
    const result = await this.db.update(categories)
      .set(category)
      .where(eq(categories.id, id))
      .returning();
    return result[0];
  }

  async deleteCategory(id: number): Promise<void> {
    await this.db.delete(categories).where(eq(categories.id, id));
  }
  //subcategory methods
  async getAllSubcategories() {
    return this.db
      .select({
        id: subcategories.id,
        name: subcategories.name,
        description: subcategories.description,
        categoryId: subcategories.categoryId,
        youtube_sublink: subcategories.youtube_sublink,
        sortOrder: subcategories.sortOrder,
      })
      .from(subcategories)
      .leftJoin(categories, eq(subcategories.categoryId, categories.id));
  }

  async getSubcategoriesByCategory(categoryId: number) {
    return this.db
      .select({
        id: subcategories.id,
        name: subcategories.name,
        description: subcategories.description,
        categoryId: subcategories.categoryId,
        youtube_sublink: subcategories.youtube_sublink,
        sortOrder: subcategories.sortOrder,
      })
      .from(subcategories)
      .where(eq(subcategories.categoryId, categoryId));
  }

  async getSubcategory(id: number) {
    const [result] = await this.db
      .select({
        id: subcategories.id,
        name: subcategories.name,
        description: subcategories.description,
        categoryId: subcategories.categoryId,
        youtube_sublink: subcategories.youtube_sublink,
        sortOrder: subcategories.sortOrder,
      })
      .from(subcategories)
      .where(eq(subcategories.id, id));
    return result;
  }

  async createSubcategory({ name, categoryId, description, youtube_sublink }: { name: string; categoryId: number; description?: string; youtube_sublink?: string | null }) {
    return this.db
      .insert(subcategories)
      .values({ name, categoryId, description, youtube_sublink, sortOrder: 0 })
      .returning();
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const result = await this.db.insert(categories).values({
      ...category,
      sortOrder: category.sortOrder ?? 0
    }).returning();
    return result[0];
  }

  async getCategories(): Promise<Category[]> {
    return this.db.select().from(categories).orderBy(asc(categories.sortOrder));
  }

  async getCategory(id: number): Promise<Category | undefined> {
    const result = await this.db.select().from(categories).where(eq(categories.id, id));
    return result.length > 0 ? result[0] : undefined;
  }


  async deleteSubcategory(id: number): Promise<void> {
    await this.db.delete(subcategories).where(eq(subcategories.id, id));
  }

  async updateSubcategory(id: number, name: string, description?: string, youtube_sublink?: string | null) {
    await this.db
      .update(subcategories)
      .set({ name, description, youtube_sublink })
      .where(eq(subcategories.id, id));
  }

  //Entrenamiento por subcategorias:
  async getTrainingQuestionsByCategoryAndSubcategory(categoryId: number, subcategoryId: number) {
    //console.log('ðŸ” Verificando quizzes para:', { categoryId, subcategoryId });

    const quizzesInCategoryAndSubcategory = await this.db
      .select({ id: quizzes.id })
      .from(quizzes)
      .where(
        and(
          eq(quizzes.categoryId, categoryId),
          eq(quizzes.subcategoryId, subcategoryId)
        )
      )
      .catch(err => {
        console.error('âŒ Error en consulta quizzes:', err);
        throw err;
      });

    //console.log('ðŸ“Š Quizzes encontrados:', quizzesInCategoryAndSubcategory);

    if (quizzesInCategoryAndSubcategory.length === 0) {
      console.warn('âš ï¸ No hay quizzes para:', { categoryId, subcategoryId });
      return [];
    }

    const quizIds = quizzesInCategoryAndSubcategory.map(q => q.id);

    // 2. Obtener preguntas asociadas a esos quizzes
    const questionsList = await this.db
      .select({
        id: questions.id,
        content: questions.content,
        type: questions.type,
        difficulty: questions.difficulty,
        points: questions.points,
        quizId: questions.quizId, // Asegurarnos de incluir quizId
      })
      .from(questions)
      .where(inArray(questions.quizId, quizIds));

    if (questionsList.length === 0) {
      return [];
    }

    // 3. Obtener opciones de student_answers
    const questionIds = questionsList.map(q => q.id);
    const optionsRaw = await this.db
      .select({
        id: answers.id,
        questionId: answers.questionId,
        text: answers.content,
        isCorrect: answers.isCorrect,
      })
      .from(answers)
      .where(inArray(answers.questionId, questionIds));

    // 4. Asociar opciones a cada pregunta
    const questionsWithOptions = questionsList.map(q => ({
      ...q,
      options: optionsRaw
        .filter(opt => opt.questionId === q.id)
        .map(opt => ({
          id: opt.id,
          text: opt.text,
          isCorrect: opt.isCorrect,
        })),
    }));

    // 5. Aleatorizar y limitar según la categoría
    let limit = 10;
    if (categoryId === 1 || categoryId === 2) { // Aritmética / Álgebra/Trigonometría
      limit = 12;
    } else if ([4, 5, 19].includes(categoryId)) { // Física / Cálculo / Estadística (4=Diferencial, 5=Integral, 19=Estadística)
      limit = 10;
    }

    return questionsWithOptions
      .sort(() => 0.5 - Math.random())
      .slice(0, limit);
  }


  // Quiz methods
  /*async getQuizzes(): Promise<Quiz[]> {
    return await this.db.select().from(quizzes);
  }*///esta funcionaba perfecto antes de la navegacion con subcategorias
  async getQuizzes(): Promise<QuizWithRelations[]> {
    const results = await this.db.select({
      id: quizzes.id,
      title: quizzes.title,
      description: quizzes.description,
      categoryId: quizzes.categoryId,
      subcategoryId: quizzes.subcategoryId,
      timeLimit: quizzes.timeLimit,
      difficulty: quizzes.difficulty,
      totalQuestions: quizzes.totalQuestions,
      isPublic: quizzes.isPublic,
      isVerified: quizzes.isVerified,
      category: categories,
      subcategory: subcategories,
      url: quizzes.url,
      sortOrder: quizzes.sortOrder,
      isAiGenerated: quizzes.isAiGenerated,
      createdByUserId: quizzes.createdByUserId,
      theoryNotes: quizzes.theoryNotes,
      youtubeLink: quizzes.youtubeLink,
    })
      .from(quizzes)
      .leftJoin(categories, eq(quizzes.categoryId, categories.id))
      .leftJoin(subcategories, eq(quizzes.subcategoryId, subcategories.id))
      .orderBy(asc(quizzes.sortOrder));

    return results;
  }

  async getQuizzesBySubcategory(subcategoryId: number): Promise<Quiz[]> {
    return await this.db.select()
      .from(quizzes)
      .where(eq(quizzes.subcategoryId, subcategoryId))
      .orderBy(asc(quizzes.sortOrder));
  }

  async getPublicQuizzes(): Promise<Quiz[]> {
    return await this.db.select().from(quizzes).where(eq(quizzes.isPublic, true));
  }

  async getQuizzesByCategory(categoryId: number, userId?: number): Promise<any[]> {
    if (!userId) {
      const baseQuizzes = await this.db.select().from(quizzes).where(eq(quizzes.categoryId, categoryId)).orderBy(asc(quizzes.sortOrder));
      const mappings = await this.db.select().from(nodeContentMappings).where(eq(nodeContentMappings.mapId, categoryId));
      const guestQuizIds = new Set<number>();
      mappings.forEach(m => {
        const qIds = m.additionalQuizzes as number[] || [];
        qIds.forEach(id => guestQuizIds.add(id));
      });
      
      let guestQuizzes: any[] = [];
      if (guestQuizIds.size > 0) {
        guestQuizzes = await this.db.select().from(quizzes).where(inArray(quizzes.id, Array.from(guestQuizIds)));
      }
      
      const combined = [...baseQuizzes, ...guestQuizzes];
      const seenIds = new Set();
      const results = combined.filter(q => {
        if (seenIds.has(q.id)) return false;
        seenIds.add(q.id);
        return true;
      });
      results.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      return results;
    }

    // 1. Get base quizzes in category
    const baseQuizzes = await this.db
      .select()
      .from(quizzes)
      .leftJoin(studentProgress, and(
        eq(quizzes.id, studentProgress.quizId),
        eq(studentProgress.userId, userId)
      ))
      .leftJoin(userQuizzes, and(
        eq(quizzes.id, userQuizzes.quizId),
        eq(userQuizzes.userId, userId)
      ))
      .where(eq(quizzes.categoryId, categoryId))
      .orderBy(asc(quizzes.sortOrder));

    // 2. Get Guest Quizzes from nodeContentMappings
    const mappings = await this.db
      .select()
      .from(nodeContentMappings)
      .where(eq(nodeContentMappings.mapId, categoryId));

    const guestQuizIds = new Set<number>();
    mappings.forEach(m => {
      const qIds = m.additionalQuizzes as number[] || [];
      qIds.forEach(id => guestQuizIds.add(id));
    });

    // 3. Fetch Guest Quizzes if any
    let guestResults: any[] = [];
    if (guestQuizIds.size > 0) {
      guestResults = await this.db
        .select()
        .from(quizzes)
        .leftJoin(studentProgress, and(
          eq(quizzes.id, studentProgress.quizId),
          eq(studentProgress.userId, userId)
        ))
        .leftJoin(userQuizzes, and(
          eq(quizzes.id, userQuizzes.quizId),
          eq(userQuizzes.userId, userId)
        ))
        .where(inArray(quizzes.id, Array.from(guestQuizIds)));
    }

    // Combine and deduplicate
    const combined = [...baseQuizzes, ...guestResults];
    const seenIds = new Set();
    const results = combined.filter(row => {
      if (seenIds.has(row.quizzes.id)) return false;
      seenIds.add(row.quizzes.id);
      return true;
    });

    // Sort combined results by sortOrder
    results.sort((a, b) => (a.quizzes.sortOrder || 0) - (b.quizzes.sortOrder || 0));

    return results.map(row => {
      const quiz = row.quizzes;
      const progress = row.student_progress;
      const assignment = row.user_quizzes;

      let status = 'optional';
      if (progress?.status === 'completed') {
        status = 'completed';
      } else if (assignment) {
        status = 'pending';
      }
      return {
        ...quiz,
        userStatus: status,
        score: progress?.score,
        timeSpent: progress?.timeSpent,
        completedAt: toUtcIsoString(progress?.completedAt),
        progressId: progress?.id,
        subcategoryId: quiz.subcategoryId, // Added to support map filtering
        responseMode: assignment?.responseMode || progress?.responseMode || 'multiple_choice'
      };
    });
  }

  async getQuiz(id: number): Promise<Quiz | undefined> {
    const result = await this.db.select().from(quizzes).where(eq(quizzes.id, id));
    return result.length > 0 ? result[0] : undefined;
  }

  async createQuiz(quiz: InsertQuiz): Promise<Quiz> {
    const result = await this.db.insert(quizzes).values(quiz).returning();
    return result[0];
  }

  async updateQuiz(id: number, quiz: Partial<Quiz>): Promise<Quiz> {
    const result = await this.db.update(quizzes)
      .set(quiz)
      .where(eq(quizzes.id, id))
      .returning();
    return result[0];
  }

  async deleteQuiz(id: number): Promise<void> {
    await this.db.transaction(async (tx) => {
      // 1. Limpiar respuestas de estudiantes asociadas a este quiz
      // (Buscamos progresos de este quiz y borramos sus respuestas)
      await tx.delete(studentAnswers).where(
        inArray(
          studentAnswers.progressId,
          tx.select({ id: studentProgress.id }).from(studentProgress).where(eq(studentProgress.quizId, id))
        )
      ).catch(() => { }); // Ignorar si no hay nada que borrar

      // 2. Limpiar feedback y entregas
      await tx.delete(quizFeedback).where(
        inArray(
          quizFeedback.progressId,
          tx.select({ id: studentProgress.id }).from(studentProgress).where(eq(studentProgress.quizId, id))
        )
      ).catch(() => { });

      await tx.delete(quizSubmissions).where(eq(quizSubmissions.quizId, id));

      // 3. Limpiar progresos y asignaciones
      await tx.delete(studentProgress).where(eq(studentProgress.quizId, id));
      await tx.delete(userQuizzes).where(eq(userQuizzes.quizId, id));
      await tx.delete(questionReports).where(eq(questionReports.quizId, id));

      // 4. Limpiar opciones de respuestas de las preguntas
      await tx.delete(answers).where(
        inArray(
          answers.questionId,
          tx.select({ id: questions.id }).from(questions).where(eq(questions.quizId, id))
        )
      ).catch(() => { });

      // 5. Limpiar preguntas
      await tx.delete(questions).where(eq(questions.quizId, id));

      // 6. Finalmente borrar el cuestionario
      await tx.delete(quizzes).where(eq(quizzes.id, id));
    });
  }

  //chat gpt cuestionarios a usuarios

  async getUsers(): Promise<User[]> {
    return this.db.select().from(users);
  }

  async getUser(id: number): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(eq(users.id, id));
    return result.length > 0 ? result[0] : undefined;
  }

  async getAllUsers(): Promise<User[]> {
    return this.getUsers();
  }

  async getUserById(id: number): Promise<User | undefined> {
    return this.getUser(id);
  }

  async updateUserCredits(id: number, credits: number): Promise<User> {
    const [updatedUser] = await this.db
      .update(users)
      .set({ hintCredits: Math.max(0, credits) })
      .where(eq(users.id, id))
      .returning();

    if (!updatedUser) {
      throw new Error(`User with id ${id} not found`);
    }

    return updatedUser;
  }

  async updateUserSubscription(userId: number, status: string, plan: string, endDate: string): Promise<User> {
    const [updatedUser] = await this.db
      .update(users)
      .set({
        subscriptionStatus: status,
        subscriptionPlan: plan,
        subscriptionEndDate: endDate,
      })
      .where(eq(users.id, userId))
      .returning();

    if (!updatedUser) {
      throw new Error(`User with id ${userId} not found`);
    }

    return updatedUser;
  }

  async getUserQuizzes(userId: number): Promise<Quiz[]> {
    const result = await this.db
      .select()
      .from(quizzes)
      .innerJoin(studentProgress, eq(quizzes.id, studentProgress.quizId))
      .where(eq(studentProgress.userId, userId));

    // Como devuelve un array de objetos con .quizzes y .studentProgress, sacamos solo los quices
    return result.map(row => row.quizzes);
  }

  async assignQuizToUser(userId: number, quizId: number, responseMode?: string) {
    try {
      await this.db.insert(userQuizzes).values({
        userId,
        quizId,
        responseMode: responseMode || 'multiple_choice'
      }).onConflictDoNothing();
    } catch (error) {
      console.error("DB Error in assignQuizToUser:", error);
      throw error;
    }
  }


  async removeQuizFromUser(userId: number, quizId: number) {
    await this.db.delete(userQuizzes).where(
      and(eq(userQuizzes.userId, userId), eq(userQuizzes.quizId, quizId))
    );
  }

  async updateUserQuizMode(userId: number, quizId: number, mode: string): Promise<void> {
    await this.db.update(userQuizzes)
      .set({ responseMode: mode })
      .where(and(eq(userQuizzes.userId, userId), eq(userQuizzes.quizId, quizId)));
  }


  async getUsersAssignedToQuiz(quizId: number) {
    const result = await this.db
      .select()
      .from(userQuizzes)
      .where(eq(userQuizzes.quizId, quizId));
    return result;
  }



  //fin chat gpt cuestionarios a usuarios

  //chat gpt dashboar personalizado
  async getCategoriesByUserId(userId: number) {
    const result = await this.db
      .select({
        id: categories.id,
        name: categories.name,
        description: categories.description,
        colorClass: categories.colorClass,
        youtubeLink: categories.youtubeLink,
        sortOrder: categories.sortOrder,
        assignedGrades: userCategories.assignedGrades,
      })
      .from(userCategories)
      .innerJoin(categories, eq(userCategories.categoryId, categories.id))
      .where(eq(userCategories.userId, userId))
      .orderBy(asc(categories.sortOrder), asc(categories.id));

    return result.map((r) => ({
      ...r,
      assignedGrades: Array.isArray(r.assignedGrades) ? r.assignedGrades : [],
    }));
  }

  async updateUserCategories(
    userId: number,
    categoryIds: number[],
    categoryGrades?: Record<string | number, string[]>
  ): Promise<void> {
    const cleanIds = Array.from(
      new Set(categoryIds.map(Number).filter((id) => Number.isFinite(id) && id > 0))
    );
    await this.db.transaction(async (tx) => {
      const existingRows = await tx
        .select({
          categoryId: userCategories.categoryId,
          assignedGrades: userCategories.assignedGrades,
        })
        .from(userCategories)
        .where(eq(userCategories.userId, userId));
      const prevGradesByCat = new Map<number, string[]>(
        existingRows.map((r) => [r.categoryId, Array.isArray(r.assignedGrades) ? r.assignedGrades : []])
      );

      await tx.delete(userCategories).where(eq(userCategories.userId, userId));
      if (cleanIds.length > 0) {
        await tx.insert(userCategories).values(
          cleanIds.map((categoryId) => {
            const rawGrades =
              categoryGrades && Object.prototype.hasOwnProperty.call(categoryGrades, categoryId)
                ? categoryGrades[categoryId]
                : categoryGrades && Object.prototype.hasOwnProperty.call(categoryGrades, String(categoryId))
                  ? categoryGrades[String(categoryId)]
                  : prevGradesByCat.get(categoryId) || [];
            return {
              userId,
              categoryId,
              assignedGrades: sanitizeGradesForCategory(categoryId, rawGrades),
            };
          })
        );
      }
    });
  }

  async getQuizzesByUserId(userId: number) {
    // Aliases to avoid column name collision
    const cat = categories;
    const sub = subcategories;

    const result = await this.db
      .select({
        id: quizzes.id,
        title: quizzes.title,
        categoryId: quizzes.categoryId,
        categoryName: cat.name,
        subcategoryId: quizzes.subcategoryId,
        subcategoryName: sub.name,
        difficulty: quizzes.difficulty,
        status: studentProgress.status,
        reviewed: quizSubmissions.reviewed,
        readByStudent: quizSubmissions.readByStudent,
        progressId: studentProgress.id,
        completedQuestions: sql<number>`(SELECT COUNT(DISTINCT question_id) FROM student_answers WHERE student_answers.progress_id = ${studentProgress.id})`.mapWith(Number),
        score: studentProgress.score,
        timeSpent: studentProgress.timeSpent,
        completedAt: studentProgress.completedAt,
        url: quizzes.url,
        feedback: quizFeedback.feedback,
        totalQuestions: quizzes.totalQuestions,
        description: quizzes.description,
        responseMode: userQuizzes.responseMode,
        progressResponseMode: studentProgress.responseMode,
        isAiGenerated: quizzes.isAiGenerated,
      })
      .from(quizzes)
      .leftJoin(cat, eq(quizzes.categoryId, cat.id))
      .leftJoin(sub, eq(quizzes.subcategoryId, sub.id))
      .leftJoin(userQuizzes, and(
        eq(userQuizzes.quizId, quizzes.id),
        eq(userQuizzes.userId, userId)
      ))
      .leftJoin(studentProgress, and(
        eq(studentProgress.userId, userId),
        eq(studentProgress.quizId, quizzes.id)
      ))
      .leftJoin(quizSubmissions, eq(quizSubmissions.progressId, studentProgress.id))
      .leftJoin(quizFeedback, eq(quizFeedback.progressId, studentProgress.id))
      .where(or(
        isNotNull(userQuizzes.quizId),
        isNotNull(studentProgress.id),
        and(
          eq(quizzes.createdByUserId, userId),
          eq(quizzes.isAiGenerated, true),
          isNull(quizzes.subcategoryId)
        )
      ));

    // Deduplicate by quiz id, prioritizing completed status
    const uniqueResult = Array.from(
      result.reduce((map, item) => {
        const existing = map.get(item.id);
        if (!existing) {
          map.set(item.id, item);
        } else {
          // Priority: Completed > In Progress > Not Started
          const getPriority = (status: string | null) => {
            if (status === 'completed') return 3;
            if (status === 'in_progress') return 2;
            return 1;
          };

          const existingPriority = getPriority(existing.status);
          const currentPriority = getPriority(item.status);

          if (currentPriority > existingPriority) {
            // If upgrading status (e.g. In Progress -> Completed), preserve the highest completedQuestions count
            // This handles cases where the completed record might have 0 questions (due to a bug) but an in_progress record has valid count
            const merged = { ...item };
            if ((merged.completedQuestions || 0) < (existing.completedQuestions || 0)) {
              merged.completedQuestions = existing.completedQuestions;
            }
            map.set(item.id, merged);
          } else if (currentPriority === existingPriority) {
            // Tie-breaking:
            // If completed, pick latest completedAt
            if (item.status === 'completed') {
              const existingDate = existing.completedAt ? new Date(existing.completedAt).getTime() : 0;
              const currentDate = item.completedAt ? new Date(item.completedAt).getTime() : 0;
              if (currentDate > existingDate) {
                map.set(item.id, item);
              }
            }
            // If in_progress or null
            else {
              // Prioritize higher completedQuestions
              const currentQuestions = item.completedQuestions || 0;
              const existingQuestions = existing.completedQuestions || 0;

              if (currentQuestions > existingQuestions) {
                map.set(item.id, item);
              } else if (currentQuestions === existingQuestions) {
                // Fallback to latest progressId (latest attempt)
                if ((item.progressId || 0) > (existing.progressId || 0)) {
                  map.set(item.id, item);
                }
              }
            }
          }
        }
        return map;
      }, new Map<number, typeof result[0]>()).values()
    );

    return uniqueResult.map(q => ({
      ...q,
      completedAt: toUtcIsoString(q.completedAt),
      userStatus: q.status === 'completed' ? 'completed' : 'pending',
      responseMode: q.progressResponseMode || q.responseMode || 'multiple_choice'
    }));
  }


  //fin chat gpt dashboard

  // Question methods
  async getQuestionsByQuiz(quizId: number): Promise<Question[]> {
    return await this.db.select().from(questions).where(eq(questions.quizId, quizId)).orderBy(asc(questions.id));
  }

  async getQuestion(id: number): Promise<Question | undefined> {
    const result = await this.db.select().from(questions).where(eq(questions.id, id));
    return result.length > 0 ? result[0] : undefined;
  }

  async createQuestion(question: InsertQuestion): Promise<Question> {
    const result = await this.db.insert(questions).values(question).returning();
    return result[0];
  }

  async updateQuestion(id: number, question: Partial<Question>): Promise<Question> {
    const result = await this.db.update(questions)
      .set(question)
      .where(eq(questions.id, id))
      .returning();
    return result[0];
  }

  async updateQuestionExplanation(id: number, explanation: string): Promise<Question> {
    const [updatedQuestion] = await db
      .update(questions)
      .set({ explanation })
      .where(eq(questions.id, id))
      .returning();

    if (!updatedQuestion) {
      throw new Error("Question not found");
    }

    return updatedQuestion;
  }

  async deleteQuestion(id: number): Promise<void> {
    await this.db.delete(questions).where(eq(questions.id, id));
  }

  // Answer methods
  async getAnswersByQuestion(questionId: number): Promise<Answer[]> {
    return await this.db.select().from(answers).where(eq(answers.questionId, questionId));
  }

  async getAnswer(id: number): Promise<Answer | undefined> {
    const result = await this.db.select().from(answers).where(eq(answers.id, id));
    return result.length > 0 ? result[0] : undefined;
  }

  async createAnswer(answer: InsertAnswer): Promise<Answer> {
    const result = await this.db.insert(answers).values(answer).returning();
    return result[0];
  }

  async updateAnswer(id: number, answer: Partial<Answer>): Promise<Answer> {
    const result = await this.db.update(answers)
      .set(answer)
      .where(eq(answers.id, id))
      .returning();
    return result[0];
  }

  async deleteAnswer(id: number): Promise<void> {
    await this.db.delete(answers).where(eq(answers.id, id));
  }

  // Student Progress methods
  async getStudentProgress(userId: number): Promise<StudentProgress[]> {
    return await this.db.select().from(studentProgress).where(eq(studentProgress.userId, userId));
  }

  async getStudentProgressByQuiz(userId: number, quizId: number): Promise<StudentProgress | undefined> {
    const result = await this.db.select().from(studentProgress).where(
      and(
        eq(studentProgress.userId, userId),
        eq(studentProgress.quizId, quizId)
      )
    );
    return result.length > 0 ? result[0] : undefined;
  }

  async getStudentProgressById(id: number): Promise<StudentProgress | undefined> {
    const result = await this.db.select().from(studentProgress).where(eq(studentProgress.id, id));
    return result[0];
  }

  async createStudentProgress(progress: InsertStudentProgress): Promise<StudentProgress> {
    const insertData = {
      ...progress,
      completedAt: progress.completedAt
        ? new Date(progress.completedAt).toISOString()
        : null
    };

    if (!progress.responseMode) {
      const [assignment] = await this.db.select()
        .from(userQuizzes)
        .where(and(eq(userQuizzes.userId, progress.userId), eq(userQuizzes.quizId, progress.quizId)));
      if (assignment) {
        insertData.responseMode = assignment.responseMode;
      }
    }

    const result = await this.db.insert(studentProgress)
      .values(insertData)
      .returning();

    return result[0];
  }

  async updateStudentProgress(id: number, progress: Partial<StudentProgress>): Promise<StudentProgress> {
    // 1. Prepare update data
    const updateData: any = { ...progress };

    // Handle completedAt conversion only if it's defined
    if (progress.completedAt !== undefined) {
      updateData.completedAt = progress.completedAt
        ? new Date(progress.completedAt).toISOString()
        : null;
    }

    // 2. Fetch current progress to prevent regression
    const [currentProgress] = await this.db
      .select()
      .from(studentProgress)
      .where(eq(studentProgress.id, id));

    if (currentProgress) {
      // Prevent reverting from 'completed' to 'in_progress'
      if (currentProgress.status === 'completed' && progress.status === 'in_progress') {
        delete updateData.status;
        delete updateData.completedAt; // Don't touch completion date either
        delete updateData.score; // Don't overwrite score with partial update
      }

      // If we are completing, ensure we don't lose the date
      if (updateData.status === 'completed' && !updateData.completedAt && !currentProgress.completedAt) {
        updateData.completedAt = new Date().toISOString();
      }
    }

    const result = await this.db.update(studentProgress)
      .set(updateData)
      .where(eq(studentProgress.id, id))
      .returning();

    return result[0];
  }

  async deleteStudentProgress(id: number): Promise<void> {
    await this.db.delete(studentAnswers).where(eq(studentAnswers.progressId, id));
    await this.db.delete(quizFeedback).where(eq(quizFeedback.progressId, id));
    await this.db.delete(quizSubmissions).where(eq(quizSubmissions.progressId, id));
    await this.db.delete(studentProgress).where(eq(studentProgress.id, id));
  }

  async updateProgressScore(progressId: number, score: number): Promise<void> {
    await this.db.transaction(async (tx) => {
      // 1. Update studentProgress
      await tx.update(studentProgress)
        .set({ score: score })
        .where(eq(studentProgress.id, progressId));

      // 2. Update quizSubmissions (if exists)
      await tx.update(quizSubmissions)
        .set({ score: score })
        .where(eq(quizSubmissions.progressId, progressId));
    });
  }

  async getStudentAnswersByProgress(progressId: number): Promise<StudentAnswer[]> {
    return await this.db.select().from(studentAnswers).where(eq(studentAnswers.progressId, progressId));
  }

  async createStudentAnswer(answer: InsertStudentAnswer): Promise<StudentAnswer> {
    // Check if answer already exists for this progress and question
    const existingAnswer = await this.db.select()
      .from(studentAnswers)
      .where(and(
        eq(studentAnswers.progressId, answer.progressId),
        eq(studentAnswers.questionId, answer.questionId)
      ))
      .limit(1);

    if (existingAnswer.length > 0) {
      // Update existing answer
      const result = await this.db.update(studentAnswers)
        .set(answer)
        .where(eq(studentAnswers.id, existingAnswer[0].id))
        .returning();
      return result[0];
    } else {
      // Insert new answer
      const result = await this.db.insert(studentAnswers).values(answer).returning();
      return result[0];
    }
  }

  async getQuizResults(progressId: number): Promise<QuizResult | null> {
    type ProgressWithRelations = {
      id: number;
      userId: number;
      quizId: number;
      status: 'not_started' | 'in_progress' | 'completed';
      score?: number;
      completedQuestions: number;
      timeSpent?: number;
      completedAt?: string | null;
      hintsUsed: number;
      isMini: boolean | null;
      assignedQuestionIds: unknown;
      responseMode: string;
      quiz: Quiz;
      answers: Array<{
        id: number;
        progressId: number;
        questionId: number;
        answerId: number | null;
        userResponse: string | null;
        isCorrect: boolean;
        variables: Record<string, number>;
        timeSpent: number;
        aiEvaluation: any;
        question: {
          id: number;
          content: string;
          type: string;
          difficulty: number;
          variables: Record<string, number>;
          quizId: number;
          points: number;
          imageUrl: string | null;
          explanation: string | null;
          hint1: string | null;
          hint2: string | null;
          hint3: string | null;
        };
        answerDetails: {
          id: number;
          questionId: number;
          content: string;
          isCorrect: boolean;
          explanation: string | null;
        } | null;
      }>;
    };

    const progressWithRelations = await this.db.query.studentProgress.findFirst({
      where: eq(studentProgress.id, progressId),
      with: {
        quiz: {
          columns: {
            id: true,
            title: true,
            description: true,
            categoryId: true,
            timeLimit: true,
            difficulty: true,
            totalQuestions: true,
            isPublic: true,
            subcategoryId: true,
            url: true,
            sortOrder: true,
            isVerified: true,
            isAiGenerated: true,
            createdByUserId: true
          }
        },
        answers: {
          with: {
            question: true,
            answerDetails: true
          }
        }
      }
    }) as unknown as ProgressWithRelations | null;

    if (!progressWithRelations || !progressWithRelations.answers) return null;

    const enrichedAnswers: QuizAnswerResult[] = await Promise.all(
      progressWithRelations.answers.map(async (answer): Promise<QuizAnswerResult> => {
        const correctAnswer = await this.db.query.answers.findFirst({
          where: and(
            eq(answers.questionId, answer.questionId),
            eq(answers.isCorrect, true)
          )
        }) ?? null;

        return {
          ...answer,
          question: answer.question,
          answerDetails: answer.answerDetails,
          correctAnswer
        };
      })
    );

    // Sort answers by question ID so they always match the quiz question sequence
    enrichedAnswers.sort((a, b) => (a.question?.id || a.questionId || 0) - (b.question?.id || b.questionId || 0));

    return {
      progress: {
        id: progressWithRelations.id,
        userId: progressWithRelations.userId,
        quizId: progressWithRelations.quizId,
        status: progressWithRelations.status,
        score: progressWithRelations.score ?? null,
        completedQuestions: progressWithRelations.completedQuestions,
        timeSpent: progressWithRelations.timeSpent ?? null,
        completedAt: progressWithRelations.completedAt ?? null,
        hintsUsed: progressWithRelations.hintsUsed,
        isMini: progressWithRelations.isMini ?? false,
        assignedQuestionIds: progressWithRelations.assignedQuestionIds ?? null,
        responseMode: progressWithRelations.responseMode
      },
      quiz: progressWithRelations.quiz,
      answers: enrichedAnswers
    };
  }

  async saveQuizFeedback({ progressId, text }: { progressId: string; text: string }) {
    try {
      // First delete any existing feedback for this progressId to avoid duplicates
      // and ensure we only have the latest one
      await this.db
        .delete(quizFeedback)
        .where(eq(quizFeedback.progressId, Number(progressId)));

      // Then insert the new feedback
      await this.db.insert(quizFeedback).values({
        progressId: Number(progressId),
        feedback: text,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error("❌ Error al insertar feedback:", err);
      throw err;
    }
  }

  async getQuizFeedback(progressId: number) {
    const [feedback] = await this.db
      .select()
      .from(quizFeedback)
      .where(eq(quizFeedback.progressId, progressId));
    return feedback;
  }


  async getAllProgresses() {
    const progresses = await this.db.select().from(studentProgress);
    return progresses;
  }

  //chat gpt metodos para adminquizresults:
  /*async getProgressById(progressId: number) {
    return await this.db.query.studentProgress.findFirst({
      where: (p, { eq }) => eq(p.id, progressId),
    });
  }*/



  async getStudentAnswers(progressId: number) {
    return await this.db
      .select({
        id: studentAnswers.id,
        questionId: studentAnswers.questionId,
        questionContent: questions.content,
        answerId: studentAnswers.answerId,
        answerContent: answers.content,
        answerExplanation: answers.explanation,
        isCorrect: studentAnswers.isCorrect,
        timeSpent: studentAnswers.timeSpent,
      })
      .from(studentAnswers)
      .leftJoin(questions, eq(studentAnswers.questionId, questions.id))
      .leftJoin(answers, eq(studentAnswers.answerId, answers.id))
      .where(eq(studentAnswers.progressId, progressId));
  }

  async markSubmissionAsReviewed(progressId: number) {
    await this.db
      .update(quizSubmissions)
      .set({ reviewed: true })
      .where(eq(quizSubmissions.progressId, progressId));
  }

  async markSubmissionAsReadByStudent(progressId: number) {
    await this.db
      .update(quizSubmissions)
      .set({ readByStudent: true })
      .where(eq(quizSubmissions.progressId, progressId));
  }

  async deleteSubmissionByProgressId(progressId: number) {
    await this.db
      .delete(quizSubmissions)
      .where(eq(quizSubmissions.progressId, progressId));
  }

  //Metodo para dashboard del admin:
  async countAssignedQuizzes() {
    const result = await this.db.select({ count: sql`count(*)` })
      .from(userQuizzes);
    return Number(result[0].count);
  }

  async countCompletedQuizzes() {
    const result = await this.db.select({ count: sql`count(*)` })
      .from(studentProgress)
      .where(eq(studentProgress.status, 'completed'));
    return Number(result[0].count);
  }

  async countPendingReview() {
    const result = await this.db.select({ count: sql`count(*)` })
      .from(quizSubmissions)
      .where(eq(quizSubmissions.reviewed, false));
    return Number(result[0].count);
  }

  async countPendingReports() {
    const result = await this.db.select({ count: sql`count(*)` })
      .from(questionReports)
      .where(and(eq(questionReports.status, 'pending'), or(eq(questionReports.isSaved, false), isNull(questionReports.isSaved))));
    return Number(result[0].count);
  }

  async getRecentPendingSubmissions() {
    // Fetch more results to allow for deduplication
    const rawResults = await this.db
      .select({
        id: quizSubmissions.id,
        userId: users.id, // Need userId for deduplication
        userName: users.name,
        quizId: quizzes.id, // Need quizId for deduplication
        quizTitle: quizzes.title,
        submittedAt: quizSubmissions.completedAt,
        progressId: studentProgress.id,
      })
      .from(quizSubmissions)
      .innerJoin(studentProgress, eq(quizSubmissions.progressId, studentProgress.id))
      .innerJoin(users, eq(quizSubmissions.userId, users.id))
      .innerJoin(quizzes, eq(quizSubmissions.quizId, quizzes.id))
      .where(eq(quizSubmissions.reviewed, false))
      .orderBy(desc(quizSubmissions.completedAt))
      .limit(50); // Fetch more to filter duplicates

    // Deduplicate: keep only the latest submission per user per quiz
    const uniqueSubmissions = new Map();

    for (const sub of rawResults) {
      const key = `${sub.userId}-${sub.quizId}`;
      if (!uniqueSubmissions.has(key)) {
        uniqueSubmissions.set(key, sub);
      }
    }

    // Convert back to array and take top 5
    return Array.from(uniqueSubmissions.values()).slice(0, 5);
  }
  async getUserProgressSummary() {
    const allUsers = await this.db.select().from(users);

    const summaries = await Promise.all(
      allUsers.map(async (user) => {
        const assignedQuizzes = await this.db
          .select({ quizId: userQuizzes.quizId })
          .from(userQuizzes)
          .where(eq(userQuizzes.userId, user.id));

        const quizIds = assignedQuizzes.map((q) => q.quizId);

        const progresses = await this.db
          .select({ status: studentProgress.status })
          .from(studentProgress)
          .where(eq(studentProgress.userId, user.id));

        const completed = progresses.filter((p) => p.status === 'completed').length;
        const assigned = quizIds.length;
        const pending = assigned - completed;

        return {
          userId: user.id,
          name: user.name,
          assigned,
          completed,
          pending,
        };
      })
    );

    return summaries;
  }

  async getStudentsAtRisk(limit: number = 5) {
    // Definición de "En Riesgo": Nota <= 7.0

    const lowScores = await this.db
      .select({
        userId: studentProgress.userId,
        userName: users.name,
        quizTitle: quizzes.title,
        score: studentProgress.score,
        completedAt: studentProgress.completedAt,
        subcategoryId: quizzes.subcategoryId, // Added subcategoryId
      })
      .from(studentProgress)
      .innerJoin(users, eq(studentProgress.userId, users.id))
      .innerJoin(quizzes, eq(studentProgress.quizId, quizzes.id))
      .where(and(
        eq(studentProgress.status, 'completed'),
        sql`${studentProgress.score} <= 7.0`
      ))
      .orderBy(desc(studentProgress.completedAt))
      .limit(limit);

    return lowScores;
  }

  async getStudentHistoryBySubcategory(userId: number, subcategoryId: number) {
    return await this.db
      .select({
        quizId: quizzes.id,
        quizTitle: quizzes.title,
        score: studentProgress.score,
        completedAt: studentProgress.completedAt,
        progressId: studentProgress.id,
      })
      .from(studentProgress)
      .innerJoin(quizzes, eq(studentProgress.quizId, quizzes.id))
      .where(and(
        eq(studentProgress.userId, userId),
        eq(quizzes.subcategoryId, subcategoryId),
        eq(studentProgress.status, 'completed')
      ))
      .orderBy(desc(studentProgress.completedAt));
  }

  async getRecentActivity(limit: number = 10) {
    const activity = await this.db
      .select({
        id: studentProgress.id,
        userId: studentProgress.userId,
        userName: users.name,
        quizTitle: quizzes.title,
        status: studentProgress.status,
        score: studentProgress.score,
        completedAt: studentProgress.completedAt,
      })
      .from(studentProgress)
      .innerJoin(users, eq(studentProgress.userId, users.id))
      .innerJoin(quizzes, eq(studentProgress.quizId, quizzes.id))
      .where(eq(studentProgress.status, 'completed')) // Solo mostrar completados por ahora para reducir ruido
      .orderBy(desc(studentProgress.completedAt))
      .limit(limit);

    return activity;
  }

  async searchUsers(query: string, excludeUserId?: number, allowedUserIds?: number[]): Promise<any[]> {
    if (!query) return [];
    if (allowedUserIds !== undefined && allowedUserIds.length === 0) return [];
    const searchPattern = `%${query}%`;

    let conditions: any = and(
      eq(users.role, "student"),
      or(
        ilike(users.name, searchPattern),
        ilike(users.username, searchPattern)
      )
    );

    if (excludeUserId) {
      conditions = and(conditions, sql`${users.id} != ${excludeUserId}`);
    }
    if (allowedUserIds !== undefined) {
      conditions = and(conditions, inArray(users.id, allowedUserIds));
    }

    return await this.db
      .select({
        id: users.id,
        name: users.name,
        username: users.username,
        role: users.role,
        avatar: users.avatar,
        duelWins: users.duelWins,
      })
      .from(users)
      .where(conditions)
      .limit(20);
  }

  async searchQuizzes(query: string, userId?: number): Promise<any[]> {
    if (!query) return [];
    const searchPattern = `%${query}%`;

    if (!userId) {
      return await this.db
        .select()
        .from(quizzes)
        .where(
          or(
            ilike(quizzes.title, searchPattern),
            ilike(quizzes.description, searchPattern)
          )
        )
        .limit(10);
    }

    const results = await this.db
      .select()
      .from(quizzes)
      .leftJoin(studentProgress, and(
        eq(quizzes.id, studentProgress.quizId),
        eq(studentProgress.userId, userId)
      ))
      .leftJoin(userQuizzes, and(
        eq(quizzes.id, userQuizzes.quizId),
        eq(userQuizzes.userId, userId)
      ))
      .where(
        or(
          ilike(quizzes.title, searchPattern),
          ilike(quizzes.description, searchPattern)
        )
      )
      .limit(10);

    return results.map(row => {
      const quiz = row.quizzes;
      const progress = row.student_progress;
      const assignment = row.user_quizzes;

      let status = 'optional';
      if (progress?.status === 'completed') {
        status = 'completed';
      } else if (assignment) {
        status = 'pending';
      }
      return {
        ...quiz,
        userStatus: status,
        score: progress?.score,
        timeSpent: progress?.timeSpent,
        completedAt: progress?.completedAt,
        progressId: progress?.id
      };
    });
  }

  async registerParentWithChild(
    parent: { username: string, password: string, name: string, email: string },
    child: { username: string, password: string, name: string, email: string }
  ) {
    // Validar que los usernames no existan
    const [existingParent] = await this.db.select().from(users).where(eq(users.username, parent.username));
    const [existingChild] = await this.db.select().from(users).where(eq(users.username, child.username));

    if (existingParent || existingChild) {
      throw new Error('Nombre de usuario ya está en uso');
    }

    // Insertar hijo
    const [childUser] = await this.db.insert(users).values({
      username: child.username,
      password: hashPassword(child.password),
      name: child.name,
      email: child.email,
      role: 'student'
    }).returning();

    // Insertar padre
    const [parentUser] = await this.db.insert(users).values({
      username: parent.username,
      password: hashPassword(parent.password),
      name: parent.name,
      email: parent.email,
      role: 'parent'
    }).returning();

    // Enlazar en tabla parents
    await this.db.insert(parents).values({
      name: parent.name,
      userId: parentUser.id,
      childId: childUser.id,
    });

    return { success: true, parentId: parentUser.id, childId: childUser.id };
  }

  async createParent(parentData: { name: string, userId: number, childId?: number | null, requestedChildName?: string | null }): Promise<void> {
    await this.db.insert(parents).values({
      name: parentData.name,
      userId: parentData.userId,
      childId: parentData.childId,
      requestedChildName: parentData.requestedChildName
    });
  }

  async updateParentChild(parentId: number, childId: number): Promise<void> {
    await this.db
      .update(parents)
      .set({ childId })
      .where(eq(parents.userId, parentId));
  }

  async getChildByParentId(parentId: number): Promise<Child | null> {
    try {
      const result = await this.db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          requestedChildName: parents.requestedChildName,
        })
        .from(parents)
        .leftJoin(users, eq(parents.childId, users.id))
        .where(eq(parents.userId, parentId));

      if (result.length === 0) return null;

      const row = result[0];
      return {
        id: row.id || 0,
        name: row.name || '',
        email: row.email || '',
        requestedChildName: row.requestedChildName
      };
    } catch (error) {
      console.error('Error en getChildByParentId:', error);
      throw new Error('Failed to get child by parent ID');
    }
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(ilike(users.username, username));
    return result.length > 0 ? result[0] : undefined;
  }

  async createUser(user: InsertUser): Promise<User> {
    const result = await this.db.insert(users).values(user).returning();
    return result[0];
  }

  async updateUser(id: number, user: Partial<User>): Promise<User> {
    const result = await this.db.update(users)
      .set(user)
      .where(eq(users.id, id))
      .returning();
    return result[0];
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(eq(users.googleId, googleId));
    return result.length > 0 ? result[0] : undefined;
  }

  async updateUserGoogleId(userId: number, googleId: string): Promise<void> {
    await this.db.update(users)
      .set({ googleId })
      .where(eq(users.id, userId));
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(ilike(users.email, email));
    return result.length > 0 ? result[0] : undefined;
  }

  async deleteUser(id: number): Promise<void> {
    if (Number(id) === 1 || Number(id) === 2) {
      throw new Error("Esta cuenta está protegida y no puede eliminarse.");
    }
    // 1. Limpiar respuestas de todos sus progresos
    await this.db.delete(studentAnswers).where(
      inArray(
        studentAnswers.progressId,
        this.db.select({ id: studentProgress.id }).from(studentProgress).where(eq(studentProgress.userId, id))
      )
    );
    // 2. Limpiar feedback y entregas de todos sus progresos
    await this.db.delete(quizFeedback).where(
      inArray(
        quizFeedback.progressId,
        this.db.select({ id: studentProgress.id }).from(studentProgress).where(eq(studentProgress.userId, id))
      )
    );
    await this.db.delete(quizSubmissions).where(eq(quizSubmissions.userId, id));

    // 3. Limpiar historial y resultados especiales
    await this.db.delete(chiquiResults).where(eq(chiquiResults.userId, id));
    await this.db.delete(chiquiHistory).where(eq(chiquiHistory.userId, id));
    await this.db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, id));
    await this.db.delete(questionReports).where(eq(questionReports.userId, id));

    // 4. Limpiar asignaciones y categorías
    await this.db.delete(studentProgress).where(eq(studentProgress.userId, id));
    await this.db.delete(userQuizzes).where(eq(userQuizzes.userId, id));
    await this.db.delete(userCategories).where(eq(userCategories.userId, id));

    // 5. Gestión de relaciones familiares (Padre / Hijo)
    // Si el usuario eliminado es un estudiante con padre, desvincularlo (childId = null) para que el padre no pierda su cuenta ni su ficha
    await this.db.update(parents)
      .set({ childId: null })
      .where(eq(parents.childId, id));
    // Si el usuario eliminado es un padre, limpiar su registro de la tabla parents
    await this.db.delete(parents).where(eq(parents.userId, id));

    // 6. Nullificar referencias fromId en notificaciones de OTROS usuarios que apuntaban a este usuario.
    //    No se borran esas notificaciones (pertenecen al receptor), solo se elimina la referencia al emisor.
    await this.db.update(notifications)
      .set({ fromId: null } as any)
      .where(eq(notifications.fromId as any, id));

    // 7. Borrar el usuario finalmente (CASCADE DB limpia el resto: friendships, messages, duels, etc.)
    await this.db.delete(users).where(eq(users.id, id));
  }


  async saveQuizSubmission(submission: { userId: number; quizId: number; score: number; progressId: number }): Promise<void> {
    // Check if submission already exists for this progressId
    const existing = await this.db.query.quizSubmissions.findFirst({
      where: eq(quizSubmissions.progressId, submission.progressId)
    });

    if (existing) {
      // Update existing submission
      await this.db
        .update(quizSubmissions)
        .set({
          score: submission.score,
          completedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(quizSubmissions.id, existing.id));
    } else {
      // Insert new submission
      await this.db.insert(quizSubmissions).values({
        userId: submission.userId,
        quizId: submission.quizId,
        score: submission.score,
        progressId: submission.progressId,
      });
    }
  }

  async getQuizSubmissionsForAdmin(): Promise<any[]> {
    const results = await this.db
      .select({
        submissionId: quizSubmissions.id,
        userId: quizSubmissions.userId,
        userName: users.name,
        quizId: quizSubmissions.quizId,
        quizTitle: quizzes.title,
        score: quizSubmissions.score,
        completedAt: quizSubmissions.completedAt,
        reviewed: quizSubmissions.reviewed,
        progressId: quizSubmissions.progressId,
        timeSpent: studentProgress.timeSpent,
      })
      .from(quizSubmissions)
      .leftJoin(users, eq(quizSubmissions.userId, users.id))
      .leftJoin(quizzes, eq(quizSubmissions.quizId, quizzes.id))
      .leftJoin(studentProgress, eq(quizSubmissions.progressId, studentProgress.id))
      .orderBy(desc(quizSubmissions.completedAt));

    return results.map(row => ({
      progress: {
        id: row.progressId,
        userId: row.userId,
        timeSpent: row.timeSpent,
        score: row.score,
      },
      quiz: {
        id: row.quizId,
        title: row.quizTitle,
      },
      user: {
        id: row.userId,
        name: row.userName,
      },
      completedAt: row.completedAt,
      reviewed: row.reviewed,
    }));
  }

  async getAllQuizSubmissions(): Promise<any[]> {
    const results = await this.db
      .select({
        submissionId: quizSubmissions.id,
        userId: quizSubmissions.userId,
        userName: users.name,
        quizId: quizSubmissions.quizId,
        quizTitle: quizzes.title,
        score: quizSubmissions.score,
        completedAt: quizSubmissions.completedAt,
        reviewed: quizSubmissions.reviewed,
        progressId: quizSubmissions.progressId,
        timeSpent: studentProgress.timeSpent,
      })
      .from(quizSubmissions)
      .leftJoin(users, eq(quizSubmissions.userId, users.id))
      .leftJoin(quizzes, eq(quizSubmissions.quizId, quizzes.id))
      .leftJoin(studentProgress, eq(quizSubmissions.progressId, studentProgress.id))
      .orderBy(desc(quizSubmissions.completedAt));

    return results.map(row => ({
      progress: {
        id: row.progressId,
        userId: row.userId,
        timeSpent: row.timeSpent,
        score: row.score,
      },
      quiz: {
        id: row.quizId,
        title: row.quizTitle,
      },
      user: {
        id: row.userId,
        name: row.userName,
      },
      completedAt: row.completedAt,
      reviewed: row.reviewed,
    }));
  }



  async backfillQuizSubmissions(): Promise<void> {
    const completedProgress = await this.db.select()
      .from(studentProgress)
      .where(eq(studentProgress.status, 'completed'));

    for (const progress of completedProgress) {
      const existing = await this.db.select()
        .from(quizSubmissions)
        .where(eq(quizSubmissions.progressId, progress.id));

      if (existing.length === 0) {
        await this.db.insert(quizSubmissions).values({
          userId: progress.userId,
          quizId: progress.quizId,
          progressId: progress.id,
          score: progress.score || 0,
          completedAt: progress.completedAt || new Date().toISOString(),
          reviewed: false
        });
      }
    }
  }

  async updateUserHintCredits(userId: number, credits: number): Promise<void> {
    await this.db
      .update(users)
      .set({ hintCredits: Math.max(0, credits) })
      .where(eq(users.id, userId));
  }

  async updateQuestionHints(questionId: number, hints: { hint1?: string, hint2?: string, hint3?: string, explanation?: string }): Promise<void> {
    // Remove undefined values to avoid UNDEFINED_VALUE error in postgres.js
    const cleanHints = Object.fromEntries(
      Object.entries(hints).filter(([_, v]) => v !== undefined)
    );

    if (Object.keys(cleanHints).length === 0) return;

    await this.db
      .update(questions)
      .set(cleanHints)
      .where(eq(questions.id, questionId));
  }

  async updateUserTourStatus(userId: number, tourType: string): Promise<void> {
    const user = await this.getUser(userId);
    if (!user) return;

    const currentStatus = (user.tourStatus as Record<string, boolean>) || {};
    const newStatus = { ...currentStatus, [tourType]: true };

    await this.db
      .update(users)
      .set({ tourStatus: newStatus })
      .where(eq(users.id, userId));
  }

  // Question Reports
  async createQuestionReport(report: InsertQuestionReport): Promise<QuestionReport> {
    const result = await this.db.insert(questionReports).values(report).returning();
    await this.db.update(users).set({ totalReports: sql`${users.totalReports} + 1` }).where(eq(users.id, report.userId));
    return result[0];
  }

  async getQuestionReports(): Promise<QuestionReport[]> {
    return await this.db
      .select()
      .from(questionReports)
      .where(or(eq(questionReports.isSaved, false), isNull(questionReports.isSaved)))
      .orderBy(desc(questionReports.createdAt));
  }

  async getUserReports(userId: number): Promise<any[]> {
    const rawReports = await this.db.select().from(questionReports).where(eq(questionReports.userId, userId)).orderBy(desc(questionReports.createdAt));

    // Enrich reports with full details
    const detailedReports = await Promise.all(
      rawReports.map(report => this.getQuestionReportDetails(report.id))
    );

    return detailedReports.filter(Boolean);
  }

  async updateQuestionReportStatus(id: number, status: string): Promise<QuestionReport> {
    const result = await this.db
      .update(questionReports)
      .set({ status })
      .where(eq(questionReports.id, id))
      .returning();
    return result[0];
  }

  async updateQuestionReport(id: number, data: Partial<InsertQuestionReport>, userId: number): Promise<QuestionReport> {
    const result = await this.db
      .update(questionReports)
      .set({ ...data, status: "pending" }) // Reset status to pending when edited
      .where(and(eq(questionReports.id, id), eq(questionReports.userId, userId)))
      .returning();

    if (result.length === 0) {
      throw new Error("Reporte no encontrado o no tienes permiso para editarlo");
    }
    return result[0];
  }

  async deleteQuestionReport(id: number, userId?: number): Promise<void> {
    const conditions = userId ? and(eq(questionReports.id, id), eq(questionReports.userId, userId)) : eq(questionReports.id, id);
    await this.db.delete(questionReports).where(conditions);
  }

  async rewardAndResolveReport(reportId: number, credits: number): Promise<void> {
    await this.db.transaction(async (tx) => {
      const reportList = await tx.select().from(questionReports).where(eq(questionReports.id, reportId));
      if (reportList.length > 0) {
        const report = reportList[0];
        if (report.status !== 'resolved' && credits > 0) {
          await tx.update(users)
            .set({ hintCredits: sql`GREATEST(0, ${users.hintCredits} + ${credits})` })
            .where(eq(users.id, report.userId));
        }
        await tx.update(questionReports).set({ status: 'resolved' }).where(eq(questionReports.id, reportId));
      }
    });
  }

  async getQuestionReportDetails(id: number): Promise<any> {
    const report = await this.db.query.questionReports.findFirst({
      where: eq(questionReports.id, id),
      with: {
        user: {
          columns: {
            id: true,
            name: true,
            email: true,
            totalReports: true
          }
        },
        quiz: {
          columns: {
            id: true,
            title: true
          }
        },
        question: {
          with: {
            answers: true
          }
        }
      }
    });

    return report;
  }

  async toggleSaveReport(id: number, isSaved: boolean): Promise<QuestionReport> {
    const result = await this.db
      .update(questionReports)
      .set({ isSaved })
      .where(eq(questionReports.id, id))
      .returning();
    return result[0];
  }

  async getSavedReports(): Promise<QuestionReport[]> {
    return await this.db
      .select()
      .from(questionReports)
      .where(eq(questionReports.isSaved, true))
      .orderBy(desc(questionReports.createdAt));
  }




  // Password Reset Methods
  async createPasswordResetToken(token: InsertPasswordResetToken): Promise<PasswordResetToken> {
    const result = await this.db.insert(passwordResetTokens).values(token).returning();
    return result[0];
  }

  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
    const result = await this.db.select().from(passwordResetTokens).where(eq(passwordResetTokens.token, token));
    return result.length > 0 ? result[0] : undefined;
  }

  async deletePasswordResetToken(token: string): Promise<void> {
    await this.db.delete(passwordResetTokens).where(eq(passwordResetTokens.token, token));
  }

  async reorderQuizzes(orders: { id: number; sortOrder: number }[]): Promise<void> {
    const sortedOrders = [...orders].sort((a, b) => a.id - b.id);
    await this.db.transaction(async (tx) => {
      for (const order of sortedOrders) {
        await tx.update(quizzes)
          .set({ sortOrder: order.sortOrder })
          .where(eq(quizzes.id, order.id));
      }
    });
  }

  async reorderSubcategories(orders: { id: number; sortOrder: number }[]): Promise<void> {
    const sortedOrders = [...orders].sort((a, b) => a.id - b.id);
    await this.db.transaction(async (tx) => {
      for (const order of sortedOrders) {
        await tx.update(subcategories)
          .set({ sortOrder: order.sortOrder })
          .where(eq(subcategories.id, order.id));
      }
    });
  }

  async reorderCategories(orders: { id: number; id_category?: number; sortOrder: number }[]): Promise<void> {
    const sortedOrders = [...orders].sort((a, b) => a.id - b.id);
    await this.db.transaction(async (tx) => {
      for (const order of sortedOrders) {
        await tx.update(categories)
          .set({ sortOrder: order.sortOrder })
          .where(eq(categories.id, order.id));
      }
    });
  }

  // ChiquiTest methods
  async getActiveErrorNotebook(userId: number, categoryId?: number): Promise<{
    totalActiveErrors: number;
    byCategory: Array<{ categoryId: number; categoryName: string; count: number }>;
    items: Array<{
      questionId: number;
      content: string;
      imageUrl: string | null;
      difficulty: number;
      categoryId: number;
      categoryName: string;
      quizTitle: string;
      failCount: number;
      streakToGraduate: number;
      lastFailedAt: string | null;
    }>;
  }> {
    const conditions = [eq(studentProgress.userId, userId)];
    if (categoryId && !isNaN(categoryId)) {
      conditions.push(eq(quizzes.categoryId, categoryId));
    }

    const attemptRows = await this.db
      .select({
        attemptId: studentAnswers.id,
        questionId: studentAnswers.questionId,
        isCorrect: studentAnswers.isCorrect,
        completedAt: studentProgress.completedAt,
        questionContent: questions.content,
        imageUrl: questions.imageUrl,
        difficulty: questions.difficulty,
        questionVariables: questions.variables,
        quizTitle: quizzes.title,
        categoryId: quizzes.categoryId,
        categoryName: categories.name,
      })
      .from(studentAnswers)
      .innerJoin(studentProgress, eq(studentAnswers.progressId, studentProgress.id))
      .innerJoin(questions, eq(studentAnswers.questionId, questions.id))
      .innerJoin(quizzes, eq(studentProgress.quizId, quizzes.id))
      .innerJoin(categories, eq(quizzes.categoryId, categories.id))
      .where(and(...conditions))
      .orderBy(asc(studentAnswers.id));

    interface TrackedError {
      questionId: number;
      content: string;
      imageUrl: string | null;
      difficulty: number;
      categoryId: number;
      categoryName: string;
      quizTitle: string;
      hasFailed: boolean;
      failCount: number;
      trailingCorrectAfterLastFail: number;
      lastFailedAt: string | null;
    }

    const tracked = new Map<number, TrackedError>();
    const canonicalIdsToHydrate = new Set<number>();

    for (const row of attemptRows) {
      if (row.isCorrect === null || row.isCorrect === undefined) continue;
      const vars =
        row.questionVariables && typeof row.questionVariables === "object" && !Array.isArray(row.questionVariables)
          ? (row.questionVariables as Record<string, any>)
          : null;
      const sourceQId = Number(vars?.sourceQuestionId);
      const isCloned = !isNaN(sourceQId) && sourceQId > 0;
      const canonicalId = isCloned ? sourceQId : row.questionId;
      if (isCloned) canonicalIdsToHydrate.add(sourceQId);

      let entry = tracked.get(canonicalId);
      if (!entry) {
        entry = {
          questionId: canonicalId,
          content: row.questionContent,
          imageUrl: row.imageUrl ?? null,
          difficulty: row.difficulty ?? 2,
          categoryId: row.categoryId,
          categoryName: row.categoryName,
          quizTitle: row.quizTitle,
          hasFailed: false,
          failCount: 0,
          trailingCorrectAfterLastFail: 0,
          lastFailedAt: null,
        };
        tracked.set(canonicalId, entry);
      } else if (!isCloned) {
        // Prefer canonical (non-cloned) question metadata
        entry.content = row.questionContent;
        entry.imageUrl = row.imageUrl ?? null;
        entry.difficulty = row.difficulty ?? 2;
        entry.categoryId = row.categoryId;
        entry.categoryName = row.categoryName;
        entry.quizTitle = row.quizTitle;
      }

      if (row.isCorrect === false) {
        entry.hasFailed = true;
        entry.failCount += 1;
        entry.trailingCorrectAfterLastFail = 0;
        entry.lastFailedAt = row.completedAt ?? entry.lastFailedAt;
      } else if (entry.hasFailed) {
        entry.trailingCorrectAfterLastFail += 1;
      }
    }

    // Hydrate canonical question details if attempts only came from cloned review quizzes
    if (canonicalIdsToHydrate.size > 0) {
      const origRows = await this.db
        .select({
          id: questions.id,
          content: questions.content,
          imageUrl: questions.imageUrl,
          difficulty: questions.difficulty,
          quizTitle: quizzes.title,
          categoryId: quizzes.categoryId,
          categoryName: categories.name,
        })
        .from(questions)
        .innerJoin(quizzes, eq(questions.quizId, quizzes.id))
        .innerJoin(categories, eq(quizzes.categoryId, categories.id))
        .where(inArray(questions.id, Array.from(canonicalIdsToHydrate)));

      for (const orig of origRows) {
        const entry = tracked.get(orig.id);
        if (entry) {
          entry.content = orig.content;
          entry.imageUrl = orig.imageUrl ?? null;
          entry.difficulty = orig.difficulty ?? 2;
          entry.categoryId = orig.categoryId;
          entry.categoryName = orig.categoryName;
          entry.quizTitle = orig.quizTitle;
        }
      }
    }

    // Active errors: failed at least once and not yet answered correctly 2 consecutive times after last failure
    const active = Array.from(tracked.values())
      .filter((e) => e.hasFailed && e.trailingCorrectAfterLastFail < 2)
      .sort((a, b) => {
        const tA = a.lastFailedAt ? new Date(a.lastFailedAt).getTime() : 0;
        const tB = b.lastFailedAt ? new Date(b.lastFailedAt).getTime() : 0;
        if (tB !== tA) return tB - tA;
        return b.failCount - a.failCount;
      });

    const catCounts = new Map<number, { categoryId: number; categoryName: string; count: number }>();
    for (const item of active) {
      const prev = catCounts.get(item.categoryId);
      if (prev) {
        prev.count += 1;
      } else {
        catCounts.set(item.categoryId, {
          categoryId: item.categoryId,
          categoryName: item.categoryName,
          count: 1,
        });
      }
    }

    return {
      totalActiveErrors: active.length,
      byCategory: Array.from(catCounts.values()).sort((a, b) => b.count - a.count),
      items: active.map((e) => ({
        questionId: e.questionId,
        content: e.content,
        imageUrl: e.imageUrl,
        difficulty: e.difficulty,
        categoryId: e.categoryId,
        categoryName: e.categoryName,
        quizTitle: e.quizTitle,
        failCount: e.failCount,
        streakToGraduate: e.trailingCorrectAfterLastFail,
        lastFailedAt: e.lastFailedAt,
      })),
    };
  }

  async getChiquiQuestions(userId: number, categoryId: number): Promise<any[]> {
    // 1. Get all completed quiz IDs + completion dates for this user
    const completedProgress = await this.db.select({
      quizId: studentProgress.quizId,
      completedAt: studentProgress.completedAt,
    })
      .from(studentProgress)
      .where(and(eq(studentProgress.userId, userId), eq(studentProgress.status, 'completed')));

    if (completedProgress.length === 0) return [];

    const completedQuizIds = Array.from(new Set(completedProgress.map(p => p.quizId)));
    const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const coolingQuizIdSet = new Set<number>();
    for (const p of completedProgress) {
      if (p.completedAt && new Date(p.completedAt).getTime() <= sevenDaysAgoMs) {
        coolingQuizIdSet.add(p.quizId);
      }
    }

    // 2. Get questions from completed quizzes belonging to this category
    const categoryQuizzes = await this.db.select({ id: quizzes.id })
      .from(quizzes)
      .where(and(eq(quizzes.categoryId, categoryId), inArray(quizzes.id, completedQuizIds)));

    if (categoryQuizzes.length === 0) return [];

    const categoryQuizIds = categoryQuizzes.map(q => q.id);

    const questionsList = await this.db.select()
      .from(questions)
      .where(inArray(questions.quizId, categoryQuizIds));

    if (questionsList.length === 0) return [];

    // 2.5 Fetch active errors (not yet graduated with 2 consecutive corrects)
    const notebook = await this.getActiveErrorNotebook(userId, categoryId);
    const activeErrorIdSet = new Set(notebook.items.map((item) => item.questionId));

    // 3. Build a numeric seed from userId + categoryId + today's date
    //    so questions are stable within one day but genuinely different across days.
    const today = new Date();
    const dateInt = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
    let rngState = (userId * 73856093) ^ (categoryId * 19349663) ^ dateInt;

    const seededRandom = (): number => {
      rngState = Math.imul(rngState ^ (rngState >>> 16), 0x45d9f3b);
      rngState = Math.imul(rngState ^ (rngState >>> 16), 0x45d9f3b);
      rngState ^= rngState >>> 16;
      return (rngState >>> 0) / 0x100000000;
    };

    const seededShuffle = <T>(arr: T[]): T[] => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(seededRandom() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    // Smart Repasito Diario mix: up to 3 active errors + up to 2 cooling (7+ days) + fallback fill = 5
    const errorPool = seededShuffle(questionsList.filter((q) => activeErrorIdSet.has(q.id)));
    const coolingPool = seededShuffle(
      questionsList.filter((q) => !activeErrorIdSet.has(q.id) && coolingQuizIdSet.has(q.quizId))
    );
    const generalPool = seededShuffle(questionsList);

    const selectedQuestions: typeof questionsList = [];
    const pickedIds = new Set<number>();
    const addUnique = (pool: typeof questionsList, maxTotal: number) => {
      for (const q of pool) {
        if (selectedQuestions.length >= maxTotal) break;
        if (!pickedIds.has(q.id)) {
          pickedIds.add(q.id);
          selectedQuestions.push(q);
        }
      }
    };

    addUnique(errorPool, 3);
    addUnique(coolingPool, 5);
    addUnique(generalPool, 5);

    // 4. Load options for each question
    const questionIds = selectedQuestions.map(q => q.id);
    const optionsRaw = await this.db.select()
      .from(answers)
      .where(inArray(answers.questionId, questionIds));

    return selectedQuestions.map(q => ({
      ...q,
      answers: optionsRaw.filter(opt => opt.questionId === q.id).map(opt => ({
        id: opt.id,
        content: opt.content,
        isCorrect: opt.isCorrect,
      }))
    }));
  }

  async saveChiquiResult(userId: number, categoryId: number, score: number, answers: any[]): Promise<void> {
    // 1. Upsert latest result
    await this.db.insert(chiquiResults)
      .values({ userId, categoryId, lastScore: score, lastDate: new Date(), lastAnswers: answers })
      .onConflictDoUpdate({
        target: [chiquiResults.userId, chiquiResults.categoryId],
        set: { lastScore: score, lastDate: new Date(), lastAnswers: answers }
      });

    // 2. Insert history record (base reward = 1)
    await this.db.insert(chiquiHistory)
      .values({ userId, categoryId, score, earnedCredits: 1, date: new Date() });

    // 3. Award base credit (Use GREATEST to avoid any accidental negative)
    await this.db.update(users)
      .set({ hintCredits: sql`GREATEST(0, ${users.hintCredits} + 1)` })
      .where(eq(users.id, userId));

    // 4. Compute current streak using LOCAL dates (timezone-safe)
    //    Fetch recent history for this user+category (enough to detect any streak)
    const recentHistory = await this.db.select()
      .from(chiquiHistory)
      .where(and(
        eq(chiquiHistory.userId, userId),
        eq(chiquiHistory.categoryId, categoryId),
        gte(chiquiHistory.date, new Date(Date.now() - 31 * 24 * 60 * 60 * 1000))
      ))
      .orderBy(desc(chiquiHistory.date));

    // Convert each record to local date string and deduplicate
    const toLocalDateStr = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };
    const uniqueDaysSet = new Set<string>();
    for (const h of recentHistory) {
      uniqueDaysSet.add(toLocalDateStr(new Date(h.date)));
    }
    const uniqueDays = [...uniqueDaysSet].sort().reverse(); // newest first

    // Calculate consecutive streak from today backwards
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 60; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      if (uniqueDays.includes(toLocalDateStr(d))) {
        streak++;
      } else {
        break; // gap found, streak ends
      }
    }

    // 5. Check if bonus already awarded today (avoid double payout on resubmission)
    const todayStr = toLocalDateStr(new Date());
    const bonusAlreadyAwarded = recentHistory.some(h =>
      toLocalDateStr(new Date(h.date)) === todayStr && h.earnedCredits > 1
    );

    if (!bonusAlreadyAwarded) {
      let bonusCredits = 0;
      let bonusEarnedCredits = 1;

      if (streak === 7) {
        bonusCredits = 3;       // 7-day streak bonus
        bonusEarnedCredits = 4; // 1 base + 3 bonus
      } else if (streak === 3) {
        bonusCredits = 1;       // 3-day streak bonus
        bonusEarnedCredits = 2; // 1 base + 1 bonus
      }

      if (bonusCredits > 0) {
        await this.db.update(users)
          .set({ hintCredits: sql`GREATEST(0, ${users.hintCredits} + ${bonusCredits})` })
          .where(eq(users.id, userId));

        // Mark today's history record with the total earned credits (for UI display)
        await this.db.update(chiquiHistory)
          .set({ earnedCredits: bonusEarnedCredits })
          .where(and(
            eq(chiquiHistory.userId, userId),
            eq(chiquiHistory.categoryId, categoryId),
            gte(chiquiHistory.date, new Date(Date.now() - 2 * 60 * 60 * 1000)) // last 2 hours
          ));
      }
    }

    // 6. Cleanup old history (keep 30 days)
    await this.db.delete(chiquiHistory)
      .where(lt(chiquiHistory.date, new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)));
  }

  async getChiquiHistory(userId: number, categoryId?: number): Promise<any[]> {
    return this.db.select()
      .from(chiquiHistory)
      .where(and(
        eq(chiquiHistory.userId, userId),
        ...(categoryId ? [eq(chiquiHistory.categoryId, categoryId)] : [])
      ))
      .orderBy(desc(chiquiHistory.date))
      .limit(31);
  }

  async getChiquiResults(userId: number): Promise<any[]> {
    return this.db.select().from(chiquiResults).where(eq(chiquiResults.userId, userId));
  }

  // --- Global Daily Streak + Streak Freeze (stored inside users.tourStatus.globalStreak) ---
  private static readonly STREAK_FREEZE_COST = 15;
  private static readonly STREAK_MAX_FREEZES = 2;
  private static readonly STREAK_MILESTONES: Array<{ days: number; reward: number }> = [
    { days: 3, reward: 3 },
    { days: 7, reward: 8 },
    { days: 14, reward: 15 },
    { days: 30, reward: 30 },
  ];

  private getBogotaDateString(date = new Date()): string {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Bogota",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  }

  private diffDaysBogota(prevDateStr: string, todayDateStr: string): number {
    const prevMs = Date.parse(`${prevDateStr}T00:00:00Z`);
    const todayMs = Date.parse(`${todayDateStr}T00:00:00Z`);
    if (isNaN(prevMs) || isNaN(todayMs)) return 999;
    return Math.round((todayMs - prevMs) / 86_400_000);
  }

  private parseStreakState(tourStatus: any): {
    current: number;
    longest: number;
    lastActivityDate: string | null;
    freezes: number;
    rewardedMilestones: number[];
    freezeUsedOnDate: string | null;
  } {
    const raw =
      tourStatus && typeof tourStatus === "object" && tourStatus.globalStreak && typeof tourStatus.globalStreak === "object"
        ? tourStatus.globalStreak
        : {};
    return {
      current: Math.max(0, Number(raw.current) || 0),
      longest: Math.max(0, Number(raw.longest) || 0),
      lastActivityDate: typeof raw.lastActivityDate === "string" ? raw.lastActivityDate : null,
      freezes: Math.min(DatabaseStorage.STREAK_MAX_FREEZES, Math.max(0, Number(raw.freezes) || 0)),
      rewardedMilestones: Array.isArray(raw.rewardedMilestones)
        ? raw.rewardedMilestones.map(Number).filter((n: number) => !isNaN(n))
        : [],
      freezeUsedOnDate: typeof raw.freezeUsedOnDate === "string" ? raw.freezeUsedOnDate : null,
    };
  }

  async getGlobalStreak(userId: number) {
    const [user] = await this.db
      .select({ tourStatus: users.tourStatus })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    const today = this.getBogotaDateString();
    const state = this.parseStreakState(user?.tourStatus);
    const gap = state.lastActivityDate ? this.diffDaysBogota(state.lastActivityDate, today) : 999;

    const isActiveToday = gap === 0;
    const isAtRisk = gap === 2 && state.freezes > 0 && state.current > 0;
    const displayCurrent = gap <= 1 || isAtRisk ? state.current : 0;

    const nextMilestone =
      DatabaseStorage.STREAK_MILESTONES.find((m) => m.days > displayCurrent) ?? null;

    return {
      ...state,
      current: displayCurrent,
      isActiveToday,
      isAtRisk,
      nextMilestone,
      freezeCost: DatabaseStorage.STREAK_FREEZE_COST,
      maxFreezes: DatabaseStorage.STREAK_MAX_FREEZES,
    };
  }

  async recordDailyActivity(userId: number) {
    return await this.db.transaction(async (tx) => {
      const [user] = await tx
        .select({ id: users.id, tourStatus: users.tourStatus, hintCredits: users.hintCredits })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!user) {
        return { current: 0, longest: 0, freezes: 0, bonusCredits: 0, usedFreeze: false };
      }

      const today = this.getBogotaDateString();
      const baseTourStatus =
        user.tourStatus && typeof user.tourStatus === "object" && !Array.isArray(user.tourStatus)
          ? { ...(user.tourStatus as Record<string, any>) }
          : {};
      const state = this.parseStreakState(baseTourStatus);

      if (state.lastActivityDate === today) {
        return {
          current: state.current,
          longest: state.longest,
          freezes: state.freezes,
          bonusCredits: 0,
          usedFreeze: false,
        };
      }

      const gap = state.lastActivityDate ? this.diffDaysBogota(state.lastActivityDate, today) : 999;
      let usedFreeze = false;

      if (gap === 1) {
        state.current += 1;
      } else if (gap === 2 && state.freezes > 0 && state.current > 0) {
        state.freezes -= 1;
        state.freezeUsedOnDate = today;
        state.current += 1;
        usedFreeze = true;
      } else {
        state.current = 1;
        state.rewardedMilestones = [];
      }

      state.longest = Math.max(state.longest, state.current);
      state.lastActivityDate = today;

      let bonusCredits = 0;
      for (const milestone of DatabaseStorage.STREAK_MILESTONES) {
        if (state.current >= milestone.days && !state.rewardedMilestones.includes(milestone.days)) {
          bonusCredits += milestone.reward;
          state.rewardedMilestones.push(milestone.days);
        }
      }

      baseTourStatus.globalStreak = state;

      await tx
        .update(users)
        .set({
          tourStatus: baseTourStatus,
          ...(bonusCredits > 0 ? { hintCredits: sql`${users.hintCredits} + ${bonusCredits}` } : {}),
        })
        .where(eq(users.id, userId));

      return {
        current: state.current,
        longest: state.longest,
        freezes: state.freezes,
        bonusCredits,
        usedFreeze,
      };
    });
  }

  async buyStreakFreeze(userId: number) {
    return await this.db.transaction(async (tx) => {
      const [user] = await tx
        .select({ id: users.id, tourStatus: users.tourStatus, hintCredits: users.hintCredits })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!user) throw new Error("Usuario no encontrado.");

      const baseTourStatus =
        user.tourStatus && typeof user.tourStatus === "object" && !Array.isArray(user.tourStatus)
          ? { ...(user.tourStatus as Record<string, any>) }
          : {};
      const state = this.parseStreakState(baseTourStatus);

      if (state.freezes >= DatabaseStorage.STREAK_MAX_FREEZES) {
        throw new Error(`Ya tienes el máximo de ${DatabaseStorage.STREAK_MAX_FREEZES} protectores activos.`);
      }
      if (user.hintCredits < DatabaseStorage.STREAK_FREEZE_COST) {
        throw new Error(`Necesitas ${DatabaseStorage.STREAK_FREEZE_COST} créditos para comprar un Protector de Racha.`);
      }

      state.freezes += 1;
      baseTourStatus.globalStreak = state;
      const creditsRemaining = user.hintCredits - DatabaseStorage.STREAK_FREEZE_COST;

      await tx
        .update(users)
        .set({
          tourStatus: baseTourStatus,
          hintCredits: creditsRemaining,
        })
        .where(eq(users.id, userId));

      return {
        freezes: state.freezes,
        creditsRemaining,
      };
    });
  }

  // Training Persistence methods
  async saveTrainingResult(userId: number, categoryId: number, score: number, totalQuestions: number, answers: any[], questionsData: any[], timeSpent?: number): Promise<void> {
    await this.db.insert(trainingResults)
      .values({
        userId,
        categoryId,
        score,
        totalQuestions,
        answers,
        questionsData,
        timeSpent,
        completedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [trainingResults.userId, trainingResults.categoryId],
        set: {
          score,
          totalQuestions,
          answers,
          questionsData,
          timeSpent,
          completedAt: new Date(),
        }
      });
  }

  async getTrainingResult(userId: number, categoryId: number): Promise<any | null> {
    const result = await this.db.select()
      .from(trainingResults)
      .where(and(eq(trainingResults.userId, userId), eq(trainingResults.categoryId, categoryId)))
      .limit(1);
    
    return result[0] || null;
  }

  async getDailyTrainingRewardCount(userId: number, categoryId: number): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const result = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(trainingHistory)
      .where(
        and(
          eq(trainingHistory.userId, userId),
          eq(trainingHistory.categoryId, categoryId),
          gte(trainingHistory.completedAt, today)
        )
      );

    return Number(result[0].count);
  }

  async saveTrainingHistory(data: any): Promise<void> {
    await this.db.insert(trainingHistory).values(data);
  }

  private simpleHash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }

  async synchronizeSequences(): Promise<void> {
    try {
      const tables = [
        'users', 'categories', 'subcategories', 'quizzes', 'questions', 'answers',
        'student_progress', 'student_answers', 'quiz_feedback', 'friendships',
        'notifications', 'duels', 'messages', 'managed_challenges', 'managed_challenge_participants'
      ];

      for (const table of tables) {
        await this.db.execute(sql`
          SELECT setval(
            pg_get_serial_sequence(${table}, 'id'),
            COALESCE((SELECT MAX(id) FROM ${sql.identifier(table)}), 0) + 1,
            false
          )
        `);
      }
    } catch (error) {
      console.error("Error synchronizing sequences:", error);
    }
  }

  // Managed Challenge Methods
  async createManagedChallenge(challenge: InsertManagedChallenge): Promise<ManagedChallenge> {
    const [result] = await this.db.insert(managedChallenges).values(challenge).returning();
    return result;
  }

  async getManagedChallenge(id: number): Promise<ManagedChallenge | undefined> {
    const [result] = await this.db.select().from(managedChallenges).where(eq(managedChallenges.id, id));
    return result;
  }

  async updateManagedChallenge(id: number, data: Partial<ManagedChallenge>): Promise<ManagedChallenge> {
    const [result] = await this.db.update(managedChallenges)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(managedChallenges.id, id))
      .returning();
    return result;
  }

  async getManagedChallengesByAdmin(adminId: number): Promise<any[]> {
    const challenges = await this.db.select().from(managedChallenges)
      .where(eq(managedChallenges.adminId, adminId))
      .orderBy(desc(managedChallenges.createdAt));

    if (challenges.length === 0) return [];

    const challengeIds = challenges.map((c) => c.id);
    const allParticipants = await this.db.select({
      id: managedChallengeParticipants.id,
      challengeId: managedChallengeParticipants.challengeId,
      userId: managedChallengeParticipants.userId,
      status: managedChallengeParticipants.status,
      score: managedChallengeParticipants.score,
      rank: managedChallengeParticipants.rank,
      pointsHandicap: managedChallengeParticipants.pointsHandicap,
      timeHandicap: managedChallengeParticipants.timeHandicap,
      finishedAt: managedChallengeParticipants.finishedAt,
      user: {
        id: users.id,
        name: users.name,
        username: users.username
      }
    })
      .from(managedChallengeParticipants)
      .innerJoin(users, eq(managedChallengeParticipants.userId, users.id))
      .where(inArray(managedChallengeParticipants.challengeId, challengeIds));

    const byChallenge = new Map<number, any[]>();
    for (const p of allParticipants) {
      const list = byChallenge.get(p.challengeId);
      if (list) list.push(p);
      else byChallenge.set(p.challengeId, [p]);
    }

    return challenges.map((challenge) => ({
      ...challenge,
      participants: byChallenge.get(challenge.id) || [],
    }));
  }

  async addParticipantToChallenge(participant: InsertManagedChallengeParticipant): Promise<ManagedChallengeParticipant> {
    const [result] = await this.db.insert(managedChallengeParticipants).values(participant).returning();
    return result;
  }

  async getParticipantsByChallenge(challengeId: number): Promise<any[]> {
    return this.db.select({
      id: managedChallengeParticipants.id,
      challengeId: managedChallengeParticipants.challengeId,
      userId: managedChallengeParticipants.userId,
      status: managedChallengeParticipants.status,
      score: managedChallengeParticipants.score,
      rank: managedChallengeParticipants.rank,
      pointsHandicap: managedChallengeParticipants.pointsHandicap,
      timeHandicap: managedChallengeParticipants.timeHandicap,
      finishedAt: managedChallengeParticipants.finishedAt,
      user: {
        id: users.id,
        name: users.name,
        username: users.username
      }
    })
      .from(managedChallengeParticipants)
      .innerJoin(users, eq(managedChallengeParticipants.userId, users.id))
      .where(eq(managedChallengeParticipants.challengeId, challengeId));
  }

  async updateParticipantStatus(participantId: number, status: string): Promise<void> {
    await this.db.update(managedChallengeParticipants)
      .set({ status })
      .where(eq(managedChallengeParticipants.id, participantId));
  }

  async updateParticipantScore(challengeId: number, userId: number, score: number): Promise<void> {
    await this.db.update(managedChallengeParticipants)
      .set({ score, finishedAt: new Date() })
      .where(and(
        eq(managedChallengeParticipants.challengeId, challengeId),
        eq(managedChallengeParticipants.userId, userId)
      ));
  }

  async getManagedChallengeWithParticipants(id: number): Promise<any> {
    const challenge = await this.getManagedChallenge(id);
    if (!challenge) return null;
    const participants = await this.getParticipantsByChallenge(id);
    return { ...challenge, participants };
  }

  async deleteManagedChallenge(id: number): Promise<void> {
    await this.db.transaction(async (tx) => {
      // 1. Delete participants first
      await tx.delete(managedChallengeParticipants)
        .where(eq(managedChallengeParticipants.challengeId, id));
      
      // 2. Delete the challenge
      await tx.delete(managedChallenges)
        .where(eq(managedChallenges.id, id));
    });
  }

  async deleteAllManagedChallenges(adminId: number): Promise<void> {
    // Get all challenge IDs for this admin
    const challenges = await this.db.select({ id: managedChallenges.id })
      .from(managedChallenges)
      .where(eq(managedChallenges.adminId, adminId));

    if (challenges.length === 0) return;

    const challengeIds = challenges.map(c => c.id);

    await this.db.transaction(async (tx) => {
      // 1. Delete all participants for these challenges
      await tx.delete(managedChallengeParticipants)
        .where(inArray(managedChallengeParticipants.challengeId, challengeIds));
      
      // 2. Delete all challenges
      await tx.delete(managedChallenges)
        .where(eq(managedChallenges.adminId, adminId));
    });
  }

  // Social/Friendship methods
  async sendFriendRequest(userId: number, friendId: number): Promise<void> {
    // Check if already friends or request exists
    const existing = await this.db.select()
      .from(friendships)
      .where(or(
        and(eq(friendships.userId, userId), eq(friendships.friendId, friendId)),
        and(eq(friendships.userId, friendId), eq(friendships.friendId, userId))
      ));

    if (existing.length > 0) {
      if (existing.some(f => f.status === 'blocked')) {
        throw new Error("No se puede interactuar con un usuario bloqueado.");
      }
      return;
    }

    await this.db.insert(friendships).values({
      userId,
      friendId,
      status: 'pending'
    });

    // Create notification for the friend
    await this.createNotification(friendId, 'friend_request', userId);
  }

  async blockUser(userId: number, targetId: number): Promise<void> {
    // Eliminar cualquier relación existente (amistad o solicitud)
    await this.db.delete(friendships)
      .where(or(
        and(eq(friendships.userId, userId), eq(friendships.friendId, targetId)),
        and(eq(friendships.userId, targetId), eq(friendships.friendId, userId))
      ));

    // Insertar el bloqueo (el userId es quien bloquea)
    await this.db.insert(friendships).values({
      userId,
      friendId: targetId,
      status: 'blocked'
    });
  }

  async unblockUser(userId: number, targetId: number): Promise<void> {
    await this.db.delete(friendships)
      .where(and(
        eq(friendships.userId, userId),
        eq(friendships.friendId, targetId),
        eq(friendships.status, 'blocked')
      ));
  }

  async acceptFriendRequest(requestId: number): Promise<void> {
    const [request] = await this.db.update(friendships)
      .set({ status: 'accepted' })
      .where(eq(friendships.id, requestId))
      .returning();

    if (request) {
      // Create notification for the person who sent the request
      await this.createNotification(request.userId, 'friend_request_accepted', request.friendId);
    }
  }

  async rejectFriendRequest(requestId: number): Promise<void> {
    await this.db.delete(friendships)
      .where(eq(friendships.id, requestId));
  }

  async updateFriendshipScore(friendshipId: number, winnerId: number): Promise<void> {
    const [friendship] = await this.db.select().from(friendships).where(eq(friendships.id, friendshipId));
    if (!friendship) return;

    if (friendship.userId === winnerId) {
      await this.db.update(friendships)
        .set({ userWins: friendship.userWins + 1 })
        .where(eq(friendships.id, friendshipId));
    } else if (friendship.friendId === winnerId) {
      await this.db.update(friendships)
        .set({ friendWins: friendship.friendWins + 1 })
        .where(eq(friendships.id, friendshipId));
    }
  }

  async getFriends(userId: number): Promise<any[]> {
    // 1. Get real friends (accepted requests)
    const results = await this.db.select({
      id: users.id,
      username: users.username,
      name: users.name,
      role: users.role,
      avatar: users.avatar,
      hintCredits: users.hintCredits,
      duelWins: users.duelWins,
      tourStatus: users.tourStatus,
      friendshipId: friendships.id,
      rowUserId: friendships.userId,
      rowFriendId: friendships.friendId,
      userWins: friendships.userWins,
      friendWins: friendships.friendWins
    })
    .from(friendships)
    .innerJoin(users, or(
      and(eq(friendships.userId, userId), eq(users.id, friendships.friendId)),
      and(eq(friendships.friendId, userId), eq(users.id, friendships.userId))
    ))
    .where(eq(friendships.status, 'accepted'));

    // 2. Get administrators to show as automatic friends (Support)
    const admins = await this.db.select()
      .from(users)
      .where(and(
        eq(users.role, 'admin'),
        sql`${users.id} != ${userId}`
      ));

    const currentUser = await this.getUser(userId);
    let chatPartners: any[] = [];
    let teacherContacts: any[] = [];
    let colleagueContacts: any[] = [];
    let studentContacts: any[] = [];

    if (currentUser?.role === 'admin') {
      // Automatically show ALL teachers to admins
      const tRows = Array.from(
        await this.db.execute(sql`
          SELECT u.id, u.username, u.name, u.role, u.avatar, u.hint_credits, u.duel_wins, u.tour_status,
                 s.name AS school_name
          FROM users u
          LEFT JOIN teacher_profiles tp ON tp.user_id = u.id
          LEFT JOIN schools s ON s.id = tp.school_id
          WHERE u.role = 'teacher'
            AND u.id != ${userId}
          ORDER BY u.name ASC
        `)
      ) as any[];
      teacherContacts = tRows.map((t) => ({
        id: Number(t.id),
        username: t.username,
        name: t.name,
        role: t.role,
        avatar: t.avatar,
        hintCredits: Number(t.hint_credits || 0),
        duelWins: Number(t.duel_wins || 0),
        tourStatus: t.tour_status,
        schoolName: t.school_name || null,
        type: 'teacher',
        contactType: 'teacher',
        wins: 0,
        losses: 0,
      }));

      // Include anyone (student, teacher, parent) with chat history with this admin
      const partnersIds = await this.db.select({
        id: sql<number>`DISTINCT CASE WHEN ${messages.senderId} = ${userId} THEN ${messages.receiverId} ELSE ${messages.senderId} END`
      })
      .from(messages)
      .where(or(eq(messages.senderId, userId), eq(messages.receiverId, userId)));

      if (partnersIds.length > 0) {
        const ids = partnersIds.map(p => Number(p.id)).filter(id => id !== userId);
        if (ids.length > 0) {
          chatPartners = await this.db.select({
            id: users.id,
            username: users.username,
            name: users.name,
            role: users.role,
            avatar: users.avatar,
            hintCredits: users.hintCredits,
            duelWins: users.duelWins,
            tourStatus: users.tourStatus
          })
          .from(users)
          .where(inArray(users.id, ids));
        }
      }
    } else if (currentUser?.role === 'teacher') {
      // Active students in this teacher's classrooms
      const sRows = Array.from(
        await this.db.execute(sql`
          SELECT
            u.id, u.username, u.name, u.role, u.avatar, u.hint_credits, u.duel_wins, u.tour_status,
            ARRAY_AGG(DISTINCT c.id) AS classroom_ids,
            ARRAY_AGG(DISTINCT c.name) AS classroom_names
          FROM classroom_members cm
          JOIN classrooms c ON c.id = cm.classroom_id AND c.is_archived = false
          JOIN users u ON u.id = cm.student_id
          WHERE c.teacher_id = ${userId}
            AND cm.status = 'active'
          GROUP BY u.id, u.username, u.name, u.role, u.avatar, u.hint_credits, u.duel_wins, u.tour_status
          ORDER BY u.name ASC
        `)
      ) as any[];
      studentContacts = sRows.map((s) => ({
        id: Number(s.id),
        username: s.username,
        name: s.name,
        role: s.role,
        avatar: s.avatar,
        hintCredits: Number(s.hint_credits || 0),
        duelWins: Number(s.duel_wins || 0),
        tourStatus: s.tour_status,
        classroomIds: Array.isArray(s.classroom_ids) ? s.classroom_ids.map(Number) : [],
        classroomNames: Array.isArray(s.classroom_names) ? s.classroom_names : [],
        type: 'student',
        contactType: 'student',
        wins: 0,
        losses: 0,
      }));

      // Colleagues from the same school
      const cRows = Array.from(
        await this.db.execute(sql`
          SELECT
            u.id, u.username, u.name, u.role, u.avatar, u.hint_credits, u.duel_wins, u.tour_status,
            s.name AS school_name
          FROM teacher_profiles my_tp
          JOIN teacher_profiles other_tp ON other_tp.school_id = my_tp.school_id AND other_tp.user_id != ${userId}
          JOIN users u ON u.id = other_tp.user_id
          LEFT JOIN schools s ON s.id = my_tp.school_id
          WHERE my_tp.user_id = ${userId}
            AND my_tp.school_id IS NOT NULL
          ORDER BY u.name ASC
        `)
      ) as any[];
      colleagueContacts = cRows.map((c) => ({
        id: Number(c.id),
        username: c.username,
        name: c.name,
        role: c.role,
        avatar: c.avatar,
        hintCredits: Number(c.hint_credits || 0),
        duelWins: Number(c.duel_wins || 0),
        tourStatus: c.tour_status,
        schoolName: c.school_name || null,
        type: 'colleague',
        contactType: 'colleague',
        wins: 0,
        losses: 0,
      }));
    } else if (currentUser?.role === 'student') {
      // Teachers of this student's active classrooms
      const tRows = Array.from(
        await this.db.execute(sql`
          SELECT
            tu.id, tu.username, tu.name, tu.role, tu.avatar, tu.hint_credits, tu.duel_wins, tu.tour_status,
            ARRAY_AGG(DISTINCT c.name) AS classroom_names,
            MAX(s.name) AS school_name
          FROM classroom_members cm
          JOIN classrooms c ON c.id = cm.classroom_id AND c.is_archived = false
          JOIN users tu ON tu.id = c.teacher_id
          LEFT JOIN teacher_profiles tp ON tp.user_id = c.teacher_id
          LEFT JOIN schools s ON s.id = COALESCE(c.school_id, tp.school_id)
          WHERE cm.student_id = ${userId}
            AND cm.status = 'active'
          GROUP BY tu.id, tu.username, tu.name, tu.role, tu.avatar, tu.hint_credits, tu.duel_wins, tu.tour_status
          ORDER BY tu.name ASC
        `)
      ) as any[];
      teacherContacts = tRows.map((t) => ({
        id: Number(t.id),
        username: t.username,
        name: t.name,
        role: t.role,
        avatar: t.avatar,
        hintCredits: Number(t.hint_credits || 0),
        duelWins: Number(t.duel_wins || 0),
        tourStatus: t.tour_status,
        schoolName: t.school_name || null,
        classroomNames: Array.isArray(t.classroom_names) ? t.classroom_names : [],
        type: 'teacher',
        contactType: 'teacher',
        wins: 0,
        losses: 0,
      }));
    }

    // Combine with priority order so dedupe preserves richer metadata (e.g. classroomNames/schoolName)
    const combined = [
      ...admins.map(a => ({
        id: a.id,
        username: a.username,
        name: a.name,
        role: a.role,
        avatar: a.avatar,
        hintCredits: a.hintCredits,
        duelWins: a.duelWins,
        tourStatus: a.tourStatus,
        type: 'admin',
        contactType: 'admin',
        wins: 0,
        losses: 0
      })),
      ...teacherContacts,
      ...colleagueContacts,
      ...studentContacts,
      ...results.map(r => ({
        ...r,
        wins: r.rowUserId === userId ? r.userWins : r.friendWins,
        losses: r.rowUserId === userId ? r.friendWins : r.userWins,
        type: 'friend',
        contactType: 'friend'
      })),
      ...chatPartners.map(p => ({
        id: p.id,
        username: p.username,
        name: p.name,
        role: p.role,
        avatar: p.avatar,
        hintCredits: p.hintCredits,
        duelWins: p.duelWins,
        tourStatus: p.tourStatus,
        type: 'chat_partner',
        contactType: p.role === 'teacher' ? 'teacher' : p.role === 'admin' ? 'admin' : 'friend',
        wins: 0,
        losses: 0
      }))
    ];

    const uniqueMap = new Map<number, any>();
    for (const item of combined) {
      const existing = uniqueMap.get(item.id);
      if (!existing) {
        uniqueMap.set(item.id, item);
      } else if (item.type === 'friend') {
        // Preserve richer role/classroom/school metadata from the earlier entry
        uniqueMap.set(item.id, {
          ...existing,
          wins: item.wins,
          losses: item.losses,
          friendshipId: (item as any).friendshipId ?? existing.friendshipId,
        });
      }
    }
    const unique = Array.from(uniqueMap.values());
    const orderRank: Record<string, number> = {
      admin: 0,
      teacher: 1,
      colleague: 2,
      student: 3,
      friend: 4,
      chat_partner: 5,
    };
    unique.sort((a: any, b: any) => {
      const ra = orderRank[a.contactType || a.type] ?? 9;
      const rb = orderRank[b.contactType || b.type] ?? 9;
      if (ra !== rb) return ra - rb;
      return String(a.name || '').localeCompare(String(b.name || ''), 'es');
    });
    return unique;
  }

  async getFriendIds(userId: number): Promise<number[]> {
    // 1. Get real friends
    const friendRelations = await this.db.select()
      .from(friendships)
      .where(and(
        eq(friendships.status, 'accepted'),
        or(eq(friendships.userId, userId), eq(friendships.friendId, userId))
      ));

    const ids = new Set<number>(friendRelations.map(f => f.userId === userId ? f.friendId : f.userId));

    // 2. Add administrators
    const admins = await this.db.select({ id: users.id })
      .from(users)
      .where(and(
        eq(users.role, 'admin'),
        sql`${users.id} != ${userId}`
      ));
    for (const a of admins) ids.add(a.id);

    // 3. Add role-based automatic contacts for live online status
    const currentUser = await this.getUser(userId);
    if (currentUser?.role === 'admin') {
      const teachers = await this.db.select({ id: users.id })
        .from(users)
        .where(and(eq(users.role, 'teacher'), sql`${users.id} != ${userId}`));
      for (const t of teachers) ids.add(t.id);
    } else if (currentUser?.role === 'teacher') {
      const sRows = Array.from(
        await this.db.execute(sql`
          SELECT DISTINCT cm.student_id AS id
          FROM classroom_members cm
          JOIN classrooms c ON c.id = cm.classroom_id AND c.is_archived = false
          WHERE c.teacher_id = ${userId}
            AND cm.status = 'active'
        `)
      ) as any[];
      for (const r of sRows) ids.add(Number(r.id));

      const cRows = Array.from(
        await this.db.execute(sql`
          SELECT DISTINCT other_tp.user_id AS id
          FROM teacher_profiles my_tp
          JOIN teacher_profiles other_tp ON other_tp.school_id = my_tp.school_id AND other_tp.user_id != ${userId}
          WHERE my_tp.user_id = ${userId}
            AND my_tp.school_id IS NOT NULL
        `)
      ) as any[];
      for (const r of cRows) ids.add(Number(r.id));
    } else if (currentUser?.role === 'student') {
      const tRows = Array.from(
        await this.db.execute(sql`
          SELECT DISTINCT c.teacher_id AS id
          FROM classroom_members cm
          JOIN classrooms c ON c.id = cm.classroom_id AND c.is_archived = false
          WHERE cm.student_id = ${userId}
            AND cm.status = 'active'
        `)
      ) as any[];
      for (const r of tRows) ids.add(Number(r.id));
    }

    ids.delete(userId);
    return Array.from(ids);
  }

  async getPendingFriendRequests(userId: number): Promise<any[]> {
    const results = await this.db.select({
      friendshipId: friendships.id,
      sender: users,
      createdAt: friendships.createdAt
    })
    .from(friendships)
    .innerJoin(users, eq(friendships.userId, users.id))
    .where(and(
      eq(friendships.friendId, userId),
      eq(friendships.status, 'pending')
    ));

    return results;
  }

  async getFriendships(userId: number): Promise<any[]> {
    return this.db.select()
      .from(friendships)
      .where(or(
        eq(friendships.userId, userId),
        eq(friendships.friendId, userId)
      ));
  }

  async removeFriend(userId: number, friendId: number): Promise<void> {
    await this.db.delete(friendships)
      .where(or(
        and(eq(friendships.userId, userId), eq(friendships.friendId, friendId)),
        and(eq(friendships.userId, friendId), eq(friendships.friendId, userId))
      ));
  }

  async getWonDuelsCount(userId: number): Promise<number> {
    const result = await this.db.select({ count: sql<number>`count(*)` })
      .from(duels)
      .where(and(
        eq(duels.winnerId, userId),
        eq(duels.status, 'finished')
      ));
    return Number(result[0]?.count || 0);
  }

  async getUserAssignedCategories(userId: number): Promise<any[]> {
    return await this.db.select({
      id: categories.id,
      name: categories.name,
      description: categories.description,
      colorClass: categories.colorClass,
    })
    .from(userCategories)
    .innerJoin(categories, eq(userCategories.categoryId, categories.id))
    .where(eq(userCategories.userId, userId));
  }



  // Notification methods
  async getNotifications(userId: number): Promise<any[]> {
    return this.db.query.notifications.findMany({
      where: eq(notifications.userId, userId),
      with: {
        fromUser: true
      },
      orderBy: desc(notifications.createdAt),
      limit: 30
    });
  }

  async markNotificationRead(notificationId: number): Promise<void> {
    await this.db.update(notifications)
      .set({ read: true })
      .where(eq(notifications.id, notificationId));
  }

  async deleteNotification(notificationId: number): Promise<void> {
    await this.db.delete(notifications)
      .where(eq(notifications.id, notificationId));
  }

  async createNotification(userId: number, type: string, fromId?: number, data?: any): Promise<Notification> {
    const [notification] = await this.db.insert(notifications).values({
      userId,
      type,
      fromId: fromId || null,
      data: data || null,
      read: false
    }).returning();
    return notification;
  }

  // Chat methods
  async saveChatMessage(senderId: number, receiverId: number, content: string): Promise<Message> {
    const [message] = await this.db.insert(messages).values({
      senderId,
      receiverId,
      content,
      read: false
    }).returning();
    return message;
  }

  async editChatMessage(id: number, senderId: number, content: string): Promise<Message | undefined> {
    const [message] = await this.db.select().from(messages).where(eq(messages.id, id));
    if (!message || message.senderId !== senderId) return undefined;

    // Check if recipient has replied after this message
    const replies = await this.db.select({ count: sql<number>`count(*)` })
      .from(messages)
      .where(and(
        eq(messages.senderId, message.receiverId),
        eq(messages.receiverId, senderId),
        gt(messages.createdAt, message.createdAt)
      ));

    if (Number(replies[0].count) > 0) {
        throw new Error("No puedes editar un mensaje que ya ha sido respondido.");
    }

    const [updated] = await this.db.update(messages)
      .set({ 
        content, 
        isEdited: true,
        updatedAt: new Date()
      })
      .where(eq(messages.id, id))
      .returning();
    
    return updated;
  }

  async deleteChatMessage(id: number, senderId: number): Promise<boolean> {
    const [message] = await this.db.select().from(messages).where(eq(messages.id, id));
    if (!message || message.senderId !== senderId) return false;

    // Check if recipient has replied after this message
    const replies = await this.db.select({ count: sql<number>`count(*)` })
      .from(messages)
      .where(and(
        eq(messages.senderId, message.receiverId),
        eq(messages.receiverId, senderId),
        gt(messages.createdAt, message.createdAt)
      ));

    if (Number(replies[0].count) > 0) {
        throw new Error("No puedes borrar un mensaje que ya ha sido respondido.");
    }

    await this.db.delete(messages).where(eq(messages.id, id));
    return true;
  }

  async getChatHistory(userId1: number, userId2: number): Promise<Message[]> {
    const recent = await this.db.select()
      .from(messages)
      .where(or(
        and(eq(messages.senderId, userId1), eq(messages.receiverId, userId2)),
        and(eq(messages.senderId, userId2), eq(messages.receiverId, userId1))
      ))
      .orderBy(desc(messages.createdAt))  // newest first
      .limit(50);
    return recent.reverse();              // then flip back to chronological order
  }

  async markMessagesAsRead(userId: number, friendId: number): Promise<void> {
    await this.db.update(messages)
      .set({ read: true })
      .where(and(
        eq(messages.senderId, friendId),
        eq(messages.receiverId, userId),
        eq(messages.read, false)
      ));
  }

  async cleanupOldMessages(): Promise<void> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    await this.db.delete(messages).where(lt(messages.createdAt, thirtyDaysAgo));
  }

  async getUnreadMessageCount(userId: number): Promise<number> {
    const bySender = await this.getUnreadMessageCountsBySender(userId);
    return Object.values(bySender).reduce((acc, n) => acc + n, 0);
  }

  async getUnreadMessageCountsBySender(userId: number): Promise<Record<number, number>> {
    const [results, visibleContacts] = await Promise.all([
      this.db.select({
        senderId: messages.senderId,
        count: sql<number>`count(*)`
      })
      .from(messages)
      .where(and(
        eq(messages.receiverId, userId),
        eq(messages.read, false)
      ))
      .groupBy(messages.senderId),
      this.getFriends(userId),
    ]);

    const visibleIds = new Set(visibleContacts.map((c: any) => Number(c.id)));
    const counts: Record<number, number> = {};
    results.forEach(r => {
      const senderId = Number(r.senderId);
      if (visibleIds.has(senderId)) {
        counts[senderId] = Number(r.count);
      }
    });
    return counts;
  }

  async cleanupArenaQuizzes(): Promise<void> {
    console.log("🧹 [CLEANUP] Starting arena quizzes cleanup...");
    const matches = await this.db.select({ id: quizzes.id })
      .from(quizzes)
      .where(and(
        gte(quizzes.id, 523),
        eq(quizzes.timeLimit, 300),
        eq(quizzes.totalQuestions, 5)
      ));

    console.log(`🧹 [CLEANUP] Found ${matches.length} quizzes to purge.`);

    for (const match of matches) {
      await this.deleteQuiz(match.id);
    }
    console.log("🧹 [CLEANUP] Done.");
  }

  // Node Mapping methods
  async getNodeContentMappings(mapId: number): Promise<NodeContentMapping[]> {
    return this.db.select().from(nodeContentMappings).where(eq(nodeContentMappings.mapId, mapId));
  }

  async getNodeContentMapping(mapId: number, nodeId: string): Promise<NodeContentMapping | undefined> {
    const [mapping] = await this.db.select().from(nodeContentMappings).where(
      and(
        eq(nodeContentMappings.mapId, mapId),
        eq(nodeContentMappings.nodeId, nodeId)
      )
    );
    return mapping;
  }

  async upsertNodeContentMapping(mapping: InsertNodeContentMapping): Promise<NodeContentMapping> {
    const [result] = await this.db.insert(nodeContentMappings)
      .values(mapping)
      .onConflictDoUpdate({
        target: [nodeContentMappings.mapId, nodeContentMappings.nodeId],
        set: {
          subcategoryId: mapping.subcategoryId,
          additionalSubcategories: mapping.additionalSubcategories,
          additionalQuizzes: mapping.additionalQuizzes,
          overrideLabel: mapping.overrideLabel,
          isSpecial: mapping.isSpecial,
        }
      })
      .returning();
    return result;
  }
}

