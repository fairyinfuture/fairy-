# fairy studio

服装与披肩图案的 agent 设计空间。人定方向,一组 agent 负责调研、配色、
出图案、套款式、评审归档,产出沉淀成可复用、可追溯的文件。

## 架构一览

```
                    ┌──────────────────────┐
        你 ────────▶│   Studio Director     │  (Claude Code 主会话)
                    │   拆解 / 调度 / 整合    │
                    └──────────┬───────────┘
        ┌───────────┬──────────┼──────────┬───────────┐
        ▼           ▼          ▼          ▼           ▼
  trend-scout   colorist  pattern-   garment-   design-critic
   趋势调研      配色面料   designer   designer    评审归档
                          图案生成    款式套版
        └───────────┴──────────┼──────────┴───────────┘
                               ▼
                     studio/projects/<系列>/     ← 共享设计空间
                               ▲
                               │ CLI 契约(只读调用)
                     tools/imagegen/generate.py  ← Codex 维护
```

两个编码代理**按目录分权**,互不阻塞:

- **Claude Code** 拥有 `studio/` 与 `.claude/` —— 创意链路
- **Codex** 拥有 `tools/` —— 图像生成、批处理、导出等工程链路
- 唯一交界面是 `generate.py` 的 CLI 契约,定义在 `AGENTS.md` 第 3 节

## 上手

```bash
# 1. 配置图像生成凭证(可选,没有也能先跑通流程)
cp tools/imagegen/.env.example tools/imagegen/.env
$EDITOR tools/imagegen/.env

# 2. 无 key 验证链路
python tools/imagegen/generate.py --prompt "seamless crane linework motif" \
  --out /tmp/test.png --dry-run

# 3. 在 Claude Code 里起一个新系列
/new-collection aw26-mist-shawl 秋冬,雾感灰蓝,东方线描鹤纹,羊毛披肩
```

## 目录

| 路径 | 说明 |
|---|---|
| `AGENTS.md` | 共享规约 —— 两个代理都以此为准,**先读这个** |
| `CLAUDE.md` | Claude Code 侧补充说明 |
| `.claude/agents/` | 五个专职子代理定义 |
| `.claude/skills/` | 流水线技能(如 `/new-collection`) |
| `studio/projects/` | 各系列的设计空间 |
| `studio/library/` | 跨系列复用的色卡、母题、提示词 |
| `tools/imagegen/` | 图像生成 CLI(Codex 维护) |
| `docs/` | 架构说明与跨代理交接记录 |
