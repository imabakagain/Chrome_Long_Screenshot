document.addEventListener('DOMContentLoaded', function() {
  const startSelectionBtn = document.getElementById('startSelection');
  
  startSelectionBtn.addEventListener('click', async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab) {
        throw new Error('无法获取当前标签页');
      }

      await chrome.tabs.sendMessage(tab.id, {
        action: 'startSelection'
      });

      window.close();
      
    } catch (error) {
      console.error('启动选择器失败:', error);
      
      if (error.message.includes('Could not establish connection')) {
        alert('请刷新页面后重试');
      } else {
        alert('启动失败: ' + error.message);
      }
    }
  });

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const currentTab = tabs[0];
    if (currentTab && (currentTab.url.startsWith('chrome://') || currentTab.url.startsWith('chrome-extension://'))) {
      startSelectionBtn.disabled = true;
      startSelectionBtn.textContent = '此页面不支持截图';
      
      const tip = document.createElement('div');
      tip.className = 'tip';
      tip.innerHTML = `
        <span class="tip-icon">⚠️</span>
        <span class="tip-text">Chrome系统页面不支持截图功能</span>
      `;
      document.querySelector('.tips-section').appendChild(tip);
    }
  });
});