import { chromium } from 'cheerio';
import type { RecipeCandidate } from '../../recommendation/types';

const XCF_BASE_URL = 'https://www.xiachufang.com';

/**
 * 获取菜谱详情
 */
export async function getRecipeDetail(recipeId: string): Promise<RecipeCandidate | null> {
  try {
    const url = `${XCF_BASE_URL}/recipe/${recipeId}/`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });

    if (!response.ok) {
      console.error(`[XCF] getRecipeDetail failed: ${response.status}`);
      return null;
    }

    const html = await response.text();
    const $ = chromium.load(html);

    const name = $('h1.page-title').text().trim() || '';
    const image = $('.recipe-image img').attr('src') || '';
    const desc = $('.recipe-desc').text().trim();

    // 提取食材列表
    const ingredients: string[] = [];
    $('.recipe-ingredients .ingredient').each((_, el) => {
      const amount = $(el).find('.amount').text().trim();
      const name_text = $(el).find('.name').text().trim();
      if (name_text) {
        ingredients.push(name_text);
      }
    });

    // 提取步骤
    const steps: string[] = [];
    $('.recipe-steps .step').each((_, el) => {
      steps.push($(el).find('.desc').text().trim());
    });

    // 提取分类信息
    const category = $('.recipe-category .tag').first().text().trim() || '';

    return {
      id: recipeId,
      name,
      url,
      ingredients,
      difficulty: estimateDifficulty(desc),
      estimatedTime: estimateTime(desc),
      estimatedCalories: extractCalories(desc),
      cuisine: category,
      steps,
      imageUrl: image,
    };

  } catch (error) {
    console.error('[XCF] getRecipeDetail error:', error);
    return null;
  }
}

/**
 * 估算难度
 */
function estimateDifficulty(desc: string): '简单' | '中等' | '困难' {
  const difficult = ['红烧', '糖醋', '油炸', '发酵', '烘焙'];
  const easy = ['凉拌', '快手', '蒸', '煮'];

  if (difficult.some(k => desc.includes(k))) return '困难';
  if (easy.some(k => desc.includes(k))) return '简单';
  return '中等';
}

/**
 * 估算时间
 */
function estimateTime(desc: string): number {
  // 匹配 "X分钟" 或 "X小时"
  const minMatch = desc.match(/(\d+)\s*分钟/);
  if (minMatch) return parseInt(minMatch[1]);

  const hourMatch = desc.match(/(\d+)\s*小时/);
  if (hourMatch) return parseInt(hourMatch[1]) * 60;

  // 默认时间
  return 30;
}

/**
 * 提取热量
 */
function extractCalories(desc: string): number | undefined {
  const match = desc.match(/(\d+)\s*千卡|(\d+)\s*kcal/);
  if (match) return parseInt(match[1] || match[2]);
  return undefined;
}

/**
 * 批量获取菜谱详情
 */
export async function getRecipeDetails(
  recipeIds: string[]
): Promise<(RecipeCandidate | null)[]> {
  const results = await Promise.all(
    recipeIds.map(id => getRecipeDetail(id))
  );
  return results;
}
