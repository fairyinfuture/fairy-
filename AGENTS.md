# fairy studio — 共享规约

本文件是**工具中立**的协作契约,Codex 与 Claude Code 都以此为准。
任何一方新增约定,改这里,不要只改自己那侧的配置。

---

## 1. 这是什么

一个服装与披肩图案的设计空间。人给方向,一组 agent 负责调研、配色、
出图案、套款式、评审归档,产出沉淀在 `studio/` 里可以被复用和追溯。

## 2. 目录所有权(重要)

两个编码代理跑在同一个仓库上,**按目录划分写权限**,避免互相覆盖:

| 目录 | 所有者 | 另一方的权限 |
|---|---|---|
| `studio/` | Claude Code | 只读 |
| `tools/` | Codex | 只读 |
| `docs/`、`AGENTS.md`、`README.md` | 共有 | 改前先看 git status |
| `.claude/` | Claude Code | 只读 |

跨界修改的正确做法:不要直接动,在 `docs/handoff.md` 里留一条请求,
由所有者那侧执行。

## 3. 交界面:图像生成 CLI 契约

`studio/` 侧的设计代理**只**通过下面的接口出图,不关心实现:

```
python tools/imagegen/generate.py \
  --prompt  "<英文提示词>" \
  --out     studio/projects/<系列>/patterns/<名称>.png \
  [--ref    <参考图路径>]...    # 可重复,用于图生图/风格保持
  [-n       <张数,默认 1>]
  [--dry-run]                   # 不调 API,只写占位与提示词,供无 key 时跑通流程
```

退出码:`0` 成功 / `2` 参数错误 / `3` 缺少凭证 / `4` 上游 API 错误。

每张图会同时落一个 `<名称>.json` 边车文件,记录 prompt、model、参考图、
时间戳 —— **设计空间的可复现性靠它**,不要删。

改动这个契约需要同步更新本节,并在 `docs/handoff.md` 通知另一方。

## 4. 设计空间结构

```
studio/
  projects/<系列名>/
    brief.md          # 需求与约束(人写或 Director 整理)
    references/       # 趋势调研产出:参考、关键词、灵感摘录
    palette.md        # 配色与面料方案
    patterns/         # 图案候选(含 .json 边车)
    garments/         # 款式概念图(图案套到服装/披肩上)
    reviews.md        # 评审记录与选型理由
    final/            # 定稿 + spec sheet
  library/            # 跨系列复用:色卡、母题、成功提示词
```

新建系列时从 `studio/projects/_template/` 复制。

## 5. 文件写入约定

- **不覆盖,只加版本**:图案迭代写 `motif-a-v2.png`,保留 v1。定稿在
  `final/` 里放副本,原始候选不动。
- **每个产出都要能追溯到 prompt**:图靠 `.json` 边车,文字产出在文件头
  写清输入来源。
- **不要凭空编造趋势数据**。调研必须有来源链接,拿不到就写"未验证"。

## 6. 命名

- 系列目录:小写连字符,`aw26-mist-shawl`
- 图案:`<母题>-<变体>-v<版本>.png`,如 `crane-linework-a-v1.png`
- 提示词一律英文(图像模型对中文时装术语理解不稳),文档中文。

## 7. 凭证

API key 走环境变量,见 `tools/imagegen/.env.example`。
`.env` 已在 `.gitignore` 里,**任何情况下不要把 key 写进仓库文件或提交信息**。
