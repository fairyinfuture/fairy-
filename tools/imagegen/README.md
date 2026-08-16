# imagegen

设计代理出图用的 CLI。**Codex 维护**;`studio/` 侧只按 `AGENTS.md` 第 3 节的
契约调用,不依赖内部实现。

## 为什么选 Gemini 图像模型

款式设计那一步(`garment-designer`)本质是**图像编辑**:拿已有图案套到廓形
上,图案必须保持可辨认。这类"参考图 + 指令改造、保持主体一致"的任务,
比纯文生图模型稳。而且生成图案和套版两步能共用一个 provider,不用维护两套接入。

模型 ID 通过 `GEMINI_IMAGE_MODEL` 覆盖 —— 上游改名时改 `.env`,不用动代码。
默认值是否为当前可用 ID,以官方文档为准。

## 配置

```bash
cp .env.example .env && $EDITOR .env   # 填 GEMINI_API_KEY
```

无依赖,纯标准库,不用装包。

## 用法

```bash
# 生成图案
python tools/imagegen/generate.py \
  --prompt "seamless repeating tile, single crane in fine ink linework, ..." \
  --out studio/projects/aw26-mist-shawl/patterns/crane-a-v1.png

# 套版(必须传 --ref,否则模型会重编一个图案)
python tools/imagegen/generate.py \
  --prompt "Apply the provided textile pattern to a square wool shawl, ..." \
  --ref studio/projects/aw26-mist-shawl/patterns/crane-a-v1.png \
  --out studio/projects/aw26-mist-shawl/garments/square-crane-v1.png

# 无 key 跑通链路:只写边车与提示词,不出图
python tools/imagegen/generate.py --prompt "..." --out out.png --dry-run
```

退出码:`0` 成功 / `2` 参数错误 / `3` 缺少凭证 / `4` 上游 API 错误。

## 边车文件

每张图旁边落一个同名 `.json`,记录 prompt、model、refs、时间戳。
**不要删** —— 设计空间的可复现性靠它,dry-run 阶段积累的边车补上 key 后
可以批量重跑补齐(该功能待实现,见 `docs/handoff.md`)。
