# BiliMash · CS:GO 风射击演习

在 B 站首页使用虚构的光学装置完成页面演习。

[在 B 站观看 BiliMash 展示视频](https://www.bilibili.com/video/BV1WDxk6bEVD/)

## 下载与安装

在本仓库右侧 **Releases** 打开 `v1.0.1`，从 **Assets** 下载 `BiliMash-neon-range-v1.0.1.zip`。安装 ZIP 含有扩展及运行素材，解压后即可加载。GitHub 自动生成的 `Source code (zip)` 供开发使用。

桌面 Chrome 120 或更新版本的具体操作见 [安装与操作](安装与操作.md)。

## 怎么玩

点「进入 CS:GO 风射击演习」，选择演习并开始。按 HUD 提示操作。Esc 退出并恢复页面。

## 从源码构建

使用 Node.js 24 或更新版本，在仓库目录运行以下命令。运行素材在 `extension/`，构建输出为可加载的 `dist/extension`。

```powershell
npm ci
npm run check
npm run build
```

演习装置的模型与动作由 Three.js 在运行时生成。

## 许可证

项目原创代码、美术、模型和合成音频采用 MIT，署名 `BiliMash contributors`。第三方代码、工具图标与依赖按其原许可提供。本项目为面向 B 站网页的非官方扩展。 [项目许可证](LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md)
