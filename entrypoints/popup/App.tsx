import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [jellyfinUrl, setJellyfinUrl] = useState('');
  const [playerScheme, setPlayerScheme] = useState('iina://weblink?url=');
  const [isEnabled, setIsEnabled] = useState(true);
  const [showStatus, setShowStatus] = useState(false);
  const [isCustomScheme, setIsCustomScheme] = useState(false);

  // 1. 初始化时从 chrome.storage.local 加载配置
  useEffect(() => {
    chrome.storage.local.get(['jellyfinUrl', 'playerScheme', 'isEnabled'], (res) => {
      if (res.jellyfinUrl !== undefined) setJellyfinUrl(res.jellyfinUrl);
      if (res.playerScheme !== undefined) {
        const scheme = res.playerScheme;
        setPlayerScheme(scheme);
        // 如果不在预设列表中，标记为自定义协议
        const presets = ['iina://weblink?url=', 'vlc://', 'potplayer://', 'nplayer-http://'];
        if (!presets.includes(scheme)) {
          setIsCustomScheme(true);
        }
      }
      if (res.isEnabled !== undefined) setIsEnabled(res.isEnabled);
    });
  }, []);

  // 2. 保存配置到 chrome.storage.local
  const handleSave = () => {
    const cleanedUrl = jellyfinUrl.trim().replace(/\/$/, ''); // 去除尾部斜杠
    
    chrome.storage.local.set({
      jellyfinUrl: cleanedUrl,
      playerScheme: playerScheme.trim(),
      isEnabled: isEnabled
    }, () => {
      console.log('Jellyfin config saved:', { cleanedUrl, playerScheme, isEnabled });
      setJellyfinUrl(cleanedUrl);
      setShowStatus(true);
      setTimeout(() => {
        setShowStatus(false);
      }, 1500);
    });
  };

  const handleSelectChange = (val: string) => {
    if (val === 'custom') {
      setIsCustomScheme(true);
      setPlayerScheme('');
    } else {
      setIsCustomScheme(false);
      setPlayerScheme(val);
    }
  };

  return (
    <div className="popup-container">
      <header className="popup-header">
        <span className="header-icon">🎬</span>
        <h2>Jellyfin 本地播放器配置</h2>
      </header>

      <main className="popup-main">
        <div className="form-group">
          <label htmlFor="jellyfin-url">Jellyfin 服务器地址</label>
          <input
            id="jellyfin-url"
            type="text"
            placeholder="例如: http://192.168.2.61:7777"
            value={jellyfinUrl}
            onChange={(e) => setJellyfinUrl(e.target.value)}
          />
          <small className="help-text">支持内网 IP、自定义域名及端口（末尾无斜杠）</small>
        </div>

        <div className="form-group">
          <label htmlFor="player-select">调用播放器</label>
          <div className="select-wrapper">
            <select
              id="player-select"
              value={isCustomScheme ? 'custom' : playerScheme}
              onChange={(e) => handleSelectChange(e.target.value)}
            >
              <option value="iina://weblink?url=">IINA (macOS 推荐)</option>
              <option value="vlc://">VLC (跨平台)</option>
              <option value="potplayer://">PotPlayer (Windows)</option>
              <option value="nplayer-http://">nPlayer</option>
              <option value="custom">自定义协议...</option>
            </select>
          </div>
          {isCustomScheme && (
            <input
              type="text"
              className="mt-2"
              placeholder="自定义协议 (例如 mpv:// )"
              value={playerScheme}
              onChange={(e) => setPlayerScheme(e.target.value)}
            />
          )}
        </div>

        <div className="form-group row">
          <div className="switch-text">
            <label htmlFor="enable-switch" className="switch-label">开启自动拦截</label>
            <small className="help-text">开启后网页端播放会自动唤醒本地播放器</small>
          </div>
          <div className="switch-container">
            <label className="switch">
              <input
                type="checkbox"
                id="enable-switch"
                checked={isEnabled}
                onChange={(e) => setIsEnabled(e.target.checked)}
              />
              <span className="slider round"></span>
            </label>
          </div>
        </div>

        <button className="save-btn" onClick={handleSave}>
          保存配置
        </button>
      </main>

      {showStatus && (
        <div className="toast-success">
          <span>保存成功 🚀</span>
        </div>
      )}
    </div>
  );
}

export default App;
