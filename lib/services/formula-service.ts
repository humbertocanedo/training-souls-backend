import { prisma } from '../prisma';
import type { QuizAnswers } from './quiz-service';

export interface UserContext {
  weight: number;
  trainingTime: 'morning' | 'midday' | 'afternoon' | 'evening';
  isNewUser: boolean;
  isSensitive: boolean;
  isEveningTrainer: boolean;
}

export interface FormulaIngredient {
  ingredient: {
    id: string;
    name: string;
    category: string;
    description: string;
    dosageMin: number;
    dosageMax: number;
    dosageUnit: string;
    scienceRating: number;
    caffeineContent: number | null;
  };
  dosage: number;
  unit: string;
  reason: string;
}

export interface Formula {
  id: string;
  ingredients: FormulaIngredient[];
  totalCaffeine: number;
  soulName: string;
}

/**
 * Extract user context from quiz answers
 */
export function getUserContextFromAnswers(answers: QuizAnswers): UserContext {
  const considerations = answers['q10-considerations'];
  const considerationsArray = Array.isArray(considerations)
    ? considerations
    : [considerations];

  const timing = answers['q7-timing'] as string;
  const timingMap: Record<string, UserContext['trainingTime']> = {
    dawn: 'morning',
    midday: 'midday',
    afternoon: 'afternoon',
    night: 'evening',
  };

  const weight = extractWeight(answers);

  return {
    weight,
    trainingTime: timingMap[timing] || 'morning',
    isNewUser: considerationsArray.includes('first-timer'),
    isSensitive:
      considerationsArray.includes('stim-sensitive') ||
      considerationsArray.includes('sleep-priority'),
    isEveningTrainer:
      considerationsArray.includes('evening-trainer') || timing === 'night',
  };
}

/**
 * Generate a personalized formula based on soul and user context
 */
export async function generateFormula(
  soulId: string,
  answers: QuizAnswers
): Promise<Formula> {
  // Fetch soul from database
  const soul = await prisma.soul.findUnique({
    where: { id: soulId },
  });

  if (!soul) {
    throw new Error('Soul not found');
  }

  // Extract user context
  const userContext = getUserContextFromAnswers(answers);
  const weight = userContext.weight;
  const scaleFactor = calculateScaleFactor(weight);

  const ingredients: FormulaIngredient[] = [];

  // 1. ENERGY & STIMULANTS LAYER
  ingredients.push(...(await getEnergyIngredients(soul, userContext)));

  // 2. PUMP LAYER
  ingredients.push(...(await getPumpIngredients(soul, scaleFactor)));

  // 3. STRENGTH LAYER
  ingredients.push(...(await getStrengthIngredients(soul)));

  // 4. ENDURANCE LAYER
  ingredients.push(...(await getEnduranceIngredients(soul, scaleFactor)));

  // 5. FOCUS LAYER
  ingredients.push(...(await getFocusIngredients(soul)));

  // 6. HYDRATION & ELECTROLYTES
  ingredients.push(...(await getHydrationIngredients(soul)));

  // Calculate total caffeine
  const totalCaffeine = ingredients.reduce((total, item) => {
    const caffeine = item.ingredient.caffeineContent || 0;
    return total + item.dosage * caffeine;
  }, 0);

  return {
    id: generateFormulaId(),
    ingredients,
    totalCaffeine: Math.round(totalCaffeine),
    soulName: soul.name,
  };
}

// Layer functions

