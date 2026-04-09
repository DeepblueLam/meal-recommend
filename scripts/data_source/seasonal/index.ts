import type { SeasonalData } from '../../recommendation/types';
import { fetchDingdongSeasonal } from './dingdong';

// 月份时令表
const MONTHLY_SEASONAL: Record<number, string[]> = {
  1: ['白菜', '萝卜', '冬笋', '菠菜', '韭菜'],
  2: ['荠菜', '春笋', '香椿', '韭菜'],
  3: ['春笋', '香椿', '荠菜', '豌豆', '蚕豆'],
  4: ['春笋', '豌豆', '蚕豆', '荠菜', '韭菜'],
  5: ['蚕豆', '豌豆', '黄瓜', '西红柿', '蒜苔'],
  6: ['黄瓜', '西红柿', '茄子', '豇豆', '丝瓜'],
  7: ['茄子', '黄瓜', '丝瓜', '苦瓜', '豇豆'],
  8: ['丝瓜', '苦瓜', '茄子', '南瓜', '冬瓜'],
  9: ['南瓜', '冬瓜', '莲藕', '芋头', '菱角'],
  10: ['莲藕', '芋头', '菱角', '茭白', '茨菇'],
  11: ['冬笋', '萝卜', '白菜', '芥菜', '菠菜'],
  12: ['冬笋', '萝卜', '白菜', '芥菜', '菠菜'],
};

/**
 * 获取当前月份的时令食材
 */
export function getSeasonalIngredients(month?: number): string[] {
  const currentMonth = month || new Date().getMonth() + 1;
  return MONTHLY_SEASONAL[currentMonth] || [];
}

/**
 * 加载静态时令数据
 */
export function getStaticSeasonalData(): SeasonalData {
  const month = new Date().getMonth() + 1;
  const seasonalIngredients = getSeasonalIngredients(month);

  return {
    updateTime: new Date().toISOString(),
    availableFoods: seasonalIngredients.map(name => ({
      name,
      category: getCategoryForIngredient(name),
    })),
    specials: [], // 静态数据无特价信息
  };
}

/**
 * 根据食材判断分类
 */
function getCategoryForIngredient(name: string): string {
  const categories: Record<string, string[]> = {
    '蔬菜': ['白菜', '萝卜', '菠菜', '韭菜', '荠菜', '春笋', '香椿', '豌豆', '蚕豆', '黄瓜', '西红柿', '茄子', '丝瓜', '苦瓜', '南瓜', '冬瓜', '莲藕', '芋头', '菱角', '茭白', '茨菇', '芥菜', '蒜苔', '豇豆'],
    '肉类': ['猪肉', '牛肉', '羊肉', '鸡肉', '鸭肉'],
    '水产': ['鱼', '虾', '蟹', '贝'],
  };

  for (const [category, ingredients] of Object.entries(categories)) {
    if (ingredients.includes(name)) {
      return category;
    }
  }
  return '其他';
}

/**
 * 获取时令数据（优先叮咚，fallback 静态）
 */
export async function getSeasonalData(): Promise<SeasonalData> {
  try {
    // 尝试从叮咚获取
    const dingdongData = await fetchDingdongSeasonal();
    if (dingdongData.availableFoods.length > 0) {
      return dingdongData;
    }
  } catch (error) {
    console.error('[Seasonal] Failed to fetch from Dingdong:', error);
  }

  // Fallback 到静态数据
  console.log('[Seasonal] Using static seasonal data');
  return getStaticSeasonalData();
}

/**
 * 检查食材是否当季
 */
export function isSeasonal(ingredient: string, month?: number): boolean {
  const seasonal = getSeasonalIngredients(month);
  return seasonal.some(s => s.includes(ingredient) || ingredient.includes(s));
}

/**
 * 获取时令匹配得分
 */
export function getSeasonalMatchScore(ingredients: string[], month?: number): number {
  if (ingredients.length === 0) return 0;
  
  const seasonal = getSeasonalIngredients(month);
  const matchCount = ingredients.filter(ing => 
    seasonal.some(s => s.includes(ing) || ing.includes(s))
  ).length;

  if (matchCount >= 1) return 30;
  if (matchCount > 0) return 15;
  return 0;
}
