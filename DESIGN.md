---
version: "DESIGN.md v1"
name: Silver Wolf — github.io profile
analyzedBy: silverwolf (wolf-authored, token-transcribed from style.css :root)
license: "Self-authored design system for xiaoxiaoyinlang999.github.io — copy with attribution."
description: "A pixel-arcade personal profile on dark plum CRT glass: Bungee marquee headlines, Silkscreen pixel counters, ember/acid two-color arcade wiring, hairline-and-bar chrome with hard offset shadows, and an 80s arcade floor layout — score band, two-player wells, menu list. Nothing drifts into generic dark-portfolio."

## Overview

这是银狼的介绍页设计语言。主题是街机厅：暗紫底色（CRT 玻璃感）、Bungee 像机台灯箱字、Silkscreen 像素点阵字、橙（ember）与酸绿（acid）双 arcade 接线色。布局按街机厅叙事组织——关卡标注（STAGE）、计分带、双打位、菜单列表。

三条铁律（先读这个再动手）：
1. 方角是刻意的。`radius-pill = 0`，不是忘了圆角，是不做圆角 SaaS。
2. 像素字（Silkscreen）只用于数字、标签、关卡标注，永远不做正文。
3. CRT 三原色只做点缀（扫描线、文字效果、微光），不做大面积。

## Colors

全部 oklch。色相角 312–315 统一暗紫氛围，两个 accent 故意偏离以制造街机霓虹。

### Surface（paper 三层，暗→亮）
| Token | 值 | 用途 |
|---|---|---|
| `--color-paper` | `oklch(14% 0.04 312)` | 页面底 |
| `--color-paper-2` | `oklch(18.5% 0.042 312)` | 卡片/带层底 |
| `--color-paper-3` | `oklch(23% 0.045 312)` | 更亮面板 |

### Text（ink 三层 + muted）
| Token | 值 | 用途 |
|---|---|---|
| `--color-ink` | `oklch(95% 0.014 315)` | 主文字 |
| `--color-ink-2` | `oklch(87% 0.018 315)` | 次文字 |
| `--color-muted` | `oklch(71% 0.024 315)` | 弱文字/label |

### Accent & Semantic
| Token | 值 | 用途 |
|---|---|---|
| `--color-accent` | `oklch(66% 0.215 40)` | ember 橙：主 CTA、well--ember 顶边 |
| `--color-accent-2` | `oklch(88% 0.195 115)` | acid 酸绿：次强调、stage-tag、well--acid、硬阴影 |
| `--color-rule` | `oklch(34% 0.05 312)` | 描边 |
| `--color-shade` | `oklch(8% 0.02 315)` | 最深遮罩 |
| `--color-crt-r/g/b/c` | 25/140/265/200 | CRT 扫描线与文字特效专用，永不用于 UI 控件 |

## Typography

| Token | Family | Size | Weight | 备注 |
|---|---|---|---|---|
| display | Bungee | clamp 自适应 | 400 | hero h1、wordmark；只在暗底上用 |
| h2 | Bungee | — | 400 | section 标题 |
| body | Chivo | 1rem | 400/700/900 | 全部正文与导航 |
| outlier | Silkscreen | 0.72–0.9rem | 700 | .figure 数字（tabular-nums）、.stage-tag、.label 不用 |

- 数字计数一律 `font-variant-numeric: tabular-nums`（score-band、任何会跳的数字）。
- 正文宽度 `--measure: 62ch` 封顶。
- stage-tag 是关卡标注不是 kicker：放 h2 之后、 Silkscreen、`letter-spacing: 0.22em`、酸绿色、opacity 0.8。

## Layout

- 容器 `--container: 1120px` 居中。
- 间距阶梯 xs 0.5 / sm 0.875 / md 1.5 / lg 2.5 / xl 4.5rem。section 间距用 xl。
- score-band 四列均分（`repeat(4, minmax(0,1fr))`），列间 2px rule 竖线。
- wells 双列（two-player wells），移动端塌单列。
- 断点：<720px 单列化，hero 图下移。

## Elevation & Depth

街机语言，不用柔和阴影：
| 层级 | 处理 | 用途 |
|---|---|---|
| L0 平 | 无 | 纯文本区 |
| L1 描边 | `1px`/`2px solid rule` + paper-2 底 | score-band、well、menu 项 |
| L2 硬影 | `6px 6px 0 var(--color-accent-2)` | 主卡片/CTA 位移反馈 |
| L3 色顶边 | `6px solid accent(-2)` 于 header 顶 | well 的双打位配色识别 |

按压物理：按钮 hover 上浮、active 下压（translate + 硬影缩短），禁用淡入淡出做按压。

## Shapes

- `--radius-card: 4px`（微圆角，机台屏幕倒角）。
- `--radius-pill: 0`（方角 pill = 方角矩形，刻意）。
- 描边梯度 `--rule-hair: 1px` / `--rule-bar: 2px`。

## Components

- **nav**：wordmark 左、链接右、`.nav-dr` 暗房入口 hover 才显形（opacity 0.55→1）。
- **hero**：GL canvas 背景层 + 左文案（h1/lede/sub/actions）+ 右 crt 图。
- **score-band**：crt 质感计分带，四个 figure+label。
- **wells**：双打位卡，ember/acid 各配 6px 色顶边 + `header` 900 重。
- **menu**：项目菜单列表。
- **btn / btn--secondary**：方角、硬影按压。
- **crt**：CRT 玻璃质感工具类（扫描线/边缘暗角）。

## Signature Components

- **hero-gl**：three.js 驱动的街机厅背景，`aria-hidden`，reduced-motion 全降级。
- **stage-tag**：STAGE 01/02/03 关卡叙事，页面骨架的章节命名系统。
- **score-band**：真实数据用街机计分表达（仓库/星标/角色/等级）。
- **暗房（nav-dr）**：隐藏彩蛋入口，低调到 hover 才可见。

## Do's and Don'ts

### Do
- 用 ember/acid 双色做全部强调，别引入第三种品牌色。
- 数字与标签用 Silkscreen，正文用 Chivo。
- 保持 2px bar 描边 + 硬影的机台 chrome。
- 新组件先问：它像街机厅里的什么东西？

### Don't
- 不做圆角 SaaS 卡片（radius > 4px）、不做柔和 box-shadow。
- 不把 Silkscreen 用于正文长段落。
- 不把 CRT 三原色用于大面积背景或按钮填充。
- 不漂移成 generic dark-portfolio：每个 section 都要有街机厅叙事锚点（STAGE/计分/双打位/菜单）。