async function getEnergyIngredients(
  soul: any,
  context: UserContext
): Promise<FormulaIngredient[]> {
  const ingredients: FormulaIngredient[] = [];
  let minCaffeine = soul.caffeineMin;
  let maxCaffeine = soul.caffeineMax;

  // Adjust for context
  if (context.isNewUser) {
    maxCaffeine = Math.round(maxCaffeine * 0.7);
  }
  if (context.isSensitive) {
    maxCaffeine = Math.round(maxCaffeine * 0.6);
  }
  if (context.isEveningTrainer || context.trainingTime === 'evening') {
    maxCaffeine = Math.round(maxCaffeine * 0.5);
  }

  const targetCaffeine = Math.round((minCaffeine + maxCaffeine) / 2);

  if (targetCaffeine > 0) {
    // Caffeine Anhydrous
    const caffeine = await getIngredientByName('Caffeine Anhydrous');
    if (caffeine) {
      ingredients.push({
        ingredient: caffeine,
        dosage: targetCaffeine,
        unit: 'mg',
        reason:
          soul.intensity >= 7
            ? 'Maximum energy and aggression'
            : 'Optimal energy without overstimulation',
      });
    }

    // L-Theanine (paired with caffeine for smooth energy)
    const theanine = await getIngredientByName('L-Theanine');
    if (theanine && targetCaffeine >= 150) {
      ingredients.push({
        ingredient: theanine,
        dosage: Math.round(targetCaffeine * 0.5),
        unit: 'mg',
        reason: 'Smooth, focused energy without jitters',
      });
    }

    // Theobromine for sustained energy
    if (soul.intensity >= 6 && targetCaffeine >= 200) {
      const theobromine = await getIngredientByName('Theobromine');
      if (theobromine) {
        ingredients.push({
          ingredient: theobromine,
          dosage: 200,
          unit: 'mg',
          reason: 'Long-lasting, smooth energy throughout your session',
        });
      }
    }
  }

  return ingredients;
}

async function getPumpIngredients(
  soul: any,
  scaleFactor: number
): Promise<FormulaIngredient[]> {
  const ingredients: FormulaIngredient[] = [];
  const pumpLevel = soul.pumpLevel;

  const citrullineDoses: Record<string, number> = {
    light: 4000,
    moderate: 6000,
    high: 8000,
    maximum: 10000,
  };

  const citrulline = await getIngredientByName('L-Citrulline');
  if (citrulline && pumpLevel !== 'light') {
    const baseDose = citrullineDoses[pumpLevel] || 6000;
    ingredients.push({
      ingredient: citrulline,
      dosage: Math.round(baseDose * scaleFactor),
      unit: 'mg',
      reason:
        pumpLevel === 'maximum'
          ? 'MAXIMUM muscle pumps and blood flow'
          : 'Enhanced blood flow and muscle pumps',
    });
  }

  // Add beetroot for heavy endurance focus
  if (soul.enduranceFocus === 'heavy') {
    const beetroot = await getIngredientByName('Beetroot Extract');
    if (beetroot) {
      ingredients.push({
        ingredient: beetroot,
        dosage: 500,
        unit: 'mg',
        reason: 'Improved oxygen utilization and endurance',
      });
    }
  }

  return ingredients;
}

async function getStrengthIngredients(soul: any): Promise<FormulaIngredient[]> {
  const ingredients: FormulaIngredient[] = [];
  const strengthFocus = soul.strengthFocus;

  if (strengthFocus === 'heavy' || strengthFocus === 'moderate') {
    // Creatine Monohydrate
    const creatine = await getIngredientByName('Creatine Monohydrate');
    if (creatine) {
      ingredients.push({
        ingredient: creatine,
        dosage: 5000,
        unit: 'mg',
        reason:
          strengthFocus === 'heavy'
            ? 'Maximum strength and power output'
            : 'Enhanced strength and power',
      });
    }

    // Betaine
    const betaine = await getIngredientByName('Betaine Anhydrous');
    if (betaine) {
      ingredients.push({
        ingredient: betaine,
        dosage: 2500,
        unit: 'mg',
        reason: 'Increased power output and strength',
      });
    }
  }

  return ingredients;
}

