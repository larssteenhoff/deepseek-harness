# DeepSeek Harness

[English](README.md) | 中文

DeepSeek Harness（`dsh`）是由 [DeepSeek AI](https://deepseek.com) 开发的开源 agent harness（智能体框架）。

它构建于**一切皆插件**的架构之上，由 [Cordis](https://github.com/cordiverse/cordis) 驱动，其设计参见论文 [_A Programming Paradigm for Spatiotemporal Composability_](https://arxiv.org/abs/2608.25512)。

文档：[https://deepseek-harness.github.io/deepseek-harness/](https://deepseek-harness.github.io/deepseek-harness/)

## 在 Mac 上使用 Harness 和 TensorFold Bar（此分支）

此分支提供名为 **Harness** 的桌面应用。编码智能体使用在本机运行的 [TensorFold](https://github.com/ashhart/TensorFold) 模型，由菜单栏应用 [TensorFold Bar](https://github.com/larssteenhoff/TensorFoldBar) 控制。在搭载 Apple 芯片的 Mac 上，可以在终端运行一条命令安装两个预构建应用，无需预先安装其他软件：

```sh
curl -fsSL https://github.com/larssteenhoff/deepseek-harness/releases/latest/download/install-mac.sh | bash
```

脚本下载[最新发布版本](https://github.com/larssteenhoff/deepseek-harness/releases/latest)，安装 `~/Applications/Harness.app` 和 `~/Applications/TensorFold Bar.app`，并配置 Harness 桌面配置档：

- 将本地 TensorFold 服务（`http://127.0.0.1:8080/v1`，模型名 `local-model`）设为默认模型。
- [`tensorfold-launcher`](tensorfold-launcher/client.js)：在侧栏的“设置”上方添加 TensorFold 按钮，打开 TensorFold Bar。应用未安装时，按钮打开其 GitHub 页面。
- [`harness-colors`](harness-colors/client.js)：在深色主题中将侧栏背景设为 `#202020`，主区域设为 `#181818`。
- [`remove-logo`](remove-logo/client.js)：隐藏侧栏品牌标志和名称。

再次运行同一命令可更新两个应用并保留设置。通过 TensorFold Bar 菜单选择模型和上下文窗口。首次启动模型会下载权重，默认 Qwen3.5 2B 约为 1.6 GB，最大的模型超过 100 GB。TensorFold Bar 会同步更新 Harness 的模型条目。

两个应用均使用临时签名，未经 Apple 公证。安装脚本会移除下载隔离标记。若通过浏览器下载发布文件，需要在 macOS“系统设置 → 隐私与安全性”中允许打开应用。

若从源代码构建 Harness（需要 [Node.js](https://nodejs.org/en/download) 24.9 或更高版本），请在代码检出目录中运行脚本。脚本会链接检出目录中的插件，因此请保留该目录：

```sh
git clone https://github.com/larssteenhoff/deepseek-harness.git ~/deepseek-harness
~/deepseek-harness/install-mac.sh
```

可用选项包括 `--prebuilt`、`--build-tensorfold-bar`、`--skip-harness`、`--skip-tensorfold-bar` 和 `--no-launch`。详见 `./install-mac.sh --help`。

## 开发者预览

DeepSeek Harness 处于 _开发者预览_ 阶段，正在快速迭代。**未来将出现破坏兼容性的变更。**

运行本项目前，请阅读[安全说明](SAFETY.zh.md)。

## 截图

<p align="center"><img src="docs/user/guide/harness-image-generation.png" alt="DeepSeek Harness 展示生成的蘑菇森林图片及其分辨率" width="100%"></p>

<a id="run"></a>

## 运行

### 通过 `npm` 运行

安装 `Node.js`，然后运行：

```sh
npx @deepseek-ai/dsh web
```

该命令默认会在 `http://127.0.0.1:3080` 启动 Web UI，本机启动时还会用默认浏览器打开页面。通过 SSH 启动时只打印宿主机 URL，因为本地转发地址由 SSH 客户端或编辑器持有。传入 `--no-open` 可仅运行服务器而不打开浏览器。详见 [Web UI 指南](docs/user/guide/index.zh.md)。

<a id="run-from-source"></a>

### 从源码运行

如需从仓库源码运行：

```sh
git clone https://github.com/deepseek-ai/deepseek-harness.git
cd deepseek-harness
pnpm install
pnpm run build
pnpm dsh web
```

`pnpm run build` 会准备仓库产物。`pnpm dsh web` 会直接使用这些已构建产物，不会重新构建。

## 社区与支持

- 通过 [GitHub Discussions](https://github.com/deepseek-ai/deepseek-harness/discussions) 提交反馈或 bug 报告。
- 为你的插件仓库添加 [`dsh-plugin`](https://github.com/topics/dsh-plugin) 话题，便于被发现。
- 欢迎加入 DeepSeek Harness 企微群！扫描下方二维码填写入群问卷，小助手会定期发送入群邀请。

<table>
  <thead>
    <tr>
      <th align="center">入群问卷</th>
      <th align="center">微信公众号</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center"><a href="https://trtgsjkv6r.feishu.cn/share/base/form/shrcnIt5twSVdLGD52KJBckGCgg"><img src="https://cdn.deepseek.com/harness/readme/community-wecom-survey.png" alt="DeepSeek Harness 入群问卷二维码" width="180" height="180"></a></td>
      <td align="center"><img src="https://cdn.deepseek.com/harness/readme/community-wechat-official-account.png" alt="DeepSeek Harness 团队微信公众号二维码" width="180" height="180"></td>
    </tr>
  </tbody>
</table>

## 参与贡献

参见 [CONTRIBUTING.md](CONTRIBUTING.zh.md)。

## 开发

请先阅读[开发指南](docs/development.zh.md)与[架构文档](docs/architecture.zh.md)。

`pnpm run dev:web` 会在一个终端里完成构建、启动，并在源码修改时重建 client bundle；`make help` 列出 Web 与 Desktop 对应的 Make target。完整表格见开发指南的「应用命令」一节。

面向 agent：请遵循 [AGENTS.md](AGENTS.md)。

## 引用

```bibtex
@misc{deepseek-harness2026,
  title={DeepSeek Harness: Everything is a Plugin},
  author={DeepSeek-AI},
  year={2026},
  publisher={GitHub},
  howpublished={\url{https://github.com/deepseek-ai/deepseek-harness}},
}
```

## 许可证

[MIT](LICENSE)

第三方依赖及其许可证见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
