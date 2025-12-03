import { prisma } from '../prisma';

// Type definitions
export type IntensityType = 'explosive' | 'steady' | 'mixed';
export type DurationType = 'sprint' | 'marathon' | 'mixed';
export type FocusType = 'aggressive' | 'controlled' | 'flow';
export type EnergyPattern = 'burst' | 'sustained' | 'balanced';
export type StimTolerance = 'none' | 'low' | 'moderate' | 'high';

export interface QuizAnswers {
  [questionId: string]: string | string[];
}

export interface DimensionScores {
  intensity: IntensityType;
  duration: DurationType;
  focus: FocusType;
  energyPattern: EnergyPattern;
  stimTolerance: StimTolerance;
  intensityScore: number;
  durationScore: number;
  focusScore: number;
  energyScore: number;
}

interface RawScores {
  intensity: number;
  duration: number;
  focus: number;
  energy: number;
  stimTolerance: number;
}

interface QuizOption {
  id: string;
  text: string;
  scores: {
    intensity?: number;
    duration?: number;
    focus?: number;
    energy?: number;
    stimTolerance?: number;
  };
}

interface QuizQuestionWithOptions {
  id: string;
  questionId: string;
  options: QuizOption[];
}

/**
 * Calculate dimension scores from quiz answers
 */
export async function calculateDimensionScores(
  answers: QuizAnswers
): Promise<DimensionScores> {
  // Fetch quiz questions from database
  const questions = await prisma.quizQuestion.findMany({
    orderBy: { order: 'asc' },
  });

  const scores: RawScores = {
    intensity: 0,
    duration: 0,
    focus: 0,
    energy: 0,
    stimTolerance: 0,
  };

  const counts = {
    intensity: 0,
    duration: 0,
    focus: 0,
    energy: 0,
    stimTolerance: 0,
  };

  // Calculate raw scores from all answers
  Object.entries(answers).forEach(([questionId, answerIds]) => {
    const question = questions.find((q) => q.questionId === questionId);
    if (!question) return;

    const selectedIds = Array.isArray(answerIds) ? answerIds : [answerIds];
    const options = (question.options as QuizOption[]) || [];

    selectedIds.forEach((answerId) => {
      const option = options.find((opt) => opt.id === answerId);
      if (!option || !option.scores) return;

      // Add scores from this option
      if (option.scores.intensity !== undefined) {
        scores.intensity += option.scores.intensity;
        counts.intensity++;
      }
      if (option.scores.duration !== undefined) {
        scores.duration += option.scores.duration;
        counts.duration++;
      }
      if (option.scores.focus !== undefined) {
        scores.focus += option.scores.focus;
        counts.focus++;
      }
      if (option.scores.energy !== undefined) {
        scores.energy += option.scores.energy;
        counts.energy++;
      }
      if (option.scores.stimTolerance !== undefined) {
        scores.stimTolerance += option.scores.stimTolerance;
        counts.stimTolerance++;
      }
    });
  });

  // Average the scores
  const avgScores = {
    intensity: counts.intensity > 0 ? scores.intensity / counts.intensity : 50,
    duration: counts.duration > 0 ? scores.duration / counts.duration : 50,
    focus: counts.focus > 0 ? scores.focus / counts.focus : 50,
    energy: counts.energy > 0 ? scores.energy / counts.energy : 50,
    stimTolerance:
      counts.stimTolerance > 0 ? scores.stimTolerance / counts.stimTolerance : 50,
  };

  // Convert scores to types
  const dimensionScores: DimensionScores = {
    intensity: scoreToIntensityType(avgScores.intensity),
    duration: scoreToDurationType(avgScores.duration),
    focus: scoreToFocusType(avgScores.focus),
    energyPattern: scoreToEnergyPattern(avgScores.energy),
    stimTolerance: scoreToStimTolerance(avgScores.stimTolerance),
    intensityScore: Math.round(avgScores.intensity),
    durationScore: Math.round(avgScores.duration),
    focusScore: Math.round(avgScores.focus),
    energyScore: Math.round(avgScores.energy),
  };

  return dimensionScores;
}

/**
 * Find the best matching soul for given dimension scores
 */
export async function findBestSoul(dimensionScores: DimensionScores) {
  const souls = await prisma.soul.findMany();

  let bestMatch = souls[0];
  let bestScore = 0;

  souls.forEach((soul) => {
    let matchScore = 0;

    // Exact dimension matches are worth a lot
    if (soul.dimensionIntensity === dimensionScores.intensity) matchScore += 30;
    if (soul.dimensionDuration === dimensionScores.duration) matchScore += 25;
    if (soul.dimensionFocus === dimensionScores.focus) matchScore += 20;
    if (soul.dimensionEnergyPattern === dimensionScores.energyPattern)
      matchScore += 15;
    if (soul.dimensionStimTolerance === dimensionScores.stimTolerance)
      matchScore += 10;

    // Partial matches for mixed states
    if (soul.dimensionIntensity === 'mixed' && dimensionScores.intensity !== 'mixed')
      matchScore += 10;
    if (soul.dimensionDuration === 'mixed' && dimensionScores.duration !== 'mixed')
      matchScore += 10;

    if (matchScore > bestScore) {
      bestScore = matchScore;
      bestMatch = soul;
    }
  });

  return bestMatch;
}

/**
 * Calculate match percentage between soul and dimension scores
 */
export function calculateMatchPercentage(
  soul: {
    dimensionIntensity: string;
    dimensionDuration: string;
    dimensionFocus: string;
    dimensionEnergyPattern: string;
    dimensionStimTolerance: string;
  },
  dimensionScores: DimensionScores
): number {
  let matches = 0;
  const total = 5;

  if (soul.dimensionIntensity === dimensionScores.intensity) matches++;
  if (soul.dimensionDuration === dimensionScores.duration) matches++;
  if (soul.dimensionFocus === dimensionScores.focus) matches++;
  if (soul.dimensionEnergyPattern === dimensionScores.energyPattern) matches++;
  if (soul.dimensionStimTolerance === dimensionScores.stimTolerance) matches++;

  return Math.round((matches / total) * 100);
}

/**
 * Calculate match scores for all souls
 */
export async function calculateAllSoulScores(
  dimensionScores: DimensionScores
): Promise<Record<string, number>> {
  const souls = await prisma.soul.findMany();
  const scores: Record<string, number> = {};

  souls.forEach((soul) => {
    const matchPercentage = calculateMatchPercentage(soul, dimensionScores);
    scores[soul.slug] = matchPercentage;
  });

  return scores;
}

// Helper functions to convert numeric scores to types

function scoreToIntensityType(score: number): IntensityType {
  if (score >= 65) return 'explosive';
  if (score >= 35) return 'mixed';
  return 'steady';
}

function scoreToDurationType(score: number): DurationType {
  if (score >= 65) return 'marathon';
  if (score >= 35) return 'mixed';
  return 'sprint';
}

function scoreToFocusType(score: number): FocusType {
  if (score >= 70) return 'aggressive';
  if (score >= 40) return 'controlled';
  return 'flow';
}

function scoreToEnergyPattern(score: number): EnergyPattern {
  if (score >= 65) return 'burst';
  if (score >= 35) return 'balanced';
  return 'sustained';
}

function scoreToStimTolerance(score: number): StimTolerance {
  if (score >= 70) return 'high';
  if (score >= 40) return 'moderate';
  if (score >= 15) return 'low';
  return 'none';
}
