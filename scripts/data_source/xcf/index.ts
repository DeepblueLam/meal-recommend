import type { RecipeCandidate } from '../../recommendation/types';
import { searchRecipes, searchByIngredients } from './search';
import { getRecipeDetail } from './detail';

// 缓存
const recipeCache = new Map<string, { data: RecipeCandidate; timestamp: number }>();
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000; // 7 天

/**
 * 搜索菜谱（带缓存）
 */
export async function searchRecipesWithCache(
  keyword: string,
  page: number = 1
): Promise<RecipeCandidate[]> {
  const cacheKey = `search:${keyword}:${page}`;
  const cached = recipeCache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return [cached.data];
  }

  const results = await searchRecipes(keyword, page);

  if (results.length > 0) {
    recipeCache.set(cacheKey, { data: results[0], timestamp: Date.now() });
  }

  return results;
}

/**
 * 根据食材搜索菜谱
 */
export async function searchByIngredientsWithCache(
  ingredients: string[]
): Promise<RecipeCandidate[]> {
  const cacheKey = `ingredients:${ingredients.sort().join(',')}`;
  const cached = recipeCache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return [cached.data];
  }

  const results = await searchByIngredients(ingredients);

  if (results.length > 0) {
    recipeCache.set(cacheKey, { data: results[0], timestamp: Date.now() });
  }

  return results;
}

/**
 * 获取菜谱详情（带缓存）
 */
export async function getRecipeDetailWithCache(
  recipeId: string
): Promise<RecipeCandidate | null> {
  const cached = recipeCache.get(`detail:${recipeId}`);

  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const detail = await getRecipeDetail(recipeId);

  if (detail) {
    recipeCache.set(`detail:${recipeId}`, { data: detail, timestamp: Date.now() });
  }

  return detail;
}

/**
 * 清除缓存
 */
export function clearCache(): void {
  recipeCache.clear();
}

// 导出搜索和详情接口
export { searchRecipes, searchByIngredients, getRecipeDetail };
