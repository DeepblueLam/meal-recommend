import type { RecipeCandidate, UserProfile, DishFeedback, SeasonalData, RecommendContext } from './types';

/**
 * 权重配置
 */
const WEIGHTS = {
  season: 0.30,
  preference: 0.30,
  diet: 0.25,
  difficulty: 0.15,
};

/**
 * 计算时令得分
 */
export function scoreSeason(candidate: RecipeCandidate, seasonal: SeasonalData): number {
  const seasonalFoods = seasonal.availableFoods.map(f => f.name.toLowerCase());
  const candidateIngredients = candidate.ingredients.map(i => i.toLowerCase());

  let matchCount = 0;
  for (const ingredient of candidateIngredients) {
    if (seasonalFoods.some(sf => sf.includes(ingredient) || ingredient.includes(sf))) {
      matchCount++;
    }
  }

  if (matchCount >= 1) return 30;
  if (matchCount > 0) return 15;
  return 0;
}

/**
 * 计算偏好得分
 */
export function scorePreference(
  candidate: RecipeCandidate,
  user: UserProfile,
  recentFeedback: DishFeedback[]
): number {
  let baseScore = 50;

  // 喜欢食材匹配
  const likedSet = new Set(user.likedIngredients.map(i => i.toLowerCase()));
  const candidateIngredients = candidate.ingredients.map(i => i.toLowerCase());
  const likedMatchCount = candidateIngredients.filter(i => 
    likedSet.has(i) || likedSet.has(i.replace(/['"]/g, ''))
  ).length;
  baseScore += likedMatchCount * 20;

  // 菜系匹配
  if (candidate.cuisine && user.likedCuisines.includes(candidate.cuisine)) {
    baseScore += 15;
  }

  // 辣度调整
  if (user.spiceLevel === '微辣' && candidate.name.includes('辣')) {
    baseScore -= 15;
  }

  return Math.min(100, baseScore);
}

/**
 * 计算饮食得分
 */
export function scoreDiet(candidate: RecipeCandidate, user: UserProfile): number {
  if (!candidate.estimatedCalories) return 70; // 无热量数据给中等分

  const ratio = candidate.estimatedCalories / user.caloriesTarget;
  
  if (ratio >= 0.8 && ratio <= 1.2) return 100;
  if (ratio >= 0.6 && ratio <= 1.4) return 80;
  if (ratio >= 0.5 && ratio <= 1.5) return 60;
  if (ratio >= 0.4 && ratio <= 1.6) return 40;
  return 0; // 偏离 >50%
}

/**
 * 计算难度得分
 */
export function scoreDifficulty(candidate: RecipeCandidate, user: UserProfile): number {
  const skillLevel = { '新手': 1, '入门': 2, '熟练': 3, '精通': 4 };
  const difficultyLevel = { '简单': 1, '中等': 2, '困难': 3 };
  
  const userLevel = skillLevel[user.cookingSkill] || 2;
  const dishLevel = difficultyLevel[candidate.difficulty] || 2;
  
  if (userLevel >= dishLevel) return 100;
  if (userLevel === dishLevel - 1) return 60;
  return 30;
}

/**
 * 计算上下文倍数
 */
export function getContextMultiplier(context: RecommendContext): number {
  let multiplier = 1.0;
  const hour = context.currentTime.getHours();
  const dayOfWeek = context.currentTime.getDay();

  // 工作日午间 → +10% "快手菜"权重
  if (hour >= 11 && hour <= 13 && dayOfWeek >= 1 && dayOfWeek <= 5) {
    multiplier *= 1.1;
  }

  // 周末 → +15% "复杂菜"权重
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    multiplier *= 1.15;
  }

  return multiplier;
}

/**
 * 综合评分
 */
export function scoreCandidate(
  candidate: RecipeCandidate,
  context: RecommendContext
): number {
  const sSeason = scoreSeason(candidate, context.seasonal);
  const sPreference = scorePreference(candidate, context.user, context.recentFeedback);
  const sDiet = scoreDiet(candidate, context.user);
  const sDifficulty = scoreDifficulty(candidate, context.user);
  const multiplier = getContextMultiplier(context);

  const total = 
    sSeason * WEIGHTS.season +
    sPreference * WEIGHTS.preference +
    sDiet * WEIGHTS.diet +
    sDifficulty * WEIGHTS.difficulty;

  return Math.round(total * multiplier * 100) / 100; // 保留2位小数
}

/**
 * 聚合用户喜欢的食材
 */
export function aggregateLikedIngredients(feedback: DishFeedback[]): string[] {
  const ingredientScores: Record<string, number> = {};
  
  for (const fb of feedback) {
    const weight = fb.rating >= 4 ? 1.5 : fb.rating <= 2 ? -1 : 0.5;
    for (const ing of fb.ingredients) {
      ingredientScores[ing] = (ingredientScores[ing] || 0) + weight;
    }
  }

  return Object.entries(ingredientScores)
    .filter(([_, score]) => score > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([ing]) => ing);
}
