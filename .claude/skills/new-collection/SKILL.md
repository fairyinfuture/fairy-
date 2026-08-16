---
name: new-collection
description: 起一个新的服装/披肩设计系列,跑通完整流水线 —— 建目录、写 brief、并行调研与配色、生成图案、套款式、评审归档。当用户要开新系列、新主题、新一季设计,或说"做一个 XX 方向的披肩/服装"时使用。
---

# 起新系列

参数:`/new-collection <系列名> <方向描述>`
例:`/new-collection aw26-mist-shawl 秋冬,雾感灰蓝,东方线描鹤纹,羊毛披肩`

系列名用小写连字符;没给就根据方向描述拟一个,并告知用户。

## 步骤

### 1. 建目录并写 brief

```bash
cp -r studio/projects/_template studio/projects/<系列名>
```

把方向描述整理成 `brief.md`。信息不全时**不要瞎填** —— 用
`AskUserQuestion` 一次性问清关键缺口(品类与尺寸、季节、目标气质、
工艺预算约束),这四项缺任何一项后面都会跑偏。问一轮就够,别反复打断。

### 2. 并行调研与配色

`trend-scout` 和 `colorist` 无依赖,**同一个回复里一起发**,
都传入系列目录路径。

### 3. 生成图案

两者返回后调 `pattern-designer`。先确认生成工具是否可用:

```bash
python tools/imagegen/generate.py --prompt test --out /tmp/_probe.png --dry-run
```

退出码 3 说明没配 API key —— 告知用户,并继续用 `--dry-run` 跑完整条链路
(提示词会全部落盘,补 key 后可批量重跑),不要因此中断流程。

### 4. 套款式

图案出来后调 `garment-designer`,让它挑 2–3 个图案落到廓形上。
注意它必须用 `--ref` 传图案文件。

### 5. 评审

调 `design-critic` 评审这一轮全部产出,写入 `reviews.md`。

### 6. 汇报

给用户一份收口小结:

- 建了什么(目录路径)
- 各环节产出了什么(文件数量与位置)
- critic 的 top 3 排序及理由
- **需要人拍板的点**(定稿选型、有分歧的方向)
- 如果是 dry-run,明确说图还没真正生成

## 注意

- `design-critic` **不能**自己定稿。定稿必须等人确认。
- 每步产出落盘后再进下一步,中途失败时已完成的部分要保住。
- 全流程跑完顺手 `git add studio/ && git commit`,设计空间要能追溯。
