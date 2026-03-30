# 校园导览后端 API 文档

## 基础信息
- **基础 URL**: `http://localhost:3000/api`
- **数据库**: SQLite
- **端口**: 3000

## 快速开始

### 1. 安装依赖
```bash
cd campus-tour/BackEnd
npm install
```

### 2. 初始化数据库
```bash
npm run init-db
```

### 3. 启动服务器
```bash
npm start
# 或开发模式（自动重启）
npm run dev
```

## API 接口

### 景点管理

#### 获取所有景点
```
GET /api/attractions
```
**响应示例**:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "图书馆",
      "latitude": 39.9042,
      "longitude": 116.4074,
      "description": "学校主图书馆，藏书丰富",
      "category": "学习",
      "image_url": "/uploads/xxx.jpg",
      "created_at": "2024-01-15 10:00:00"
    }
  ]
}
```

#### 获取单个景点
```
GET /api/attractions/:id
```

#### 创建景点
```
POST /api/attractions
Content-Type: multipart/form-data
```
**请求参数**:
- `name` (string, 必填): 景点名称
- `latitude` (number, 必填): 纬度
- `longitude` (number, 必填): 经度
- `description` (string): 景点描述
- `category` (string): 景点分类
- `image` (file): 景点图片

#### 更新景点
```
PUT /api/attractions/:id
Content-Type: multipart/form-data
```

#### 删除景点
```
DELETE /api/attractions/:id
```

### 推荐系统

#### 获取附近景点（基于位置推荐）
```
GET /api/recommendations/nearby?latitude=39.9042&longitude=116.4074&limit=5
```
**查询参数**:
- `latitude` (number, 必填): 当前纬度
- `longitude` (number, 必填): 当前经度
- `limit` (number, 可选): 返回数量，默认5

**响应示例**:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "图书馆",
      "latitude": 39.9042,
      "longitude": 116.4074,
      "description": "学校主图书馆",
      "distance": 0.15
    }
  ],
  "userLocation": {
    "latitude": 39.9042,
    "longitude": 116.4074
  }
}
```

### 语音接口（预留）

#### 语音转文字
```
POST /api/voice/speech-to-text
Content-Type: multipart/form-data
```
**请求参数**:
- `audio` (file): 音频文件

**接入建议**:
- 百度语音识别 API
- 讯飞语音 API
- Azure Speech Services

#### 文字转语音
```
POST /api/voice/text-to-speech
Content-Type: application/json
```
**请求体**:
```json
{
  "text": "欢迎来到校园导览",
  "voice": "default"
}
```

#### AI 对话
```
POST /api/voice/chat
Content-Type: application/json
```
**请求体**:
```json
{
  "message": "图书馆在哪里？",
  "context": []
}
```

**接入建议**:
- OpenAI ChatGPT
- 百度文心一言
- 阿里通义千问

## 前端集成示例

### 获取附近景点
```javascript
import { recommendationAPI } from '@/api';

// 获取用户位置后调用
const getNearbyAttractions = async (lat, lng) => {
  const result = await recommendationAPI.getNearby(lat, lng, 5);
  if (result.success) {
    console.log('附近景点:', result.data);
  }
};
```

### 创建景点
```javascript
import { attractionAPI } from '@/api';

const createAttraction = async () => {
  const formData = new FormData();
  formData.append('name', '图书馆');
  formData.append('latitude', 39.9042);
  formData.append('longitude', 116.4074);
  formData.append('description', '学校主图书馆');
  formData.append('category', '学习');
  formData.append('image', imageFile);

  const result = await attractionAPI.create(formData);
  if (result.success) {
    console.log('创建成功:', result.data);
  }
};
```

## 数据库结构

### attractions 表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| name | TEXT | 景点名称 |
| latitude | REAL | 纬度 |
| longitude | REAL | 经度 |
| description | TEXT | 描述 |
| category | TEXT | 分类 |
| image_url | TEXT | 图片URL |
| audio_url | TEXT | 音频URL |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

### comments 表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| attraction_id | INTEGER | 景点ID |
| user_name | TEXT | 用户名 |
| content | TEXT | 评论内容 |
| rating | INTEGER | 评分(1-5) |
| created_at | DATETIME | 创建时间 |

## 注意事项

1. **跨域配置**: 已启用 CORS，前端可直接调用
2. **文件上传**: 图片和音频文件保存在 `uploads/` 目录
3. **距离计算**: 使用 Haversine 公式计算地球表面两点距离
4. **语音接口**: 当前为预留接口，需接入第三方服务
