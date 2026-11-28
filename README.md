# BiliMash · CS:GO 风射击演习

想在 B 站首页来一局《CS:GO》？选个模式，去突围、拆弹，或者保护和营救目标。开局以后跟着屏幕上的提示走。

**[下载原样安装 ZIP（v0.4.2）](https://github.com/wynicetomeetyou/BiliMash-csgo/releases/download/v0.4.2-original/BiliMash-csgo-v0.4.2.zip)** · [观看 B 站展示视频](https://www.bilibili.com/video/BV1WDxk6bEVD/)

## 安装

1. 下载上面的 ZIP 并全部解压。
2. 在桌面 Chrome 地址栏打开 `chrome://extensions`，开启「开发者模式」。
3. 点「加载已解压的扩展程序」，选直接含有 `manifest.json` 的文件夹。
4. 打开或刷新 B 站。

## 怎么玩

打开 B 站首页，点页面右侧的「进入 CS:GO」。选好玩法后开始回合，跟着屏幕提示操作。想回去刷视频，按 Esc 就能退出。

## 从源码构建

下面的步骤用于构建本仓库的 v1.0.1 源码。如果你想玩原样版，直接用上面的安装 ZIP。

使用 Node.js 24 或更新版本，在仓库目录运行以下命令。运行素材在 `extension/`，构建输出为可加载的 `dist/extension`。

```powershell
npm ci
npm run check
npm run build
```

演习装置的模型与动作由 Three.js 在运行时生成。

## 许可证

项目原创代码、美术、模型和合成音频采用 MIT，署名 `BiliMash contributors`。第三方代码、工具图标与依赖按其原许可提供。本项目为面向 B 站网页的非官方扩展。 [项目许可证](LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md)
