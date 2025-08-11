class LongScreenshot {
  constructor() {
    this.isSelecting = false;
    this.selection = null;
    this.overlay = null;
    this.selectionBox = null;
    this.controls = null;
    this.progress = null;
    this.startX = 0;
    this.startY = 0;
    this.isCapturing = false;
    this.isInitialized = false;
    this.messageListener = null;
    this.cancelCapture = false;
    this.keyListener = null;
    
    this.init();
  }

  init() {
    if (this.isInitialized) return;
    
    this.createOverlay();
    this.createControls();
    this.createProgress();
    this.bindEvents();
    this.isInitialized = true;
  }

  createOverlay() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'screenshot-overlay';
    // 设置overlay覆盖整个文档
    this.overlay.style.width = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) + 'px';
    this.overlay.style.height = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) + 'px';
    document.body.appendChild(this.overlay);

    this.selectionBox = document.createElement('div');
    this.selectionBox.className = 'screenshot-selection';
    
    const topHandle = document.createElement('div');
    topHandle.className = 'screenshot-handle top';
    const bottomHandle = document.createElement('div');
    bottomHandle.className = 'screenshot-handle bottom';
    
    this.selectionBox.appendChild(topHandle);
    this.selectionBox.appendChild(bottomHandle);
    
    this.overlay.appendChild(this.selectionBox);
  }

  createControls() {
    this.controls = document.createElement('div');
    this.controls.className = 'screenshot-controls';
    this.controls.innerHTML = `
      <button class="capture-btn">开始截图</button>
      <button class="cancel-btn">取消</button>
    `;
    document.body.appendChild(this.controls);
  }

  createProgress() {
    this.progress = document.createElement('div');
    this.progress.className = 'screenshot-progress';
    this.progress.innerHTML = `
      <div>正在截取长图...</div>
      <div class="progress-bar">
        <div class="progress-fill"></div>
      </div>
      <div class="progress-text">0%</div>
    `;
    document.body.appendChild(this.progress);
  }

  bindEvents() {
    this.overlay.addEventListener('mousedown', this.onMouseDown.bind(this));
    this.overlay.addEventListener('mousemove', this.onMouseMove.bind(this));
    this.overlay.addEventListener('mouseup', this.onMouseUp.bind(this));

    const captureBtn = this.controls.querySelector('.capture-btn');
    const cancelBtn = this.controls.querySelector('.cancel-btn');
    
    captureBtn.addEventListener('click', this.startCapture.bind(this));
    cancelBtn.addEventListener('click', this.cancel.bind(this));

    const handles = this.selectionBox.querySelectorAll('.screenshot-handle');
    handles.forEach(handle => {
      handle.addEventListener('mousedown', this.onHandleMouseDown.bind(this));
    });

    if (!this.messageListener) {
      this.messageListener = this.handleMessage.bind(this);
      chrome.runtime.onMessage.addListener(this.messageListener);
    }

    // 添加ESC键监听
    this.keyListener = this.handleKeyPress.bind(this);
    document.addEventListener('keydown', this.keyListener);
  }

  handleMessage(message, sender, sendResponse) {
    if (message.action === 'startSelection') {
      this.showOverlay();
    }
  }

  handleKeyPress(e) {
    // ESC键取消截图
    if (e.key === 'Escape') {
      if (this.isCapturing) {
        this.cancel();
      } else if (this.overlay.style.display === 'block') {
        this.hideOverlay();
      }
    }
  }

  showOverlay() {
    // 重新计算文档尺寸，确保覆盖整个页面
    this.overlay.style.width = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) + 'px';
    this.overlay.style.height = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) + 'px';
    this.overlay.style.display = 'block';
    document.body.style.overflow = 'hidden';
  }

  hideOverlay() {
    this.overlay.style.display = 'none';
    this.controls.style.display = 'none';
    document.body.style.overflow = '';
    this.selection = null;
  }

  onMouseDown(e) {
    if (this.isCapturing) return;
    
    this.isSelecting = true;
    this.startX = e.pageX;
    this.startY = e.pageY;

    this.selectionBox.style.left = e.pageX + 'px';
    this.selectionBox.style.top = e.pageY + 'px';
    this.selectionBox.style.width = '0px';
    this.selectionBox.style.height = '0px';
    this.selectionBox.style.display = 'block';
  }

  onMouseMove(e) {
    if (!this.isSelecting || this.isCapturing) return;

    const width = Math.abs(e.pageX - this.startX);
    const height = Math.abs(e.pageY - this.startY);
    const left = Math.min(e.pageX, this.startX);
    const top = Math.min(e.pageY, this.startY);

    this.selectionBox.style.left = left + 'px';
    this.selectionBox.style.top = top + 'px';
    this.selectionBox.style.width = width + 'px';
    this.selectionBox.style.height = height + 'px';
  }

  onMouseUp(e) {
    if (!this.isSelecting || this.isCapturing) return;

    this.isSelecting = false;
    
    const width = parseInt(this.selectionBox.style.width);
    const height = parseInt(this.selectionBox.style.height);
    
    if (width > 10 && height > 10) {
      // 边界检查和调整
      const maxWidth = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
      const maxHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
      
      let left = Math.max(0, parseInt(this.selectionBox.style.left));
      let top = Math.max(0, parseInt(this.selectionBox.style.top));
      let finalWidth = Math.min(width, maxWidth - left);
      let finalHeight = Math.min(height, maxHeight - top);
      
      // 确保选区在有效范围内
      if (left + finalWidth > maxWidth) {
        finalWidth = maxWidth - left;
      }
      if (top + finalHeight > maxHeight) {
        finalHeight = maxHeight - top;
      }
      
      // 最小尺寸检查
      if (finalWidth < 10 || finalHeight < 10) {
        this.selectionBox.style.display = 'none';
        return;
      }
      
      this.selection = { left, top, width: finalWidth, height: finalHeight };
      this.controls.style.display = 'block';
    } else {
      this.selectionBox.style.display = 'none';
    }
  }

  onHandleMouseDown(e) {
    e.stopPropagation();
    
    const handle = e.target;
    const isTop = handle.classList.contains('top');
    let startY = e.pageY;
    let originalTop = parseInt(this.selectionBox.style.top);
    let originalHeight = parseInt(this.selectionBox.style.height);

    const onMouseMove = (moveE) => {
      const deltaY = moveE.pageY - startY;
      
      if (isTop) {
        const newTop = originalTop + deltaY;
        const newHeight = originalHeight - deltaY;
        if (newHeight > 10) {
          this.selectionBox.style.top = newTop + 'px';
          this.selectionBox.style.height = newHeight + 'px';
        }
      } else {
        const newHeight = originalHeight + deltaY;
        if (newHeight > 10) {
          this.selectionBox.style.height = newHeight + 'px';
        }
      }
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      
      const left = parseInt(this.selectionBox.style.left);
      const top = parseInt(this.selectionBox.style.top);
      const width = parseInt(this.selectionBox.style.width);
      const height = parseInt(this.selectionBox.style.height);
      
      this.selection = { left, top, width, height };
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }

  async startCapture() {
    if (!this.selection || this.isCapturing) return;

    this.isCapturing = true;
    this.cancelCapture = false;
    this.controls.style.display = 'none';
    this.overlay.style.display = 'none';

    try {
      await this.captureScrollingArea();
    } catch (error) {
      console.error('截图失败:', error);
      // 延迟显示错误提示，确保截图完全结束后再显示
      setTimeout(() => {
        if (!this.cancelCapture) {
          this.showNotification('截图失败: ' + error.message, 'error');
        }
      }, 500);
    } finally {
      this.isCapturing = false;
      this.cancelCapture = false;
      this.hideOverlay();
    }
  }

  async captureScrollingArea() {
    const selection = this.selection;
    const viewportHeight = window.innerHeight;
    
    // 检测设备像素比，解决高DPI显示器截图尺寸问题
    const dpr = window.devicePixelRatio || 1;
    console.log(`设备像素比: ${dpr}`);
    console.log(`逻辑选区: ${selection.width}×${selection.height}, 位置: (${selection.left}, ${selection.top})`);
    
    // 将逻辑像素转换为物理像素
    const physicalSelection = {
      left: Math.round(selection.left * dpr),
      top: Math.round(selection.top * dpr), 
      width: Math.round(selection.width * dpr),
      height: Math.round(selection.height * dpr)
    };
    
    console.log(`物理选区: ${physicalSelection.width}×${physicalSelection.height}, 位置: (${physicalSelection.left}, ${physicalSelection.top})`);
    
    const originalScrollTop = window.scrollY;
    const screenshots = [];
    
    // 计算需要截取的区域范围 (使用逻辑像素进行滚动控制)
    const selectionTop = selection.top;
    const selectionBottom = selection.top + selection.height;
    
    // 不再使用固定步长，而是根据实际可见区域动态计算
    let currentY = 0; // 在最终图片中的Y位置
    let captureTop = selectionTop; // 当前需要截取的顶部位置
    
    while (captureTop < selectionBottom && !this.cancelCapture) {
      // 滚动到能看到当前截取区域的位置
      const scrollTarget = Math.max(0, captureTop - 50);
      window.scrollTo(0, scrollTarget);
      await this.wait(200);
      
      try {
        const screenshot = await this.captureVisible();
        
        // 计算当前截图中选区的准确位置 (逻辑像素)
        const logicalCropStartY = Math.max(0, captureTop - scrollTarget);
        const logicalCropEndY = Math.min(viewportHeight, selectionBottom - scrollTarget);
        const logicalSegmentHeight = Math.min(
          logicalCropEndY - logicalCropStartY,
          selectionBottom - captureTop
        );
        
        // 转换为物理像素坐标进行裁剪
        const physicalCropStartY = Math.round(logicalCropStartY * dpr);
        const physicalSegmentHeight = Math.round(logicalSegmentHeight * dpr);
        
        console.log(`截取段 ${screenshots.length + 1}:`);
        console.log(`  滚动位置: ${scrollTarget} (逻辑像素)`);
        console.log(`  逻辑裁剪: Y=${logicalCropStartY}, 高度=${logicalSegmentHeight}`);
        console.log(`  物理裁剪: Y=${physicalCropStartY}, 高度=${physicalSegmentHeight}`);
        
        if (logicalSegmentHeight <= 0 || physicalSegmentHeight <= 0) {
          console.warn('当前段高度无效，结束截取');
          break;
        }
        
        screenshots.push({
          image: screenshot,
          finalY: currentY, // 在最终物理图片中的Y位置
          cropArea: {
            x: physicalSelection.left,    // 物理像素X坐标
            y: physicalCropStartY,        // 物理像素Y坐标
            width: physicalSelection.width,   // 物理像素宽度
            height: physicalSegmentHeight     // 物理像素高度
          }
        });
        
        // 更新下次截取的位置 (使用逻辑像素)
        captureTop += logicalSegmentHeight;
        currentY += physicalSegmentHeight; // 物理像素累积
        
      } catch (error) {
        throw new Error('截图失败: ' + error.message);
      }
    }

    window.scrollTo(0, originalScrollTop);
    
    if (!this.cancelCapture && screenshots.length > 0) {
      // 使用物理像素尺寸创建最终图片
      const finalImage = await this.stitchImages(screenshots, physicalSelection.width, physicalSelection.height);
      this.downloadImage(finalImage);
    }
  }

  captureVisible() {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({
        action: 'captureVisible'
      }, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else if (response && response.dataUrl) {
          resolve(response.dataUrl);
        } else {
          reject(new Error('截图响应无效'));
        }
      });
    });
  }

  async stitchImages(screenshots, finalWidth, finalHeight) {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      canvas.width = finalWidth;   // 物理像素宽度
      canvas.height = finalHeight; // 物理像素高度
      const ctx = canvas.getContext('2d');
      
      console.log(`创建Canvas: ${finalWidth}×${finalHeight} (物理像素)`);

      let loadedCount = 0;
      let errorCount = 0;
      const images = [];
      const timeout = setTimeout(() => {
        reject(new Error('图像加载超时'));
      }, 30000);

      const checkComplete = () => {
        if (loadedCount + errorCount === screenshots.length) {
          clearTimeout(timeout);
          if (errorCount > 0 && loadedCount === 0) {
            reject(new Error(`所有图像加载失败 (${errorCount}/${screenshots.length})`));
            return;
          }
          
          try {
            images.forEach((img, i) => {
              if (img) {
                const screenshot = screenshots[i];
                const { cropArea, finalY } = screenshot;
                
                console.log(`拼接图片 ${i + 1}: 从(${cropArea.x}, ${cropArea.y}) 尺寸${cropArea.width}×${cropArea.height} 到(0, ${finalY})`);
                
                // 使用物理像素坐标进行精确拼接
                ctx.drawImage(
                  img,
                  cropArea.x, cropArea.y, cropArea.width, cropArea.height,  // 源区域 (物理像素)
                  0, finalY, cropArea.width, cropArea.height                // 目标区域 (物理像素)
                );
              }
            });
            
            const result = canvas.toDataURL('image/png');
            
            console.log(`最终图片生成完成: ${canvas.width}×${canvas.height} 像素`);
            
            // 清理内存
            canvas.width = 0;
            canvas.height = 0;
            images.forEach(img => {
              if (img) {
                img.src = '';
              }
            });
            
            resolve(result);
          } catch (error) {
            reject(new Error('图像拼接失败: ' + error.message));
          }
        }
      };

      screenshots.forEach((screenshot, index) => {
        const img = new Image();
        
        img.onload = () => {
          images[index] = img;
          loadedCount++;
          checkComplete();
        };
        
        img.onerror = () => {
          console.error(`图像 ${index} 加载失败:`, screenshot.image);
          images[index] = null;
          errorCount++;
          checkComplete();
        };
        
        img.src = screenshot.image;
      });

      if (screenshots.length === 0) {
        clearTimeout(timeout);
        reject(new Error('没有图像需要拼接'));
      }
    });
  }

  downloadImage(dataUrl) {
    const link = document.createElement('a');
    const now = new Date();
    const timestamp = now.getFullYear().toString() +
      (now.getMonth() + 1).toString().padStart(2, '0') +
      now.getDate().toString().padStart(2, '0') + '_' +
      now.getHours().toString().padStart(2, '0') +
      now.getMinutes().toString().padStart(2, '0') +
      now.getSeconds().toString().padStart(2, '0') + '_' +
      now.getMilliseconds().toString().padStart(3, '0');
    
    link.download = `long-screenshot-${timestamp}.png`;
    link.href = dataUrl;
    link.click();
    
    // 清理链接
    setTimeout(() => {
      if (link.parentNode) {
        link.parentNode.removeChild(link);
      }
    }, 100);
  }

  updateProgress(percent) {
    const fill = this.progress.querySelector('.progress-fill');
    const text = this.progress.querySelector('.progress-text');
    fill.style.width = percent + '%';
    text.textContent = Math.round(percent) + '%';
  }

  wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      padding: 12px 20px;
      border-radius: 5px;
      color: white;
      font-size: 14px;
      z-index: 10003;
      box-shadow: 0 2px 10px rgba(0,0,0,0.2);
      background: ${type === 'error' ? '#f44336' : type === 'success' ? '#4CAF50' : '#2196F3'};
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 3000);
  }


  cancel() {
    if (this.isCapturing) {
      this.cancelCapture = true;
      // 延迟显示取消提示，确保当前截图完成后再显示
      setTimeout(() => {
        this.showNotification('截图已取消 (ESC键)', 'info');
      }, 500);
    } else {
      this.hideOverlay();
    }
  }
}

// 防止重复实例化
if (!window.longScreenshotInstance) {
  window.longScreenshotInstance = new LongScreenshot();
}