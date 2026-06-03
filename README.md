# Jellyfin Native Player

Chrome 扩展插件：自动拦截 Jellyfin 网页播放器，唤醒本地播放器（IINA / VLC / PotPlayer 等）直接播放视频流。

## ✨ 功能

- 🎬 自动拦截 Jellyfin 视频播放，唤醒本地播放器
- 🔧 支持配置 Jellyfin 服务器地址（支持内网 IP + 端口）
- 🎯 支持多种播放器：IINA、VLC、PotPlayer、nPlayer 及自定义协议
- 🔒 自动提取 Jellyfin 登录凭证，拼接到视频流 URL
- 🛡️ 域名精确匹配，不会误伤其他网站
- 🚫 自动关闭 Jellyfin 的"播放错误"弹窗
- 📍 刷新后自动恢复海报墙滚动位置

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
4. 点击扩展图标，配置 Jellyfin 服务器地址和播放器
5. 访问 Jellyfin，点击播放即可自动唤醒本地播放器

## 🎮 支持的播放器

| 播放器 | 协议 | 平台 |
|--------|------|------|
| IINA | `iina://weblink?url=` | macOS |
| VLC | `vlc://` | 跨平台 |
| PotPlayer | `potplayer://` | Windows |
| nPlayer | `nplayer-http://` | iOS/Android |
| 自定义 | 自行填写 | - |

## 🛠️ 技术栈

- [WXT](https://wxt.dev/) - 现代化 Chrome 扩展开发框架
- React + TypeScript
- Chrome Extension Manifest V3
