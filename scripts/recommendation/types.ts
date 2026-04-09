// 菜品评分记录
export interface DishFeedback {
  dishName: string;
  date: string;
  rating: number;        // 1-5
  tasteRating?: number;  // 1-5
  portionRating?: number; // 1-5
  difficultyRating?: number; // 1-5
  comment?: string;
  ingredients: string[];
  platform?: string;
  calories?: number;
  cookTime?: number;
}

// 用户画像
export interface UserProfile {
  userId: string;
  dietPlan: '减脂' | '增肌' | '维持' | '任意';
  caloriesTarget: number;
  proteinTarget?: number;
  carbsTarget?: number;
  fatTarget?: number;
  allergies: string[];
  likedIngredients: string[];
  dislikedIngredients: string[];
  likedCuisines: string[];
  spiceLevel: '不吃辣' | '微辣' | '中辣' | '重辣';
  cookingSkill: '新手' | '入门' | '熟练' | '精通';
  maxCookTime: number;
  dailyCount: number;
  preferredPlatform: '叮咚' | '盒马' | '都行';
}

// 时令食材
export interface SeasonalFood {
  name: string;
  category: string;
  price?: number;
  originalPrice?: number;
  unit?: string;
  tag?: string; // 特价/新品等
}

// 时令数据
export interface SeasonalData {
  updateTime: string;
  availableFoods: SeasonalFood[];
  specials: SeasonalFood[]; // 今日特价
}

// 菜谱候选
export interface RecipeCandidate {
  id: string;
  name: string;
  url: string;
  ingredients: string[];
  difficulty: '简单' | '中等' | '困难';
  estimatedTime: number; // 分钟
  estimatedCalories?: number;
  cuisine?: string;
  steps?: string[];
  imageUrl?: string;
}

// 推荐结果
export interface RecommendResult {
  dishName: string;
  score: number;
  scoreBreakdown: {
    season: number;
    preference: number;
    diet: number;
    difficulty: number;
  };
  reason: string; // LLM 生成的推荐理由
  ingredients: string[];
  platform: string;
  estimatedTime: number;
  estimatedCalories?: number;
  recipeUrl: string;
  shoppingItems: {
    name: string;
    price?: number;
    platform: string;
  }[];
}

// 推荐上下文
export interface RecommendContext {
  user: UserProfile;
  seasonal: SeasonalData;
  recentFeedback: DishFeedback[];
  currentTime: Date;
}

// MCP 工具调用结果
export interface MCPToolResult {
  success: boolean;
  data?: any;
  error?: string;
}
