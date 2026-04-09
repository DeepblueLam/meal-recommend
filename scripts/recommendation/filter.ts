import type { RecipeCandidate, UserProfile, DishFeedback } from './types';

/**
 * 过滤规则：满足以下条件的菜品直接排除
 */
export function filterCandidates(
  candidates: RecipeCandidate[],
  user: UserProfile,
  recentFeedback: DishFeedback[]
): RecipeCandidate[] {
  // 1. 构建黑名单（评分 ≤2 的菜）
  const blackList = recentFeedback
    .filter(f => f.rating <= 2)
    .slice(0, 10)
    .map(f => f.dishName);

  // 2. 构建厌恶食材集合
  const dislikedSet = new Set(user.dislikedIngredients);

  // 3. 过滤
  return candidates.filter(candidate => {
    // 排除黑名单菜品
    if (blackList.some(name => candidate.name.includes(name) || name.includes(candidate.name))) {
      return false;
    }

    // 排除含厌恶食材的菜
    const candidateIngredients = candidate.ingredients.map(i => i.toLowerCase());
    for (const disliked of user.dislikedIngredients) {
      if (candidateIngredients.some(i => i.includes(disliked.toLowerCase()))) {
        return false;
      }
    }

    // 排除过敏原
    for (const allergy of user.allergies) {
      if (candidateIngredients.some(i => i.includes(allergy.toLowerCase()))) {
        return false;
      }
    }

    // 排除超时
    if (candidate.estimatedTime > user.maxCookTime * 1.5) {
      return false;
    }

    return true;
  });
}

/**
 * 辣度过滤
 */
export function filterBySpiceLevel(
  candidates: RecipeCandidate[],
  spiceLevel: UserProfile['spiceLevel']
): RecipeCandidate[] {
  // 简单判断：菜名或食材中含辣字眼的
  return candidates.filter(c => {
    if (spiceLevel === '不吃辣') {
      const isSpicy = c.name.includes('辣') || 
        c.ingredients.some(i => i.includes('辣') || i.includes('辣椒') || i.includes('朝天椒'));
      return !isSpicy;
    }
    return true;
  });
}

/**
 * 热量过滤：偏离目标 >50% 直接排除
 */
export function filterByCalories(
  candidates: RecipeCandidate[],
  caloriesTarget: number
): RecipeCandidate[] {
  return candidates.filter(c => {
    if (!c.estimatedCalories) return true;
    const ratio = c.estimatedCalories / caloriesTarget;
    return ratio >= 0.5 && ratio <= 1.5;
  });
}
