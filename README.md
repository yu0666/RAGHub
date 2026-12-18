# RAGHub｜多租户 RAG 知识库与流式问答工作台

## 项目简介

RAGHub 基于 [csicetus/knowhub](https://github.com/csicetus/knowhub) 复现与二次开发，使用 Java 21、Spring Boot、Spring AI 和 Vue 3。用户登录后可以管理自己的知识库，上传 PDF、Markdown 或 TXT，等待后台完成索引，再发起流式问答。检索结合 pgvector 向量搜索与 Elasticsearch BM25，并通过 RRF 融合和 Rerank 重排结果。MCP 接口也可供 AI 客户端调用。

### 二次开发

- **Vue 3 工作台**：用 Vue 组件组织登录、知识库、文档列表和 SSE 聊天界面，开发时用 Vite 热更新，打包后由 Spring Boot 提供页面。
- **文档处理**：按 Embedding 接口的单次输入上限分批提交文本，避免长文档因为分块过多而索引失败，并清理 PDF 提取结果中的 NUL 等控制字符。
- **历史会话**：由后端按账号和知识库查询会话，浏览器首次访问时也能加载已有对话，并通过下拉框切换。

## 技术栈

| 层次    | 技术选型                      | 选型理由                                   |
|-------|---------------------------|----------------------------------------|
| 前端    | Vue 3 + Vite              | 单文件组件、响应式状态和开发热更新                   |
| 后端    | Java 21 + Spring Boot 3.5 | 提供业务接口并托管编译后的前端页面                    |
| 业务数据库 | MySQL 8.0 + MyBatis-Plus  | 关系型数据，行级多租户隔离                          |
| 向量数据库 | PostgreSQL 16 + pgvector  | 不需要额外部署，余弦相似度检索                        |
| 搜索引擎 | Elasticsearch 8.13 | 全文检索，BM25 算法，替代 pgvector SQL |
| 数据同步 | Canal 1.1.7 | 监听 MySQL binlog，同步 document 元数据到 ES |
| 缓存    | Redis 7 + Redisson        | Cache Aside 缓存，分布式锁                    |
| 消息队列  | RabbitMQ 3.13             | 文档异步向量化，手动 ACK + 死信队列                  |
| AI    | Spring AI + 通义千问          | text-embedding-v3 生成向量，qwen-flash 生成答案，gte-rerank-v2 重排 |
| MCP Server | Spring AI MCP | 把 KnowHub 能力暴露给 AI 客户端，支持 Claude Desktop/Cursor 调用 |
| 认证    | JWT + Spring Security 6   | 无状态认证，前后端分离                            |
| 监控    | Prometheus + Grafana      | JVM 指标 + 业务指标可视化                       |
| 文档    | Swagger (springdoc 2.8)   | 接口文档，支持 JWT 认证测试                       |
| 基础设施  | Docker Compose            | 一键启动所有中间件                              |

## 核心功能

- **多租户隔离**：MyBatis-Plus TenantLineInnerInterceptor 自动加 user_id 过滤，防止跨租户数据泄露
- **文档异步向量化**：上传立即返回，RabbitMQ 后台异步处理，手动 ACK + 死信队列保证可靠性
- **RAG 智能问答**：文档分块 → Embedding → 混合检索（pgvector 相似检索 + ES BM25）→ RRF 融合 → Rerank 精排 → Prompt 构建 → LLM 流式生成
- **SSE 流式输出**：打字机效果，异步线程处理 LLM 调用，SecurityContext 跨线程传递
- **Redis 缓存**：Cache Aside 模式，数据变更主动删缓存，防缓存穿透
- **AOP 限流**：自定义 @RateLimit 注解，Redisson 令牌桶，问答接口 5次/秒
- **MCP Tool**：自定义 AI 可以调用的函数例：查知识库列表、文档列表、RAG 问答

## 架构图
![knowhub 请求链路图v3.png](images/knowhub%20%E8%AF%B7%E6%B1%82%E9%93%BE%E8%B7%AF%E5%9B%BEv3.png)

## 快速启动

### 前置条件
- Java 21
- Node.js 20.19+（20.x）或 22.12+，用于 Maven 构建前端
- Docker + Docker Compose
- 通义千问 API Key（https://bailian.console.aliyun.com）

### Windows PowerShell

在项目根目录启动全部中间件。第一次会拉取镜像，可用 `docker compose ps` 查看启动进度。

```powershell
docker compose up -d --wait
$env:DASHSCOPE_API_KEY = [System.Net.NetworkCredential]::new('', (Read-Host '百练 API Key' -AsSecureString)).Password
.\mvnw.cmd spring-boot:run
```

在 IntelliJ 运行 `KnowhubApplication` 时，可在运行配置中设置 `DASHSCOPE_API_KEY`、`JWT_SECRET` 和 `MCP_API_KEY`。

### Linux 或 macOS

```bash
docker compose up -d --wait
read -rsp "百练 API Key: " DASHSCOPE_API_KEY
export DASHSCOPE_API_KEY
./mvnw spring-boot:run
```

`.env.example` 列出了可配置的环境变量。Spring Boot 从启动进程的环境变量读取配置。自定义 `JWT_SECRET` 时至少使用 32 字节。

### Vue 开发与学习

先启动 Spring Boot（端口 8080），再从项目根目录打开另一个 PowerShell 窗口。

```powershell
Set-Location .\frontend
npm.cmd ci
npm.cmd run dev
```

浏览器打开 <http://127.0.0.1:5173/>。保存 `.vue` 文件后，Vite 会更新页面。`vite.config.js` 将 `/api` 和 Swagger 的请求转发给端口 8080，因此可以在开发页面使用原有的登录、上传和问答接口。Linux 或 macOS 使用 `npm` 代替 `npm.cmd`。

从简到繁按下面的顺序读源码，每一步都可以在页面上动手看效果。

| 顺序 | 文件 | 学习内容与练习 |
| --- | --- | --- |
| 1 · 10 分钟 | [main.js](frontend/src/main.js)、[App.vue](frontend/src/App.vue) | 看 `createApp().mount()` 怎样挂载工作台，点击侧栏观察 `ref` 和 `computed` 如何更新标题。 |
| 2 · 20 分钟 | [AuthDialog.vue](frontend/src/components/AuthDialog.vue) | 切换登录和注册，跟踪 `v-model`、`v-if` 和 `@submit.prevent`。 |
| 3 · 20 分钟 | [DocumentsPanel.vue](frontend/src/components/DocumentsPanel.vue) | 看父组件怎样通过 props 传入文档，再用 `v-for` 和 `:key` 渲染列表。`emit('refresh')` 把点击事件传回父组件。 |
| 4 · 30 分钟 | [ChatPanel.vue](frontend/src/components/ChatPanel.vue)、[useWorkspace.js](frontend/src/composables/useWorkspace.js)、[api.js](frontend/src/api.js) | 从 `emit('ask')` 跟到 `askQuestion()`，看 SSE 每收到一段内容怎样更新消息，以及 `watch` 和 `nextTick` 如何处理聊天区滚动。 |

从项目根目录运行 `.\mvnw.cmd -DskipTests clean package` 时，Maven 会构建 Vue 并把产物打入 JAR。重新启动 JAR 后，可以直接从 <http://127.0.0.1:8080/> 打开工作台。打包过程需要 Node.js，运行生成的 JAR 只需要 Java 和项目的后端依赖。

### 访问地址
| 服务            | 地址 |
|---------------|------|
| API 接口        | http://localhost:8080 |
| 知识库工作台 | http://localhost:8080/ |
| Swagger 文档    | http://localhost:8080/swagger-ui/index.html |
| RabbitMQ 管理   | http://localhost:15672（admin/admin123）|
| Prometheus    | http://localhost:9090 |
| Grafana       | http://localhost:3000（admin/admin123）|
| MCP Inspector | nodejs 生成 npx @modelcontextprotocol/inspector |
| Elasticsearch | http://localhost:9200 |

## 原项目压测数据

测试环境：100 并发线程，500 个请求，接口：GET /api/kb/{kbId}/documents

| 场景 | 平均响应时间 | 最大响应时间 | TPS | 错误率 |
|------|------------|------------|-----|--------|
| 无 Redis 缓存 | 41ms | 973ms | 50.2/s | 0% |
| 有 Redis 缓存 | 8ms | 45ms | 50.3/s | 0% |
| **提升幅度** | **5倍** | **22倍** | - | - |

## 监控截图
![knowhub_grafana_1.jpg](images/knowhub_grafana_1.jpg)
![knowhub_grafana_2.jpg](images/knowhub_grafana_2.jpg)
![knowhub_grafana_3.jpg](images/knowhub_grafana_3.jpg)
![knowhub_grafana_4.jpg](images/knowhub_grafana_4.jpg)

## MCP Server

KnowHub 实现了 MCP Server，把知识库能力暴露给任何支持 MCP 协议的 AI 客户端。

### 暴露的 Tool

| Tool | 描述 |
|------|------|
| listKnowledgeBases | 查询指定用户的知识库列表 |
| listDocuments | 查询指定知识库下的文档列表 |
| askQuestion | 在指定知识库中进行 RAG 智能问答 |

### 连接方式（MCP Inspector）

1. 运行 `npx @modelcontextprotocol/inspector`
2. Transport Type 选 SSE，URL 填 `http://localhost:8080/sse`
3. Authentication 展开，加 Header：
    - Name: `X-API-Key`
    - Value: `<你配置的 MCP_API_KEY 环境变量值>`
4. 点 Connect，在 Tools 里调用

### 认证

MCP 端点通过 API Key 认证，客户端需在请求头加：
`X-API-Key: <你配置的 MCP_API_KEY 环境变量值>`

## 关键设计决策

### 为什么选 pgvector 而不是 Milvus
pgvector 是 PostgreSQL 扩展，不需要额外部署和运维一套向量数据库。
对于中小规模 RAG 应用，pgvector 支持 ivfflat 索引和余弦相似度检索完全够用。
数据量到千万级以上再考虑迁移到专用向量数据库。

### 为什么用 SSE 而不是 WebSocket
问答场景是单向推送，服务器生成内容推给客户端，客户端不需要在推送过程中发消息。
SSE 比 WebSocket 更轻量，不需要握手协议，不需要维护双向连接。

### 为什么分 MySQL 和 PostgreSQL 两个数据库
MySQL 没有 VECTOR 数据类型，没有向量索引（ivfflat/hnsw），没有余弦相似度运算符。
PostgreSQL + pgvector 提供这三者，两个数据库职责不同，不能互相替代。

### 文档异步向量化
同步向量化需要等待 DashScope API 调用，可能耗时 10-30 秒，用户体验差。
改为 RabbitMQ 异步化后，上传立即返回 status=1，后台处理完更新 status=2。
手动 ACK 保证消息不丢失，死信队列处理反复失败的消息。

### 为什么引入 ES 替换 pgvector 全文检索
pgvector 的 to_tsvector 对中文支持很差，按字切分，搜索质量低。
ES 的 standard 分词器对英文效果好，后续可以加 IK 分词器支持中文。
BM25 算法比 pgvector 的 ts_rank 相关性评分更准确。
Canal 监听 MySQL binlog 实现 document 元数据实时同步到 ES，
是大厂常用的 MySQL → ES 数据同步方案。
