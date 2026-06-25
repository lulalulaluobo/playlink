export default defineContentScript({
  matches: [
    '*://*/*',
  ],
  main() {
    // 注入页面脚本，读取 window.ApiClient 并 postMessage 回来
    let injectedToken = '';
    try {
      const script = document.createElement('script');
      script.textContent = `
        (function() {
          function getAndSendToken() {
            try {
              if (window.ApiClient) {
                let token = '';
                if (typeof window.ApiClient.accessToken === 'function') {
                  token = window.ApiClient.accessToken();
                } else if (typeof window.ApiClient.accessToken === 'string') {
                  token = window.ApiClient.accessToken;
                } else if (window.ApiClient._accessToken) {
                  token = window.ApiClient._accessToken;
                }
                
                if (token) {
                  window.postMessage({ type: 'PLAYLINK_INJECTED_TOKEN', token: token }, '*');
                }
              }
            } catch (e) {}
          }
          getAndSendToken();
          const interval = setInterval(getAndSendToken, 1000);
          setTimeout(() => clearInterval(interval), 15000);
        })();
      `;
      (document.head || document.documentElement).appendChild(script);
      script.remove();
    } catch (err) {
      console.error('PlayLink: Failed to inject token extractor script:', err);
    }

    window.addEventListener('message', (event) => {
      if (event.source !== window) return;
      if (event.data && event.data.type === 'PLAYLINK_INJECTED_TOKEN') {
        injectedToken = event.data.token;
      }
    });

    // 异步加载用户配置
    chrome.storage.local.get(['jellyfinUrl', 'embyUrl', 'activeServer', 'playerScheme', 'isEnabled'], (res: any) => {
      const activeServer = res.activeServer || 'jellyfin';
      const activeUrl = (activeServer === 'jellyfin' ? res.jellyfinUrl : res.embyUrl) || '';
      const playerScheme = res.playerScheme || 'iina://weblink?url=';
      const isEnabled = res.isEnabled !== undefined ? res.isEnabled : true;

      // 1. 如果全局拦截未启用，直接退出
      if (!isEnabled) {
        return;
      }

      // 2. 防御性校验当前网站是否与用户在配置中填写的域名相符
      const currentHost = window.location.host;
      const activeHost = activeUrl.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
      const isMatched = activeHost && currentHost === activeHost;

      if (!isMatched) {
        return;
      }

      console.log('PlayLink is active on this site.');

      // 防止重复拦截的标记
      let hasIntercepted = false;

      // 页面加载后恢复之前保存的滚动位置（刷新后回到海报墙原位）
      const savedScrollY = sessionStorage.getItem('jf_scroll_y');
      if (savedScrollY) {
        sessionStorage.removeItem('jf_scroll_y');
        setTimeout(() => {
          window.scrollTo(0, parseInt(savedScrollY, 10));
        }, 800);
      }

      // 从包含 JSON 的对象中递归查找 token 字段
      function findTokenInObject(obj: any): string {
        if (!obj || typeof obj !== 'object') return '';
        
        const keys = ['AccessToken', 'accessToken', 'token', 'Token', 'api_key', 'apiKey'];
        for (const k of keys) {
          if (typeof obj[k] === 'string' && obj[k].length > 20) {
            return obj[k];
          }
        }

        if (Array.isArray(obj)) {
          for (const item of obj) {
            const res = findTokenInObject(item);
            if (res) return res;
          }
        } else {
          for (const key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
              const res = findTokenInObject(obj[key]);
              if (res) return res;
            }
          }
        }
        return '';
      }

      // 尝试从浏览器本地存储中提取登录 Token 凭证
      function getAuthToken(): string {
        try {
          const storages = [localStorage, sessionStorage];
          for (const storage of storages) {
            if (!storage) continue;

            // 1. 优先检查已知特定键
            const knownKeys = ['servercredentials3', 'servercredentials2', 'servercredentials', 'jellyfin_credentials', 'emby_session_token'];
            for (const key of knownKeys) {
              const val = storage.getItem(key);
              if (val) {
                if (val.startsWith('{') || val.startsWith('[')) {
                  try {
                    const parsed = JSON.parse(val);
                    const token = findTokenInObject(parsed);
                    if (token) return token;
                  } catch (_) {}
                } else if (val.length > 20) {
                  return val;
                }
              }
            }

            // 2. 备用：扫描所有可能包含凭证的键
            for (let i = 0; i < storage.length; i++) {
              const key = storage.key(i) || '';
              const val = storage.getItem(key) || '';
              if (!val) continue;

              if (val.startsWith('{') || val.startsWith('[')) {
                try {
                  const parsed = JSON.parse(val);
                  const token = findTokenInObject(parsed);
                  if (token) return token;
                } catch (_) {}
              } else if (
                key.toLowerCase().includes('token') || 
                key.toLowerCase().includes('credentials') || 
                key.toLowerCase().includes('key')
              ) {
                if (val.length > 20 && !val.includes('{') && !val.includes('[')) {
                  return val;
                }
              }
            }
          }
        } catch (e) {
          console.error('PlayLink: Error reading auth token:', e);
        }
        return '';
      }

      // 从 Performance API 的已有网络请求 URL 中提取 api_key 或 X-Emby-Token
      function extractTokenFromNetworkEntries(): string {
        try {
          const entries = performance.getEntriesByType('resource');
          for (let i = entries.length - 1; i >= 0; i--) {
            const url = (entries[i] as PerformanceResourceTiming).name;
            // 只在与当前服务器相关的请求中查找
            if (!url.includes(currentHost)) continue;
            
            const apiKeyMatch = url.match(/[?&]api_key=([^&]+)/i) || url.match(/[?&]X-Emby-Token=([^&]+)/i);
            if (apiKeyMatch && apiKeyMatch[1]) return apiKeyMatch[1];
          }
        } catch (e) {
          console.error('PlayLink: Error extracting token from entries:', e);
        }
        return '';
      }

      // 获取 token（优先从网络请求中提取，其次从注入的 ApiClient，再次从 localStorage/sessionStorage）
      function getBestToken(): string {
        return extractTokenFromNetworkEntries() || injectedToken || getAuthToken();
      }

      // 从 Performance API 中查找 Emby/Jellyfin 实际发出的流媒体请求 URL
      function findRealStreamUrl(): string {
        try {
          const entries = performance.getEntriesByType('resource');
          
          // 第一轮：查找直接流 URL 或 HLS 主播放列表（最理想，URL 自带完整认证参数）
          for (let i = entries.length - 1; i >= 0; i--) {
            const url = (entries[i] as PerformanceResourceTiming).name;
            if ((url.includes('/videos/') || url.includes('/Videos/')) && (
              url.includes('/stream') || 
              url.includes('.m3u8')
            )) {
              console.log('PlayLink: Found real stream URL from performance entries:', url);
              
              // 确保 URL 包含认证信息
              const lowerUrl = url.toLowerCase();
              if (lowerUrl.includes('api_key') || lowerUrl.includes('x-emby-token')) {
                return url;
              }
              // 如果没有认证信息，手动追加
              const token = getBestToken();
              if (token) {
                const sep = url.includes('?') ? '&' : '?';
                return `${url}${sep}api_key=${token}`;
              }
              return url;
            }
          }

          // 第二轮：从 PlaybackInfo 请求中提取 itemId，并从该请求 URL 中提取 token
          for (let i = entries.length - 1; i >= 0; i--) {
            const url = (entries[i] as PerformanceResourceTiming).name;
            const match = url.match(/\/(?:emby\/)?[Ii]tems\/([a-f0-9-]+)\/PlaybackInfo/i);
            if (match) {
              const itemId = match[1];
              // 从这个 PlaybackInfo 请求 URL 中提取 token（最可靠）
              const apiKeyMatch = url.match(/[?&]api_key=([^&]+)/i) || url.match(/[?&]X-Emby-Token=([^&]+)/i);
              const tokenFromUrl = apiKeyMatch ? apiKeyMatch[1] : '';
              const token = tokenFromUrl || getBestToken();
              
              const serverBase = activeUrl.replace(/\/$/, '');
              const pathPrefix = activeServer === 'emby' ? '/emby' : '';
              const constructed = `${serverBase}${pathPrefix}/videos/${itemId}/stream?Static=true&api_key=${token}`;
              console.log('PlayLink: Constructed stream URL from PlaybackInfo:', constructed);
              return constructed;
            }
          }

          // 第三轮：查找任何包含 /videos/{id}/ 的请求
          for (let i = entries.length - 1; i >= 0; i--) {
            const url = (entries[i] as PerformanceResourceTiming).name;
            const match = url.match(/\/(?:emby\/)?[Vv]ideos\/([a-f0-9-]+)\//i);
            if (match) {
              const itemId = match[1];
              const token = getBestToken();
              const serverBase = activeUrl.replace(/\/$/, '');
              const pathPrefix = activeServer === 'emby' ? '/emby' : '';
              const constructed = `${serverBase}${pathPrefix}/videos/${itemId}/stream?Static=true&api_key=${token}`;
              console.log('PlayLink: Constructed stream URL from video request:', constructed);
              return constructed;
            }
          }
        } catch (e) {
          console.error('PlayLink: Error searching performance entries:', e);
        }
        return '';
      }

      // 构造播放器协议 URL
      function buildProtocolUrl(streamUrl: string): string {
        if (playerScheme.includes('url=')) {
          // iina://weblink?url=xxx → URL 编码拼接
          return `${playerScheme}${encodeURIComponent(streamUrl)}`;
        } else {
          // potplayer://xxx → 直接拼接
          return `${playerScheme}${streamUrl}`;
        }
      }

      // 渲染"点击唤醒播放器"引导页面（用于 Emby 新标签页场景）
      // 关键：用 <button onclick> 而非 <a href> 来触发协议
      //       因为 <a href="potplayer://http://..."> 会被浏览器 URL 解析器吃掉内部的 ://
      //       而 button onclick → window.location.href 会原样传递 URL 给操作系统协议处理器
      function renderLaunchPage(protocolUrl: string) {
        try {
          document.title = 'PlayLink - 点击唤醒本地播放器';
          document.body.innerHTML = `
            <div style="
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              height: 100vh;
              background-color: #121214;
              color: #ffffff;
              text-align: center;
              padding: 20px;
              box-sizing: border-box;
              margin: 0;
            ">
              <div style="font-size: 64px; margin-bottom: 24px; animation: playlink-pulse 2s infinite ease-in-out;">🎬</div>
              <h2 style="margin: 0 0 8px 0; font-size: 22px; font-weight: 600;">PlayLink 已拦截视频流</h2>
              <p style="margin: 0 0 28px 0; color: #8f8f9d; font-size: 13px; max-width: 320px; line-height: 1.5;">
                点击下方按钮使用本地播放器播放
              </p>
              <button id="playlink-launch-btn" style="
                display: inline-block;
                background-color: #00b37e;
                color: white;
                border: none;
                padding: 14px 40px;
                border-radius: 8px;
                font-weight: 700;
                font-size: 16px;
                cursor: pointer;
                transition: background-color 0.2s, transform 0.1s;
                box-shadow: 0 4px 14px rgba(0, 179, 126, 0.4);
              ">▶ 打开播放器</button>
              <button id="playlink-close-btn" style="
                margin-top: 20px;
                background: none;
                border: 1px solid #29292e;
                color: #7c7c8a;
                padding: 8px 20px;
                border-radius: 6px;
                font-size: 12px;
                cursor: pointer;
                transition: border-color 0.2s, color 0.2s;
              ">关闭此页面</button>
              <style>
                * { margin: 0; padding: 0; box-sizing: border-box; }
                body { margin: 0; background-color: #121214; }
                @keyframes playlink-pulse {
                  0% { transform: scale(1); opacity: 0.8; }
                  50% { transform: scale(1.08); opacity: 1; }
                  100% { transform: scale(1); opacity: 0.8; }
                }
                #playlink-launch-btn:hover { background-color: #00c98e; transform: scale(1.02); }
                #playlink-close-btn:hover { border-color: #7c7c8a; color: #e1e1e6; }
              </style>
            </div>
          `;

          // 通过闭包引用 protocolUrl，用 onclick 事件触发 window.location.href
          // 这样可以避免 <a href> 的 URL 规范化问题（它会把 potplayer://http:// 中的内部 :// 吃掉）
          const launchBtn = document.getElementById('playlink-launch-btn');
          if (launchBtn) {
            launchBtn.onclick = () => {
              console.log('PlayLink: Launching protocol URL:', protocolUrl);
              window.location.href = protocolUrl;
            };
          }
          const closeBtn = document.getElementById('playlink-close-btn');
          if (closeBtn) {
            closeBtn.onclick = () => window.close();
          }
        } catch (err) {
          console.error('PlayLink: Failed to render launch UI:', err);
        }
      }

      // 执行唤醒播放器的最终逻辑
      function launchWithUrl(streamUrl: string) {
        const protocolUrl = buildProtocolUrl(streamUrl);
        console.log('PlayLink: Final protocol URL:', protocolUrl);

        const isNewTab = window.history.length <= 2;

        if (isNewTab) {
          // ===== Emby 新标签页场景 =====
          renderLaunchPage(protocolUrl);
        } else {
          // ===== Jellyfin 同标签页场景 =====
          window.location.href = protocolUrl;

          sessionStorage.setItem('jf_scroll_y', String(window.scrollY));

          setTimeout(() => {
            const href = window.location.href.toLowerCase();
            const isPlayPage = href.includes('video') || 
                               href.includes('play') || 
                               href.includes('player');
            
            if (isPlayPage) {
              window.history.back();
            } else {
              window.location.reload();
            }
          }, 1500);
        }
      }

      // 处理 blob: URL 的视频（Emby MSE 播放场景）
      function handleBlobVideo(video: HTMLVideoElement) {
        if (hasIntercepted) return;

        console.log('PlayLink: Detected blob: URL, searching for real stream URL...');

        let attempts = 0;
        const maxAttempts = 15;

        const tryFindUrl = () => {
          if (hasIntercepted) return;

          const realUrl = findRealStreamUrl();
          if (realUrl) {
            hasIntercepted = true;
            console.log('⚡️ PlayLink: 找到真实流地址:', realUrl);

            video.pause();
            video.muted = true;
            video.removeAttribute('src');
            video.load();

            launchWithUrl(realUrl);
          } else if (attempts < maxAttempts) {
            attempts++;
            setTimeout(tryFindUrl, 500);
          } else {
            console.log('PlayLink: 未能找到真实流地址，放弃拦截');
          }
        };

        tryFindUrl();
      }

      // 核心拦截函数
      function interceptVideo(video: HTMLVideoElement) {
        if (hasIntercepted) return;

        let streamUrl = video.src || '';
        if (!streamUrl) return;

        if (streamUrl.startsWith('data:') || streamUrl.includes('placeholder')) {
          return;
        }

        // ===== blob: URL → Emby MSE 播放 =====
        if (streamUrl.startsWith('blob:')) {
          handleBlobVideo(video);
          return;
        }

        // ===== 直接 HTTP URL → Jellyfin 直接播放 =====
        hasIntercepted = true;

        const lowerStreamUrl = streamUrl.toLowerCase();
        if (!lowerStreamUrl.includes('api_key') && !lowerStreamUrl.includes('x-emby-token')) {
          const token = getBestToken();
          if (token) {
            const separator = streamUrl.includes('?') ? '&' : '?';
            streamUrl = `${streamUrl}${separator}api_key=${token}`;
          }
        }

        console.log('⚡️ PlayLink: 拦截视频流地址:', streamUrl);

        video.pause();
        video.muted = true;

        video.addEventListener('error', (e) => {
          e.stopImmediatePropagation();
          e.preventDefault();
        }, true);

        video.removeAttribute('src');
        video.load();

        launchWithUrl(streamUrl);
      }

      // 兜底：自动监测并关闭"播放错误"弹窗
      function dismissErrorDialog() {
        const buttons = document.querySelectorAll('button');
        buttons.forEach((btn) => {
          const text = btn.textContent?.trim() || '';
          if (text === '知道了' || text === 'Got it' || text === 'OK') {
            const dialog = btn.closest('.dialog, .modal, [role="dialog"], .dialogContainer, .focuscontainer');
            if (dialog) {
              btn.click();
              console.log('🚫 自动关闭了播放错误弹窗');
            }
          }
        });
      }

      let dismissCount = 0;
      const dismissTimer = setInterval(() => {
        dismissErrorDialog();
        dismissCount++;
        if (dismissCount >= 20) {
          clearInterval(dismissTimer);
        }
      }, 500);

      // MutationObserver 监听 DOM
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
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

          if (mutation.type === 'attributes' && mutation.target.nodeName === 'VIDEO') {
            const video = mutation.target as HTMLVideoElement;
            if (video.src) {
              interceptVideo(video);
            }
          }
        });
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['src'],
      });
    });
  },
});
