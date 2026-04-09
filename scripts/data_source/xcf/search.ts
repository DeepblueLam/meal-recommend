import { chromium } from 'cheerio';
import type { RecipeCandidate } from '../../recommendation/types';

const XCF_BASE_URL = 'https://www.xiachufang.com';

/**
 * 搜索菜谱
 */
export async function searchRecipes(keyword: string, page: number = 1): Promise<RecipeCandidate[]> {
  try {
    const url = `${XCF_BASE_URL}/search/?keyword=${encodeURIComponent(keyword)}&page=${page}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });

    if (!response.ok) {
      console.error(`[XCF] Search failed: ${response.status}`);
      return [];
    }

    const html = await response.text();
    const $ = chromium.load(html);

    const recipes: RecipeCandidate[] = [];

    // 解析搜索结果
    $('.recipe-list .recipe').each((_, el) => {
      const name = $(el).find('.recipe-name').text().trim();
      const url = $(el).find('a').attr('href') || '';
      const image = $(el).find('img').attr('src') || '';
      const desc = $(el).find('.recipe-desc').text().trim();

      // 提取食材
      const ingredients: string[] = [];
      $(el).find('.recipe-ingredients li').each((_, ing) => {
        ingredients.push($(ing).text().trim());
      });

      if (name) {
        recipes.push({
          id: extractRecipeId(url),
          name,
          url: url.startsWith('http') ? url : `${XCF_BASE_URL}${url}`,
          ingredients,
          difficulty: estimateDifficulty(desc),
          estimatedTime: estimateTime(desc),
          imageUrl: image,
        });
      }
    });

    return recipes;

  } catch (error) {
    console.error('[XCF] searchRecipes error:', error);
    return [];
  }
}

/**
 * 提取菜谱 ID
 */
function extractRecipeId(url: string): string {
  const match = url.match(/recipe\/(\d+)/);
  return match ? match[1] : '';
}

/**
 * 从描述估算难度
 */
function estimateDifficulty(desc: string): '简单' | '中等' | '困难' {
  const difficult = ['红烧', '糖醋', '油炸', '发酵'];
  const easy = ['凉拌', '快手', '简单', '懒人'];

  if (difficult.some(k => desc.includes(k))) return '困难';
  if (easy.some(k => desc.includes(k))) return '简单';
  return '中等';
}

/**
 * 从描述估算时间
 */
function estimateTime(desc: string): number {
  const match = desc.match(/(\d+)\s*分钟|(\d+)\s*min/);
  if (match) {
    return parseInt(match[1] || match[2]);
  }
  return 20; // 默认20分钟
}

/**
 * 根据食材搜索菜谱
 */
export async function searchByIngredients(ingredients: string[]): Promise<RecipeCandidate[]> {
  // 最多使用前3个食材搜索
  const keywords = ingredients.slice(0, 3);
  const results: RecipeCandidate[] = [];

  for (const keyword of keywords) {
    const recipes = await searchRecipes(keyword);
    results.push(...recipes);
  }

  // 去重
  const unique = results.filter((recipe, index, self) => 
    index === self.findIndex(r => r.id === recipe.id)
  );

  return unique;
}
