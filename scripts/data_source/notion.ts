import { Client } from '@notionhq/client';
import type { UserProfile, DishFeedback } from '../recommendation/types';

// Notion SDK client
const notion = new Client({
  auth: process.env.NOTION_TOKEN,
});

// 数据库 ID
const DATABASES = {
  USER_PROFILE: process.env.NOTION_USER_DATABASE_ID || 'user-profile-db-id',
  DISH_FEEDBACK: process.env.NOTION_FEEDBACK_DATABASE_ID || 'dish-feedback-db-id',
  DAILY_MENU: process.env.NOTION_MENU_DATABASE_ID || 'daily-menu-db-id',
};

/**
 * 获取用户画像
 */
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const response = await notion.databases.query({
      database_id: DATABASES.USER_PROFILE,
      filter: {
        property: 'user_id',
        title: { equals: userId },
      },
    });

    if (response.results.length === 0) return null;

    const page = response.results[0] as any;
    const props = page.properties;

    return {
      userId: props.user_id?.title?.[0]?.plain_text || userId,
      dietPlan: props.diet_plan?.select?.name || '任意',
      caloriesTarget: props.calories_target?.number || 1800,
      proteinTarget: props.protein_target?.number,
      carbsTarget: props.carbs_target?.number,
      fatTarget: props.fat_target?.number,
      allergies: props.allergies?.multi_select?.map((s: any) => s.name) || [],
      likedIngredients: props.liked_ingredients?.multi_select?.map((s: any) => s.name) || [],
      dislikedIngredients: props.disliked_ingredients?.multi_select?.map((s: any) => s.name) || [],
      likedCuisines: props.liked_cuisines?.multi_select?.map((s: any) => s.name) || [],
      spiceLevel: props.spice_level?.select?.name || '微辣',
      cookingSkill: props.cooking_skill?.select?.name || '入门',
      maxCookTime: props.max_cook_time?.number || 30,
      dailyCount: props.daily_count?.number || 5,
      preferredPlatform: props.preferred_platform?.select?.name || '叮咚',
    };
  } catch (error) {
    console.error('[Notion] getUserProfile error:', error);
    return getDefaultUserProfile(userId);
  }
}

/**
 * 获取默认用户画像（Notion 不可用时）
 */
function getDefaultUserProfile(userId: string): UserProfile {
  return {
    userId,
    dietPlan: '任意',
    caloriesTarget: 1800,
    allergies: [],
    likedIngredients: ['番茄', '鸡蛋', '鸡胸肉', '鱼'],
    dislikedIngredients: ['香菜', '苦瓜'],
    likedCuisines: ['川菜', '家常菜'],
    spiceLevel: '微辣',
    cookingSkill: '入门',
    maxCookTime: 30,
    dailyCount: 5,
    preferredPlatform: '叮咚',
  };
}

/**
 * 获取历史评分
 */
export async function getDishFeedback(
  userId: string,
  limit: number = 20
): Promise<DishFeedback[]> {
  try {
    const response = await notion.databases.query({
      database_id: DATABASES.DISH_FEEDBACK,
      filter: {
        property: 'user_id',
        relation: { contains: userId },
      },
      sorts: [{ property: 'date', direction: 'descending' }],
      page_size: limit,
    });

    return response.results.map((page: any) => {
      const props = page.properties;
      return {
        dishName: props.dish_name?.title?.[0]?.plain_text || '',
        date: props.date?.date?.start || '',
        rating: props.rating?.number || 3,
        tasteRating: props.taste_rating?.number,
        portionRating: props.portion_rating?.number,
        difficultyRating: props.difficulty_rating?.number,
        comment: props.comment?.rich_text?.[0]?.plain_text,
        ingredients: props.ingredients?.multi_select?.map((s: any) => s.name) || [],
        platform: props.platform?.select?.name,
        calories: props.calories?.number,
        cookTime: props.cook_time?.number,
      };
    });
  } catch (error) {
    console.error('[Notion] getDishFeedback error:', error);
    return [];
  }
}

/**
 * 添加菜品评分
 */
export async function addDishFeedback(feedback: DishFeedback): Promise<boolean> {
  try {
    await notion.pages.create({
      parent: { database_id: DATABASES.DISH_FEEDBACK },
      properties: {
        dish_name: {
          title: [{ text: { content: feedback.dishName } }],
        },
        date: {
          date: { start: feedback.date },
        },
        rating: {
          number: feedback.rating,
        },
        taste_rating: feedback.tasteRating ? { number: feedback.tasteRating } : undefined,
        portion_rating: feedback.portionRating ? { number: feedback.portionRating } : undefined,
        difficulty_rating: feedback.difficultyRating ? { number: feedback.difficultyRating } : undefined,
        comment: feedback.comment ? { rich_text: [{ text: { content: feedback.comment } }] } : undefined,
        ingredients: {
          multi_select: feedback.ingredients.map(i => ({ name: i })),
        },
        platform: feedback.platform ? { select: { name: feedback.platform } } : undefined,
        calories: feedback.calories ? { number: feedback.calories } : undefined,
        cook_time: feedback.cookTime ? { number: feedback.cookTime } : undefined,
      },
    });
    return true;
  } catch (error) {
    console.error('[Notion] addDishFeedback error:', error);
    return false;
  }
}

/**
 * 获取每日菜单
 */
export async function getDailyMenu(date: string): Promise<any | null> {
  try {
    const response = await notion.databases.query({
      database_id: DATABASES.DAILY_MENU,
      filter: {
        property: 'date',
        title: { equals: date },
      },
    });

    return response.results.length > 0 ? response.results[0] : null;
  } catch (error) {
    console.error('[Notion] getDailyMenu error:', error);
    return null;
  }
}

/**
 * 保存每日推荐结果
 */
export async function saveDailyMenu(date: string, dishes: string[]): Promise<boolean> {
  try {
    await notion.pages.create({
      parent: { database_id: DATABASES.DAILY_MENU },
      properties: {
        date: {
          title: [{ text: { content: date } }],
        },
        status: {
          select: { name: '待确认' },
        },
      },
    });
    return true;
  } catch (error) {
    console.error('[Notion] saveDailyMenu error:', error);
    return false;
  }
}
