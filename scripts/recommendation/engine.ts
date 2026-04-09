import type { 
  RecommendContext, 
  RecommendResult, 
  RecipeCandidate,
  UserProfile,
  SeasonalData,
  DishFeedback
} from './types';
import { filterCandidates, filterBySpiceLevel, filterByCalories } from './filter';
import { scoreCandidate, aggregateLikedIngredients } from './scorer';

/**
 * 推荐引擎主类
 */
export class RecommendationEngine {
  constructor(private context: RecommendContext) {}

  /**
   * 执行推荐
   */
  async recommend(candidates: RecipeCandidate[], topN: number = 5): Promise<RecommendResult[]> {
    // 1. 过滤
    let filtered = filterCandidates(candidates, this.context.user, this.context.recentFeedback);
    filtered = filterBySpiceLevel(filtered, this.context.user.spiceLevel);
    filtered = filterByCalories(filtered, this.context.user.caloriesTarget);

    // 2. 评分
    const scored = filtered.map(c => ({
      candidate: c,
      score: scoreCandidate(c, this.context),
    }));

    // 3. 排序
    scored.sort((a, b) => b.score - a.score);

    // 4. 取 Top N 并生成结果
    const topCandidates = scored.slice(0, topN);

    return topCandidates.map(({ candidate, score }) => this.buildResult(candidate, score));
  }

  /**
   * 构建推荐结果
   */
  private buildResult(candidate: RecipeCandidate, score: number): RecommendResult {
    const likedIngredients = aggregateLikedIngredients(this.context.recentFeedback);
    const seasonalNames = this.context.seasonal.availableFoods.map(f => f.name);
    
    // 找到匹配的时令食材
    const matchedSeasonal = candidate.ingredients.filter(ing =>
      seasonalNames.some(sn => sn.includes(ing) || ing.includes(sn))
    );

    // 生成推荐理由
    const reason = this.generateReason(candidate, matchedSeasonal, likedIngredients);

    // 映射购物商品
    const shoppingItems = candidate.ingredients.map(ing => {
      const special = this.context.seasonal.specials.find(s => 
        s.name.includes(ing) || ing.includes(s.name)
      );
      return {
        name: ing,
        price: special?.price,
        platform: '叮咚',
      };
    });

    return {
      dishName: candidate.name,
      score,
      scoreBreakdown: {
        season: matchedSeasonal.length > 0 ? 30 : 0,
        preference: candidate.ingredients.filter(i => likedIngredients.includes(i)).length * 20 + 50,
        diet: 100,
        difficulty: 100,
      },
      reason,
      ingredients: candidate.ingredients,
      platform: this.context.user.preferredPlatform,
      estimatedTime: candidate.estimatedTime,
      estimatedCalories: candidate.estimatedCalories,
      recipeUrl: candidate.url,
      shoppingItems,
    };
  }

  /**
   * 生成推荐理由
   */
  private generateReason(
    candidate: RecipeCandidate, 
    matchedSeasonal: string[],
    likedIngredients: string[]
  ): string {
    const parts: string[] = [];

    if (matchedSeasonal.length > 0) {
      parts.push(`${matchedSeasonal[0]}正当季，新鲜脆嫩`);
    }

    const likedMatch = candidate.ingredients.filter(i => likedIngredients.includes(i));
    if (likedMatch.length > 0) {
      parts.push(`你之前喜欢${likedMatch[0]}类菜品`);
    }

    if (candidate.estimatedTime <= 20) {
      parts.push('制作简单，20分钟内搞定');
    }

    if (candidate.estimatedCalories && candidate.estimatedCalories < this.context.user.caloriesTarget * 0.4) {
      parts.push('热量较低，适合减脂期');
    }

    return parts.length > 0 ? parts.join('，') : '综合评估推荐';
  }
}

/**
 * 创建推荐上下文
 */
export async function buildRecommendContext(
  user: UserProfile,
  seasonal: SeasonalData,
  recentFeedback: DishFeedback[]
): Promise<RecommendContext> {
  return {
    user,
    seasonal,
    recentFeedback,
    currentTime: new Date(),
  };
}

/**
 * 执行推荐（便捷函数）
 */
export async function recommend(
  user: UserProfile,
  seasonal: SeasonalData,
  recentFeedback: DishFeedback[],
  candidates: RecipeCandidate[],
  topN: number = 5
): Promise<RecommendResult[]> {
  const context = await buildRecommendContext(user, seasonal, recentFeedback);
  const engine = new RecommendationEngine(context);
  return engine.recommend(candidates, topN);
}
