import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'PlayLink',
    description: '自动拦截 Emby/Jellyfin 网页播放器，唤醒本地播放器（IINA/PotPlayer）',
    permissions: ['storage'],
  },
});
