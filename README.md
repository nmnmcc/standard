# standard

Standard 设计语言及其实现。pnpm 工作区。

| 路径 | 内容 |
| --- | --- |
| `packages/standard` | `@nmnmcc/standard`：库本身。`Standard` 模块是语言——网格、字体、平涂色、无装饰、视图切换的方向；`Ui` 模块是用它写的交互组件 |
| `packages/standard-docs` | `@nmnmcc/standard-docs`：文档站，只用上面这个库写成，本身就是最佳实践示例 |
| `examples/poster` | 只用 `Standard` 模块写的海报页 |
| `examples/station` | 用 `Ui` 模块写的车站页 |

```sh
pnpm install
pnpm build         # 构建库、文档站与示例
pnpm check         # 类型检查，含“必须编译失败”的用例
pnpm test          # 运行测试
pnpm dev           # 启动文档站
pnpm dev:station   # 启动 station 示例
pnpm dev:poster    # 启动 poster 示例
```

设计语言的七条原则写在文档站的 Principles 页（`packages/standard-docs/src/pages/language.ts`）。

## 许可

[MIT](LICENSE)。

随包分发的第三方内容各按其许可：`dist/standard.css` 里内联的图标来自 [Material Symbols](https://github.com/google/material-design-icons)（Apache-2.0）；文档站使用的 [Geist](https://github.com/vercel/geist-font) 与 Geist Mono 字体为 SIL Open Font License 1.1。
