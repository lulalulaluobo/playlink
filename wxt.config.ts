import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Jellyfin Native Player',
    description: '自动拦截 Jellyfin 网页播放器，唤醒 IINA/VLC 等本地播放器播放视频流',
    permissions: ['storage'],
  },
});
