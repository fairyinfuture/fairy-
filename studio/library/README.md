# library —— 跨系列复用资产

单个系列的产出留在 `studio/projects/<系列>/`。**被验证有效、值得下次直接
拿来用**的东西才沉淀到这里。判断标准:这个东西下一个系列会不会想再用?
会,就进 library;不会,就留在项目里。

| 文件 | 内容 | 谁维护 |
|---|---|---|
| `prompts.md` | 验证有效的提示词写法与片段 | `pattern-designer` / `garment-designer` |
| `palettes.md` | 复用色卡(带十六进制值) | `colorist` |
| `motifs/` | 定稿母题图源文件 | `design-critic` 定稿时归档 |

沉淀时要写清**它在什么条件下有效** —— 一条没有上下文的提示词,
下次没人知道该不该用。
