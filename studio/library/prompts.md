# 提示词库

验证有效的写法沉淀在这里。每条要写清**适用条件**和**为什么有效**,
否则下次没人知道该不该用。尚未验证的写法标注"待验证"。

## 骨架:四方连续图案

```
seamless repeating tile, edges align on all four sides,
<母题描述>,
<色彩:直接给十六进制值>,
<工艺质感,如 screen-printed on raw silk, slight ink bleed>,
flat top-down view, no perspective, no shadow
```

- 适用:做满地花、要能无缝拼接的面料图案
- 关键:`edges align on all four sides` 和 `flat top-down view, no perspective`
  两条都要写,少了任一条容易出带透视或接缝对不上的图
- 状态:待验证(骨架尚未跑过真实生成)

## 骨架:披肩分层布局

披肩是大面积展开件,不分层做成满地花会很闷。明确三个区域:

```
square shawl textile layout, <尺寸比例>,
center field: <稀疏描述,如 open ground with sparse scattered motifs>,
border band along all four edges: <边框母题>,
corner anchor motifs: <角花>,
<色彩> , <工艺质感>,
flat top-down view of the full square
```

- 适用:方巾、长巾的整体版面设计
- 状态:待验证

## 骨架:图案套版(编辑类,必须带 --ref)

```
Apply the provided textile pattern to <廓形描述>,
<视角:draped over the shoulders of a standing figure, three-quarter view
 / laid flat, full square visible>,
soft studio light on neutral grey background.
Keep the pattern's motif and colors exactly as in the reference.
<工艺细节:show the border band and hand-knotted fringe>
```

- 适用:`garment-designer` 把已有图案落到款式上
- 关键:`Keep the pattern ... exactly as in the reference` 必写,否则图案会漂移;
  背景与光照写死比留空稳定得多
- 状态:待验证

## 通用注意

- 提示词一律英文 —— 图像模型对中文时装术语理解不稳。
- 颜色给十六进制值,不给"藏青色"这类描述。
- **不要写在世设计师姓名或现存品牌名**去借风格。描述视觉特征本身。
