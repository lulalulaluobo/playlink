export default defineContentScript({
  matches: [
    '*://*/*',
  ],
  main() {
    // 异步加载用户配置
    chrome.storage.local.get(['jellyfinUrl', 'playerScheme', 'isEnabled'], (res) => {
      const jellyfinUrl = (res.jellyfinUrl || '').trim();
      const playerScheme = res.playerScheme || 'iina://weblink?url=';
      const isEnabled = res.isEnabled !== undefined ? res.isEnabled : true;

      // 1. 如果全局拦截未启用，直接退出
      if (!isEnabled) {
        return;
      }

      // 2. 防御性校验当前网站是否与用户在配置中填写的域名相符
      const currentHost = window.location.host; // 获取当前网站的域名+端口 (如 192.168.2.61:7777 或 www.google.com)
      
      // 去除协议头 (http:// 或 https://) 和末尾斜杠，取得用户配置的纯主机地址
      const jellyfinHost = jellyfinUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '');

      // 只有当前访问的主机名与配置的主机名完全一致时才激活拦截，彻底防止误伤正常网页
      const isMatched = jellyfinHost && currentHost === jellyfinHost;

      if (!isMatched) {
        return;
      }

      console.log('Jellyfin Native Player Linker is active on this site.');

      // 页面加载后恢复之前保存的滚动位置（刷新后回到海报墙原位）
      const savedScrollY = sessionStorage.getItem('jf_scroll_y');
      if (savedScrollY) {
        sessionStorage.removeItem('jf_scroll_y');
        // 延迟执行，等待 Jellyfin SPA 渲染完成
        setTimeout(() => {
          window.scrollTo(0, parseInt(savedScrollY, 10));
        }, 800);
      }

      // 尝试从浏览器本地存储中提取当前的 Jellyfin 登录 Token 凭证
      function getJellyfinToken(): string {
        try {
          const embyToken = localStorage.getItem('emby_session_token');
          if (embyToken) return embyToken;

          const credentialsStr = localStorage.getItem('jellyfin_credentials');
          if (credentialsStr) {
            const credentials = JSON.parse(credentialsStr);
            if (credentials.servers && credentials.servers[0] && credentials.servers[0].accessToken) {
              return credentials.servers[0].accessToken;
            }
          }

          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i) || '';
            if (key.includes('token') || key.includes('credentials') || key.includes('api_key')) {
              const val = localStorage.getItem(key) || '';
              if (val.length > 20 && !val.includes('{')) {
                return val;
              }
            }
          }
        } catch (e) {
          console.error('Error reading Jellyfin token:', e);
        }
        return '';
      }

      // 核心拦截与跳转函数
      function interceptVideo(video: HTMLVideoElement) {
        let streamUrl = video.src || '';
        if (!streamUrl) return;

        if (streamUrl.startsWith('data:') || streamUrl.includes('placeholder')) {
          return;
        }

        // 如果 URL 里没有 api_key，我们动态把本地凭证拼上去
        if (!streamUrl.includes('api_key') && !streamUrl.includes('X-Emby-Token')) {
          const token = getJellyfinToken();
          if (token) {
            const separator = streamUrl.includes('?') ? '&' : '?';
            streamUrl = `${streamUrl}${separator}api_key=${token}`;
          }
        }

        console.log('⚡️ 拦截并授权 Jellyfin 视频流地址:', streamUrl);

        video.pause();
        video.muted = true;

        // 根据用户在配置面板中指定的协议头构造跳转协议（支持直接拼接和参数拼接）
        let targetProtocolUrl = '';
        if (playerScheme.includes('url=')) {
          targetProtocolUrl = `${playerScheme}${encodeURIComponent(streamUrl)}`;
        } else {
          targetProtocolUrl = `${playerScheme}${streamUrl}`;
        }

        // 使用隐藏 iframe 触发自定义协议，避免浏览器弹出"是否打开应用"确认框
        const iframe = document.createElement('iframe');
        iframe.style.display = 'none';
        iframe.src = targetProtocolUrl;
        document.body.appendChild(iframe);

        // 3 秒后自动清理隐藏 iframe，防止 DOM 残留
        setTimeout(() => {
          iframe.remove();
        }, 3000);

        // 拦截 video 的 error 事件，阻止 Jellyfin 捕获到错误并弹出"播放错误"弹窗
        video.addEventListener('error', (e) => {
          e.stopImmediatePropagation();
          e.preventDefault();
        }, true);

        // 停止 video 加载，防止继续消耗带宽
        video.removeAttribute('src');
        video.load();

        // 保存当前滚动位置，刷新后恢复到海报墙原位
        sessionStorage.setItem('jf_scroll_y', String(window.scrollY));

        // 延迟刷新页面，退出黑屏播放器界面
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      }

      // 兜底：自动监测并关闭 Jellyfin 的"播放错误"弹窗
      function dismissErrorDialog() {
        // Jellyfin 的错误弹窗按钮文本为"知道了" / "Got it" / "OK"
        const buttons = document.querySelectorAll('button');
        buttons.forEach((btn) => {
          const text = btn.textContent?.trim() || '';
          if (text === '知道了' || text === 'Got it' || text === 'OK') {
            // 确认它在一个对话框/遮罩层内部
            const dialog = btn.closest('.dialog, .modal, [role="dialog"], .dialogContainer, .focuscontainer');
            if (dialog) {
              btn.click();
              console.log('🚫 自动关闭了 Jellyfin 播放错误弹窗');
            }
          }
        });
      }

      // 每 500ms 检查一次是否有错误弹窗需要关闭，持续 10 秒
      let dismissCount = 0;
      const dismissTimer = setInterval(() => {
        dismissErrorDialog();
        dismissCount++;
        if (dismissCount >= 20) {
          clearInterval(dismissTimer);
        }
      }, 500);

      // 使用 MutationObserver 全局监听 DOM 树
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          // A. 监听新生成的节点
          if (mutation.type === 'childList') {
            mutation.addedNodes.forEach((node) => {
              if (node.nodeType === Node.ELEMENT_NODE) {
                const el = node as Element;
                
                if (el.tagName === 'VIDEO') {
                  const video = el as HTMLVideoElement;
                  video.addEventListener('loadedmetadata', () => interceptVideo(video));
                  if (video.src) {
                    interceptVideo(video);
                  }
                } else {
                  const videos = el.querySelectorAll('video');
                  videos.forEach((video) => {
                    video.addEventListener('loadedmetadata', () => interceptVideo(video));
                    if (video.src) {
                      interceptVideo(video);
                    }
                  });
                }
              }
            });
          }

          // B. 监听已有 video 标签的 src 属性变化（如在同一个播放页面切换集数）
          if (mutation.type === 'attributes' && mutation.target.nodeName === 'VIDEO') {
            const video = mutation.target as HTMLVideoElement;
            if (video.src) {
              interceptVideo(video);
            }
          }
        });
      });

      // 观察整个 body 节点，监视后代节点变动及属性 src 的变化
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['src'],
      });
    });
  },
});
