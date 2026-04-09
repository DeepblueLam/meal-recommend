# 数据模型

## Notion 数据库表结构

---

## 1. UserProfile (用户画像)

| 字段名 | 类型 | 说明 |
|--------|------|------|
| user_id | Title | 用户唯一标识 |
| diet_plan | Select | 减脂/增肌/维持/任意 |
| calories_target | Number | 每日热量目标 (kcal) |
| protein_target | Number | 蛋白质目标 (g) |
| carbs_target | Number | 碳水化合物目标 (g) |
| fat_target | Number | 脂肪目标 (g) |
| allergies | Multi-select | 过敏原列表 |
| liked_ingredients | Multi-select | 喜欢食材 |
| disliked_ingredients | Multi-select | 不喜欢食材 |
| liked_cuisines | Multi-select | 喜欢的菜系 |
| spice_level | Select | 不吃辣/微辣/中辣/重辣 |
| cooking_skill | Select | 新手/入门/熟练/精通 |
| max_cook_time | Number | 最大烹饪时间 (分钟) |
| daily_count | Number | 每日推荐数量 (默认5) |
| preferred_platform | Select | 叮咚/盒马/都行 |

---

## 2. DishFeedback (菜品评分)

| 字段名 | 类型 | 说明 |
|--------|------|------|
| dish_name | Title | 菜品名称 |
| date | Date | 烹饪日期 |
| rating | Number | 评分 (1-5) |
| taste_rating | Number | 口味评分 (1-5) |
| portion_rating | Number | 分量评分 (1-5) |
| difficulty_rating | Number | 难度评分 (1-5) |
| comment | Text | 备注 |
| ingredients | Multi-select | 使用的食材 |
| platform | Select | 来源平台 |
| calories | Number | 实际热量估算 |
| cook_time | Number | 实际烹饪时间 |
| user_id | Relation | 关联用户 |

---

## 3. DailyMenu (每日菜单)

| 字段名 | 类型 | 说明 |
|--------|------|------|
| date | Title | 日期 (格式: YYYY-MM-DD) |
| dishes | Relation | 推荐的菜品列表 |
| status | Select | 待确认/已确认/已烹饪/已完成 |
| confirmed_dishes | Relation | 用户确认的菜品 |
| shopping_cart | Text | 购物车状态 (JSON) |
| cooking_time | Date | 烹饪时间 |
| user_id | Relation | 关联用户 |

---

## 4. RecommendedDish (推荐菜品)

| 字段名 | 类型 | 说明 |
|--------|------|------|
| dish_name | Title | 菜品名称 |
| recommendation_date | Date | 推荐日期 |
| source_platform | Select | 来源平台 |
| source_url | Url | 原始链接 |
| ingredients | Multi-select | 食材列表 |
| difficulty | Select | 简单/中等/困难 |
| estimated_time | Number | 预计时间 (分钟) |
| estimated_calories | Number | 预计热量 |
| is_seasonal | Checkbox | 是否时令菜 |
| user_id | Relation | 推荐给谁 |

---

## 环境变量

```bash
NOTION_TOKEN=ntn_xxx
NOTION_USER_DATABASE_ID=xxx
NOTION_FEEDBACK_DATABASE_ID=xxx
NOTION_MENU_DATABASE_ID=xxx
```
