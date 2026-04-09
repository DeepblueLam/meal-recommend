# 今天吃什么 - Meal Recommendation Skill

> 基于 OpenClaw 的智能菜谱推荐系统

## 功能

- 🎯 根据时令食材、用户偏好、饮食计划智能推荐菜谱
- 🛒 一键加入叮咚买菜购物车
- 📊 记录用户评分，持续学习偏好
- ⏰ 定时推送今日推荐和烹饪提醒

## 快速开始

### 触发方式

对 AI 说：
- "今天吃什么"
- "推荐个菜"
- "做点什么吃"

## 数据来源

| 数据源 | 用途 |
|--------|------|
| 叮咚买菜 | 时令特价菜 (MCP) |
| 下厨房 | 菜谱搜索 |
| Notion | 用户画像/评分 |

## 推荐算法

**三路召回：**
- 40% 时令菜相关
- 30% 用户偏好菜系
- 30% 历史好评延伸

**评分权重：**
- 时令 30% + 偏好 30% + 饮食 25% + 难度 15%

## 文件结构

```
meal-recommend/
├── SKILL.md                    # Skill 规格文档
├── scripts/
│   ├── recommendation/         # 推荐引擎
│   │   ├── engine.ts          # 主逻辑
│   │   ├── scorer.ts          # 多维度评分
│   │   └── filter.ts          # 过滤规则
│   ├── data_source/            # 数据源
│   │   ├── notion.ts          # Notion API
│   │   ├── seasonal/          # 时令数据
│   │   └── xcf/               # 下厨房爬虫
│   └── shopping/              # 购物车管理
└── references/
    └── data_model.md          # 数据模型
```

## 许可证

MIT