async function getEnduranceIngredients(
  soul: any,
  scaleFactor: number
): Promise<FormulaIngredient[]> {
  const ingredients: FormulaIngredient[] = [];
  const enduranceFocus = soul.enduranceFocus;

  if (enduranceFocus === 'heavy' || enduranceFocus === 'moderate') {
    const betaAlanineDoses: Record<string, number> = {
      heavy: 5000,
      moderate: 3200,
    };

    const betaAlanine = await getIngredientByName('Beta-Alanine');
    if (betaAlanine) {
      const baseDose = betaAlanineDoses[enduranceFocus] || 3200;
      ingredients.push({
        ingredient: betaAlanine,
        dosage: Math.round(baseDose * Math.min(scaleFactor, 1.1)),
        unit: 'mg',
        reason:
          enduranceFocus === 'heavy'
            ? 'Delays fatigue for extended endurance'
            : 'Buffers lactic acid for improved performance',
      });
    }
  }

  // Add taurine for most archetypes
  if (enduranceFocus !== 'none') {
    const taurine = await getIngredientByName('Taurine');
    if (taurine) {
      ingredients.push({
        ingredient: taurine,
        dosage: enduranceFocus === 'heavy' ? 2000 : 1000,
        unit: 'mg',
        reason: 'Enhanced endurance and cellular hydration',
      });
    }
  }

  return ingredients;
}

async function getFocusIngredients(soul: any): Promise<FormulaIngredient[]> {
  const ingredients: FormulaIngredient[] = [];
  const focusLevel = soul.focusLevel;

  const tyrosineDoses: Record<string, number> = {
    light: 0,
    moderate: 1000,
    high: 1500,
    maximum: 2000,
  };

  const tyrosine = await getIngredientByName('L-Tyrosine');
  if (tyrosine && focusLevel !== 'light') {
    ingredients.push({
      ingredient: tyrosine,
      dosage: tyrosineDoses[focusLevel] || 1000,
      unit: 'mg',
      reason:
        focusLevel === 'maximum'
          ? 'Maximum mental focus and clarity'
          : 'Enhanced focus and stress management',
    });
  }

  // Alpha-GPC for high focus
  if (focusLevel === 'maximum' || focusLevel === 'high') {
    const alphaGPC = await getIngredientByName('Alpha-GPC');
    if (alphaGPC) {
      ingredients.push({
        ingredient: alphaGPC,
        dosage: focusLevel === 'maximum' ? 600 : 300,
        unit: 'mg',
        reason: 'Enhanced mind-muscle connection and cognitive function',
      });
    }
  }

  return ingredients;
}

async function getHydrationIngredients(soul: any): Promise<FormulaIngredient[]> {
  const ingredients: FormulaIngredient[] = [];

  // Sodium for pump and hydration
  const sodium = await getIngredientByName('Sodium');
  if (sodium) {
    const sodiumDose =
      soul.pumpLevel === 'maximum'
        ? 500
        : soul.enduranceFocus === 'heavy'
        ? 500
        : 300;

    ingredients.push({
      ingredient: sodium,
      dosage: sodiumDose,
      unit: 'mg',
      reason: 'Enhanced hydration and muscle pumps',
    });
  }

  // Potassium
  const potassium = await getIngredientByName('Potassium');
  if (potassium) {
    const potassiumDose = soul.enduranceFocus === 'heavy' ? 400 : 300;

    ingredients.push({
      ingredient: potassium,
      dosage: potassiumDose,
      unit: 'mg',
      reason: 'Muscle function and hydration support',
    });
  }

  return ingredients;
}

// Helper functions

async function getIngredientByName(name: string) {
  const ingredient = await prisma.ingredient.findUnique({
    where: { name },
  });

  return ingredient
    ? {
        id: ingredient.id,
        name: ingredient.name,
        category: ingredient.category,
        description: ingredient.description,
        dosageMin: ingredient.dosageMin,
        dosageMax: ingredient.dosageMax,
        dosageUnit: ingredient.dosageUnit,
        scienceRating: ingredient.scienceRating,
        caffeineContent: ingredient.caffeineContent,
      }
    : null;
}

function extractWeight(answers: QuizAnswers): number {
  const weightAnswer = answers['q9-body-size'];
  if (!weightAnswer) return 75; // default

  const weightMap: Record<string, number> = {
    compact: 55,
    athletic: 67.5,
    powerful: 82.5,
    massive: 95,
  };

  return weightMap[weightAnswer as string] || 75;
}

function calculateScaleFactor(weight: number): number {
  const baseFactor = weight / 75; // 75kg as baseline
  return Math.max(0.85, Math.min(1.15, baseFactor)); // Clamp between 0.85 and 1.15
}

function generateFormulaId(): string {
  return `formula_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
