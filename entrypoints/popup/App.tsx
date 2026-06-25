import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [jellyfinUrl, setJellyfinUrl] = useState('');
  const [embyUrl, setEmbyUrl] = useState('');
  const [activeServer, setActiveServer] = useState('jellyfin'); // 'jellyfin' | 'emby'
  const [playerScheme, setPlayerScheme] = useState('iina://weblink?url=');
  const [isEnabled, setIsEnabled] = useState(true);
  const [showStatus, setShowStatus] = useState(false);

  // 1. 初始化时从 chrome.storage.local 加载配置
  useEffect(() => {
    chrome.storage.local.get(['jellyfinUrl', 'embyUrl', 'activeServer', 'playerScheme', 'isEnabled'], (res: any) => {
      if (res.jellyfinUrl !== undefined) setJellyfinUrl(res.jellyfinUrl);
      if (res.embyUrl !== undefined) setEmbyUrl(res.embyUrl);
      if (res.activeServer !== undefined) {
        setActiveServer(res.activeServer);
      } else {
        // 默认激活有值的那个服务器
        if (res.embyUrl && !res.jellyfinUrl) {
          setActiveServer('emby');
        } else {
          setActiveServer('jellyfin');
        }
      }
      if (res.playerScheme !== undefined) setPlayerScheme(res.playerScheme);
      if (res.isEnabled !== undefined) setIsEnabled(res.isEnabled);
    });
  }, []);

  // 2. 保存配置到 chrome.storage.local
  const handleSave = () => {
    const cleanedJellyfin = jellyfinUrl.trim().replace(/\/$/, '');
    const cleanedEmby = embyUrl.trim().replace(/\/$/, '');
    
    chrome.storage.local.set({
      jellyfinUrl: cleanedJellyfin,
      embyUrl: cleanedEmby,
      activeServer: activeServer,
      playerScheme: playerScheme.trim(),
      isEnabled: isEnabled
    }, () => {
      console.log('PlayLink config saved:', { 
        jellyfinUrl: cleanedJellyfin,
        embyUrl: cleanedEmby,
        activeServer,
        playerScheme,
        isEnabled 
      });
      setJellyfinUrl(cleanedJellyfin);
      setEmbyUrl(cleanedEmby);
      setShowStatus(true);
      setTimeout(() => {
        setShowStatus(false);
      }, 1500);
    });
  };

  return (
    <div className="popup-container">
      <header className="popup-header">
        <span className="header-icon">🎬</span>
        <h2>PlayLink 配置</h2>
      </header>

      <main className="popup-main">
        <div className="form-group flex-col gap-3">
          <label>服务器地址配置 (单选切换激活)</label>
          
          {/* Jellyfin 服务器行 */}
          <div className={`server-row ${activeServer === 'jellyfin' ? 'active' : ''}`} onClick={() => setActiveServer('jellyfin')}>
            <div className="server-radio-container">
              <input
                type="radio"
                id="radio-jellyfin"
                name="activeServer"
                value="jellyfin"
                checked={activeServer === 'jellyfin'}
                onChange={() => setActiveServer('jellyfin')}
                className="server-radio"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
            <div className="server-input-group" onClick={(e) => e.stopPropagation()}>
              <label htmlFor="radio-jellyfin">Jellyfin 地址</label>
              <input
                type="text"
                placeholder="例如: http://192.168.2.61:8096"
                value={jellyfinUrl}
                onChange={(e) => setJellyfinUrl(e.target.value)}
              />
            </div>
          </div>

          {/* Emby 服务器行 */}
          <div className={`server-row ${activeServer === 'emby' ? 'active' : ''}`} onClick={() => setActiveServer('emby')}>
            <div className="server-radio-container">
              <input
                type="radio"
                id="radio-emby"
                name="activeServer"
                value="emby"
                checked={activeServer === 'emby'}
                onChange={() => setActiveServer('emby')}
                className="server-radio"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
            <div className="server-input-group" onClick={(e) => e.stopPropagation()}>
              <label htmlFor="radio-emby">Emby 地址</label>
              <input
                type="text"
                placeholder="例如: http://192.168.2.61:8097"
                value={embyUrl}
                onChange={(e) => setEmbyUrl(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="player-select">调用播放器</label>
          <div className="select-wrapper">
            <select
              id="player-select"
              value={playerScheme}
              onChange={(e) => setPlayerScheme(e.target.value)}
            >
              <option value="iina://weblink?url=">IINA (macOS 推荐)</option>
              <option value="potplayer://">PotPlayer (Windows)</option>
            </select>
          </div>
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
