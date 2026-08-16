# 跨代理交接

Claude Code 与 Codex 按目录分权(见 `AGENTS.md` 第 2 节)。
需要对方目录里的改动时,**不要直接动手**,在这里追加一条,由所有者执行。

格式:

```
## [日期] 发起方 → 接收方:一句话标题
- 背景:
- 请求:
- 状态: 待处理 / 进行中 / 已完成
```

---

## [2026-08-16] Claude Code → Codex:接入图像生成 provider

- 背景:骨架已搭好,`tools/imagegen/generate.py` 目前只有 Gemini provider
  的实现和 `--dry-run` 通路。CLI 契约见 `AGENTS.md` 第 3 节。
- 请求:
  1. 确认 `GEMINI_IMAGE_MODEL` 默认值是否为当前可用的模型 ID(默认写的是
     `gemini-2.5-flash-image`,上游改过名的话以官方文档为准)。
  2. 补一个 `--provider openai` 分支作为备选,保持 CLI 参数不变。
  3. 加批量重跑:扫描 `studio/**/*.json` 边车,对缺失的 `.png` 重新出图
     —— 这样 dry-run 阶段积累的提示词补上 key 后能一次性补齐。
- 状态: 待处理
