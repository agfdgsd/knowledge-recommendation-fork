# 技术架构文档 - 合规培训推荐系统

## 1. 技术栈
- **前端**: React (TypeScript), Tailwind CSS, Lucide React (图标)
- **状态管理**: Zustand
- **数据处理**: Python (pandas) 用于初始化数据转换
- **后端/数据库**: 本地存储 (localStorage) 或 模拟 JSON 数据 (初稿)，后续可接入 Supabase

## 2. 核心组件设计
### 2.1 管理端 (AdminDashboard)
- `KnowledgeTable`: 展示员工错误情形及推荐记录。
- `SearchFilterBar`: 处理搜索和筛选逻辑。
- `KnowledgeCardModal`: 浮窗显示知识卡片内容。

### 2.2 用户端 (UserDashboard)
- `KnowledgeCardList`: 展示推送给当前用户的知识卡片。

## 3. 数据库结构 (Schema)
### 3.1 知识推荐表 (KnowledgeRecommendations)
- `id`: string (UUID)
- `employeeId`: string (员工ID)
- `scenario`: '合规考试' | '举办活动'
- `errorDescription`: string (错误情形)
- `knowledgePoint`: string (涉及知识点)
- `trainingTheme`: string (涉及培训主题)
- `pushedAt`: string (知识推送时间)
- `cardContent`: object (卡片标题、内容、图片)

## 4. 数据预处理流程
1. 使用 Python 读取 Excel 文件。
2. 按照 PRD 逻辑进行数据清洗和转换。
3. 生成 `src/data/mockData.json` 作为前端初始数据。

## 5. 路由设计
- 单页应用 (SPA)，使用 Zustand 管理 `currentView` ('admin' | 'user')。
