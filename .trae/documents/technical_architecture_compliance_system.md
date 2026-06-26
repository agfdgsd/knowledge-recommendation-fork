## 1. Architecture design
```mermaid
graph TD
    A[User Browser] --> B[React Frontend Application]
    B --> C[Supabase SDK]
    C --> D[Supabase Service]
    
    subgraph "Frontend Layer"
        B
    end
    
    subgraph "Service Layer (Provided by Supabase)"
        D
    end
```

## 2. Technology Description
- Frontend: React@18 + TypeScript + TailwindCSS@3 + Vite
- Initialization Tool: vite-init
- Backend: Supabase
- Data Processing: Client-side Excel file parsing (xlsx library)

## 3. Route definitions
| Route | Purpose |
|-------|---------|
| / | Main entry with tab switching between admin and user sides |
| /admin/recommendations | Admin knowledge recommendation page, displays employee data table |
| /user/learning | User learning page, shows assigned knowledge cards |
| /upload | File upload path for importing Excel data sources |

## 4. Data model

### 4.1 Data model definition
```mermaid
erDiagram
    KNOWLEDGE_RECOMMENDATION ||--o{ KNOWLEDGE_CARD : contains
    EMPLOYEE ||--o{ KNOWLEDGE_RECOMMENDATION : has
    
    EMPLOYEE {
        string employee_id PK
        string name
        string department
    }
    KNOWLEDGE_RECOMMENDATION {
        string id PK
        string employee_id FK
        string scenario
        string error_description
        string knowledge_point
        string training_topic
        string push_time
        string card_id FK
    }
    KNOWLEDGE_CARD {
        string id PK
        string title
        string content
        string image_url
        string type
    }
```

### 4.2 Data Definition Language
Employee Table (employees)
```sql
CREATE TABLE employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    department VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Permissions
GRANT SELECT ON employees TO anon;
GRANT ALL PRIVILEGES ON employees TO authenticated;
```

Knowledge Recommendation Table (knowledge_recommendations)
```sql
CREATE TABLE knowledge_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id VARCHAR(50) NOT NULL,
    scenario VARCHAR(50) NOT NULL,
    error_description TEXT NOT NULL,
    knowledge_point TEXT NOT NULL,
    training_topic VARCHAR(100) NOT NULL,
    push_time TIMESTAMP WITH TIME ZONE,
    card_id UUID REFERENCES knowledge_cards(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_recommendations_employee ON knowledge_recommendations(employee_id);
CREATE INDEX idx_recommendations_scenario ON knowledge_recommendations(scenario);

-- Permissions
GRANT SELECT ON knowledge_recommendations TO anon;
GRANT ALL PRIVILEGES ON knowledge_recommendations TO authenticated;
```

Knowledge Card Table (knowledge_cards)
```sql
CREATE TABLE knowledge_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    content TEXT,
    image_url VARCHAR(500),
    type VARCHAR(20) DEFAULT 'text' CHECK (type IN ('text', 'image')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Permissions
GRANT SELECT ON knowledge_cards TO anon;
GRANT ALL PRIVILEGES ON knowledge_cards TO authenticated;
```

## 5. File upload processing logic
系统提供文件上传路径，支持导入以下Excel文件：
1. 《合规考试结果与员工合规知识薄弱点分析》.xlsx
2. 《模拟数据-活动》.xlsx

前端使用xlsx库解析Excel文件，按照业务规则处理数据后写入Supabase数据库，自动生成知识推荐记录和对应的知识卡片。