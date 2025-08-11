chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'captureVisible') {
    handleCaptureVisible(sender.tab.id)
      .then(dataUrl => {
        sendResponse({ dataUrl: dataUrl });
      })
      .catch(error => {
        console.error('截图失败:', error);
        sendResponse({ error: error.message });
      });
    
    return true;
  }
});

async function handleCaptureVisible(tabId) {
  try {
    const dataUrl = await chrome.tabs.captureVisibleTab(null, {
      format: 'png',
      quality: 100
    });
    
    if (!dataUrl) {
      throw new Error('截图数据为空');
    }
    
    return dataUrl;
  } catch (error) {
    throw new Error(`截图失败: ${error.message}`);
  }
}

chrome.action.onClicked.addListener(async (tab) => {
  try {
    if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
      return;
    }

    await chrome.tabs.sendMessage(tab.id, {
      action: 'startSelection'
    });
  } catch (error) {
    console.error('发送消息失败:', error);
  }
});

chrome.runtime.onInstalled.addListener(() => {
  console.log('长图截取工具已安装');
});