# PlayLink

Chrome 扩展插件：自动拦截 Emby / Jellyfin 网页播放器，唤醒本地播放器（IINA / PotPlayer）直接播放视频流。

## ✨ 功能

- 🎬 自动拦截 Emby / Jellyfin 视频播放，唤醒本地播放器
- 🔧 支持配置服务器地址（支持内网 IP、自定义域名及端口）
- 🎯 支持外部播放器：IINA (macOS) 与 PotPlayer (Windows)
- 🔒 自动提取 Emby / Jellyfin 登录凭证，拼接到视频流 URL
- 🛡️ 域名精确匹配，不会误伤其他网站
- 🚫 自动关闭 Emby / Jellyfin 的"播放错误"弹窗
- 📍 刷新/返回后自动恢复海报墙滚动位置

## 📦 安装与构建

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 生产构建
npm run build
```

构建产物位于 `.output/chrome-mv3/` 目录。

## 🚀 使用方法

1. 打开 Chrome 扩展管理页 `chrome://extensions/`
2. 开启「开发者模式」
3. 点击「加载已解压的扩展程序」，选择 `.output/chrome-mv3/` 目录
4. 点击扩展图标，配置 Emby / Jellyfin 服务器地址和播放器
5. 访问 Emby / Jellyfin，点击播放即可自动唤醒本地播放器

## 🎮 支持的播放器

| 播放器 | 协议 | 平台 |
|--------|------|------|
| IINA | `iina://weblink?url=` | macOS |
| PotPlayer | `potplayer://` | Windows |

## 🛠️ 技术栈

- [WXT](https://wxt.dev/) - 现代化 Chrome 扩展开发框架
- React + TypeScript
- Chrome Extension Manifest V3
