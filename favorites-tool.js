// favorites-tool.js

// 全局暴露收藏函数
window.addToFavorites = function (content) {
  const messageId = 'fav_' + Date.now();
  const item = {
    id: messageId,
    content: content,
    timestamp: new Date().toISOString()
  };

  // 读取已有收藏
  let favorites = JSON.parse(localStorage.getItem('messageFavorites') || '[]');
  
  // 检查重复（可选，根据需求决定是否去重）
  const isDuplicate = favorites.some(fav => fav.content === content);
  if (isDuplicate) {
    showToast('该内容已收藏');
    return;
  }

  favorites.push(item);
  localStorage.setItem('messageFavorites', JSON.stringify(favorites));
  showToast('收藏成功');
};

// 简化版收藏页面渲染
function renderSimplifiedFavorites() {
  const favoritesList = document.getElementById('favorites-list');
  if (!favoritesList) return;

  const favorites = JSON.parse(localStorage.getItem('messageFavorites') || '[]');

  if (favorites.length === 0) {
    favoritesList.innerHTML = `
      <div class="empty-tip">
        <p>你还没有收藏任何内容</p>
        <p class="text-sm mt-2">在聊天窗口点击「收藏」即可保存</p>
      </div>
    `;
    return;
  }

  // 按时间倒序排序
  favorites.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  // 渲染每个收藏项
  favorites.forEach(item => {
    const card = createSimplifiedCard(item);
    favoritesList.appendChild(card);
  });
}

// 创建简化版收藏卡片
function createSimplifiedCard(item) {
  const card = document.createElement('div');
  card.className = 'favorite-item';
  card.innerHTML = `
    <p>${item.content}</p>
    <div class="meta">
      <span>收藏于 ${new Date(item.timestamp).toLocaleDateString()}</span>
      <div class="btn-group">
        <button onclick="copyFavorite('${item.content}')">
          <i class="fa fa-copy"></i> 复制
        </button>
        <button class="delete-btn" onclick="deleteFavorite('${item.id}')">
          <i class="fa fa-trash"></i> 删除
        </button>
      </div>
    </div>
  `;
  return card;
}

// 删除收藏项
function deleteFavorite(messageId) {
  let favorites = JSON.parse(localStorage.getItem('messageFavorites') || '[]');
  favorites = favorites.filter(item => item.id !== messageId);
  localStorage.setItem('messageFavorites', JSON.stringify(favorites));
  showToast('已取消收藏');
  renderSimplifiedFavorites(); // 刷新列表
}

// 复制内容
function copyFavorite(content) {
  navigator.clipboard.writeText(content).then(() => {
    showToast('内容已复制');
  }).catch(err => {
    console.error('复制失败:', err);
    showToast('复制失败，请手动复制');
  });
}

// 提示消息
function showToast(message) {
  const toast = document.createElement('div');
  toast.style.position = 'fixed';
  toast.style.top = '20px';
  toast.style.right = '20px';
  toast.style.padding = '8px 16px';
  toast.style.background = 'rgba(0,0,0,0.8)';
  toast.style.color = '#fff';
  toast.style.borderRadius = '4px';
  toast.style.zIndex = '9999';
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}