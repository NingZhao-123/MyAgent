// message-actions.js

// 用于存储当前正在播报的语音实例及状态
let currentUtterance = null;
let isPaused = false;

// 等待DOM加载完成
document.addEventListener('DOMContentLoaded', function () {
    initMessageButtons();
    observeNewMessages();
});

// 初始化已存在的AI消息功能按钮
function initMessageButtons() {
    const aiMessages = document.querySelectorAll('#chat-content .flex.items-start.mb-4:has(> div.w-8.h-8.rounded-full)');
    aiMessages.forEach(message => {
        if (!message.querySelector('.message-actions')) {
            addActionButtons(message);
        }
    });
}

// 监听新AI消息添加（MutationObserver）
function observeNewMessages() {
    const chatContent = document.getElementById('chat-content');
    if (!chatContent) return;

    const observer = new MutationObserver(mutations => {
        mutations.forEach(mutation => {
            if (mutation.type === 'childList') {
                mutation.addedNodes.forEach(node => {
                    const isAiMessage = node.classList &&
                        node.classList.contains('flex') &&
                        node.classList.contains('items-start') &&
                        node.classList.contains('mb-4') &&
                        node.querySelector('div.w-8.h-8.rounded-full');

                    if (isAiMessage && !node.querySelector('.message-actions')) {
                        if (!node.querySelector('.animate-bounce')) {
                            setTimeout(() => addActionButtons(node), 100);
                        }
                    }
                });
            }
        });
    });

    observer.observe(chatContent, { childList: true, subtree: true });
}

// 为AI消息添加功能按钮（仅保留图标）
function addActionButtons(messageElement) {
    if (messageElement.querySelector('.message-actions')) return;

    // 精准获取AI回答内容：只取.markdown-content里的文本（排除按钮行）
    let messageContent = '';
    const contentContainer = messageElement.querySelector('.markdown-content');
    if (contentContainer) {
        messageContent = contentContainer.textContent.trim();
    }

    const messageId = 'msg_' + Date.now();
    messageElement.setAttribute('data-message-id', messageId);

    // 创建功能按钮容器（仅保留图标，去掉文字）
    const actionsContainer = document.createElement('div');
    actionsContainer.className = 'message-actions';
    actionsContainer.innerHTML = `
        <div class="flex space-x-4">
            <button class="voice-btn" title="语音播报">
                <i class="fa fa-volume-up"></i>
            </button>
            <button class="copy-btn" title="复制内容">
                <i class="fa fa-copy"></i>
            </button>
            <button class="regenerate-btn" title="重新生成">
                <i class="fa fa-refresh"></i>
            </button>
        </div>
        <div class="flex space-x-3">
            <button class="like-btn" title="点赞">
                <i class="fa fa-thumbs-o-up"></i>
            </button>
            <button class="dislike-btn" title="点踩">
                <i class="fa fa-thumbs-o-down"></i>
            </button>
            <button class="favorite-btn" title="收藏">
                <i class="fa fa-star-o"></i>
            </button>
        </div>
    `;

    // 将按钮添加到消息容器
    const messageWrapper = messageElement.querySelector('div:nth-child(2)') || messageElement;
    messageWrapper.appendChild(actionsContainer);

    // 绑定按钮事件（核心逻辑：语音播报、复制、重新生成等）
    bindButtonEvents(messageElement, messageContent, messageId);
}

// 绑定按钮事件（语音、复制、重新生成、点赞等）
function bindButtonEvents(messageElement, messageContent, messageId) {
    // 语音播报逻辑（支持暂停/继续，仅显示图标）
    const voiceBtn = messageElement.querySelector('.voice-btn');
    voiceBtn.addEventListener('click', () => {
        if (currentUtterance) {
            if (isPaused && currentUtterance.text === messageContent) {
                window.speechSynthesis.resume();
                isPaused = false;
                voiceBtn.title = '暂停';
                voiceBtn.querySelector('i').className = 'fa fa-pause';
            } else if (!isPaused && window.speechSynthesis.speaking) {
                window.speechSynthesis.pause();
                isPaused = true;
                voiceBtn.title = '继续';
                voiceBtn.querySelector('i').className = 'fa fa-play';
            } else {
                window.speechSynthesis.cancel();
                speakText(messageContent);
                voiceBtn.title = '暂停';
                voiceBtn.querySelector('i').className = 'fa fa-pause';
            }
        } else {
            speakText(messageContent);
            voiceBtn.title = '暂停';
            voiceBtn.querySelector('i').className = 'fa fa-pause';
        }
    });

    // 复制功能（只复制AI回答内容）
    messageElement.querySelector('.copy-btn').addEventListener('click', () => {
        let textToCopy = messageContent;
        const contentContainer = messageElement.querySelector('.markdown-content');
        if (contentContainer) {
            textToCopy = contentContainer.innerText.trim();
        }
        copyToClipboard(textToCopy);
    });

    // 重新生成回复
    messageElement.querySelector('.regenerate-btn').addEventListener('click', () => {
        showLoadingState();
        regenerateResponse(messageElement, messageContent);
    });

    // 点赞功能
    messageElement.querySelector('.like-btn').addEventListener('click', function () {
        toggleReaction(this, true, messageId);
    });

    // 点踩功能
    messageElement.querySelector('.dislike-btn').addEventListener('click', function () {
        toggleReaction(this, false, messageId);
    });

    // 收藏功能
    messageElement.querySelector('.favorite-btn').addEventListener('click', function () {
        toggleFavorite(this, messageElement, messageId);
    });

    // 恢复本地存储的状态（点赞、收藏）
    restoreSavedStates(messageElement, messageId);
}

// 语音播报核心逻辑
function speakText(text) {
    console.log('开始语音播报，内容：', text);
    if (!window.speechSynthesis) {
        showToast('浏览器不支持语音播报');
        return;
    }

    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) {
        window.speechSynthesis.onvoiceschanged = () => speakTextWithVoice(text);
    } else {
        speakTextWithVoice(text);
    }
}

function speakTextWithVoice(text) {
    currentUtterance = new SpeechSynthesisUtterance(text);
    currentUtterance.lang = 'zh-CN';

    // 尝试选择中文语音
    const chineseVoice = window.speechSynthesis.getVoices().find(voice =>
        voice.lang.includes('zh-CN') || voice.lang.includes('zh')
    );
    if (chineseVoice) {
        currentUtterance.voice = chineseVoice;
    }

    currentUtterance.rate = 0.9;
    window.speechSynthesis.speak(currentUtterance);
}

// 复制到剪贴板
function copyToClipboard(text) {
    const formattedText = text.replace(/\n\n+/g, '\n').trim();
    navigator.clipboard.writeText(formattedText).then(() => {
        showToast('内容已复制到剪贴板');
    }).catch(err => {
        console.error('复制失败:', err);
        showToast('复制失败，请手动复制');
    });
}

// 重新生成回复（调用后端接口）
function regenerateResponse(messageNode, originalText) {
    console.log('触发重新生成，原始内容：', originalText);
    if (!originalText.trim()) {
        showToast('重新生成失败：内容为空');
        hideLoadingState();
        return;
    }

    messageNode.style.opacity = 0.5;
    const sessionId = getCurrentSessionId();

    fetch('http://127.0.0.1:5000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            message: originalText,
            session_id: sessionId
        })
    })
        .then(res => {
            if (!res.ok) throw new Error(`HTTP错误：${res.status}`);
            return res.json();
        })
        .then(data => {
            messageNode.remove();
            renderNewAiMessage(data.reply);
            scrollToBottom();
        })
        .catch(err => {
            console.error('重新生成失败：', err);
            showToast('重新生成失败：' + err.message);
            messageNode.style.opacity = 1;
        })
        .finally(() => {
            hideLoadingState();
        });
}

// 渲染新AI消息（支持Markdown解析）
function renderNewAiMessage(text) {
    let cleanedText = text.replace(/\*\*\*/g, '');
    const markedText = marked.parse(cleanedText);

    const newMessage = `
        <div class="flex items-start mb-4">
            <div class="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center mr-3 flex-shrink-0">
                <i class="fa fa-leaf text-gray-600 text-xs"></i>
            </div>
            <div class="max-w-[80%] flex flex-col">
                <div class="bg-white p-4 rounded-lg rounded-tl-none shadow-sm border border-gray-100 markdown-content">
                    ${markedText}
                </div>
            </div>
        </div>
    `;

    const chatContent = document.getElementById('chat-content');
    if (chatContent) {
        chatContent.insertAdjacentHTML('beforeend', newMessage);
        const newMsgNode = chatContent.lastElementChild;
        addActionButtons(newMsgNode);
        scrollToBottom();
    }
}

// 切换点赞/点踩状态
function toggleReaction(button, isLike, messageId) {
    const reactions = button.parentElement.querySelectorAll('.like-btn, .dislike-btn');
    reactions.forEach(btn => {
        btn.classList.remove('liked', 'disliked');
        btn.querySelector('i').className = btn === button ?
            (isLike ? 'fa fa-thumbs-up' : 'fa fa-thumbs-down') :
            (isLike ? 'fa fa-thumbs-o-up' : 'fa fa-thumbs-o-down');
    });

    button.classList.add(isLike ? 'liked' : 'disliked');
    saveReactionState(messageId, isLike ? 'like' : 'dislike');
}

// 切换收藏状态
function toggleFavorite(button, messageElement, messageId) {
    if (button.classList.contains('favorited')) {
        button.classList.remove('favorited');
        button.querySelector('i').className = 'fa fa-star-o';
        const content = messageElement.querySelector('.markdown-content').textContent.trim();
        removeFromFavorites(content);
    } else {
        button.classList.add('favorited');
        button.querySelector('i').className = 'fa fa-star';
        const content = messageElement.querySelector('.markdown-content').textContent.trim();
        addToFavorites(content);
    }
}

// 本地存储操作（点赞、收藏）
function saveReactionState(messageId, reaction) {
    let reactions = JSON.parse(localStorage.getItem('messageReactions') || '{}');
    reactions[messageId] = reaction;
    localStorage.setItem('messageReactions', JSON.stringify(reactions));
}

function addToFavorites(content) {
    const item = {
        id: 'fav_' + Date.now(),
        content: content,
        timestamp: new Date().toISOString()
    };
    let favorites = JSON.parse(localStorage.getItem('messageFavorites') || '[]');
    favorites.push(item);
    localStorage.setItem('messageFavorites', JSON.stringify(favorites));
    showToast('已收藏');
}

function removeFromFavorites(content) {
    let favorites = JSON.parse(localStorage.getItem('messageFavorites') || '[]');
    favorites = favorites.filter(item => item.content === content);
    localStorage.setItem('messageFavorites', JSON.stringify(favorites));
}

// 恢复本地存储的状态（点赞、收藏）
function restoreSavedStates(messageElement, messageId) {
    // 恢复点赞/点踩
    const reactions = JSON.parse(localStorage.getItem('messageReactions') || '{}');
    const reaction = reactions[messageId];
    if (reaction) {
        const likeBtn = messageElement.querySelector('.like-btn');
        const dislikeBtn = messageElement.querySelector('.dislike-btn');
        if (reaction === 'like') {
            likeBtn.classList.add('liked');
            likeBtn.querySelector('i').className = 'fa fa-thumbs-up';
        } else {
            dislikeBtn.classList.add('disliked');
            dislikeBtn.querySelector('i').className = 'fa fa-thumbs-down';
        }
    }

    // 恢复收藏
    const favorites = JSON.parse(localStorage.getItem('messageFavorites') || '[]');
    const content = messageElement.querySelector('.markdown-content').textContent.trim();
    const isFavorited = favorites.some(item => item.content === content);
    if (isFavorited) {
        const favoriteBtn = messageElement.querySelector('.favorite-btn');
        favoriteBtn.classList.add('favorited');
        favoriteBtn.querySelector('i').className = 'fa fa-star';
    }
}

// 提示消息（Toast）
function showToast(message) {
    let toast = document.querySelector('.custom-toast');
    if (toast) toast.remove();

    toast = document.createElement('div');
    toast.className = 'custom-toast';
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

// 加载状态与滚动
function showLoadingState() {
    const chatContent = document.getElementById('chat-content');
    hideLoadingState();

    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'flex items-start mb-4 loading-indicator';
    loadingDiv.innerHTML = `
        <div class="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center mr-3 flex-shrink-0">
            <i class="fa fa-leaf text-gray-600 text-xs"></i>
        </div>
        <div class="max-w-[80%] bg-white p-4 rounded-lg rounded-tl-none shadow-sm border border-gray-100">
            <div class="flex space-x-2">
                <div class="w-2 h-2 rounded-full bg-gray-400 animate-bounce"></div>
                <div class="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style="animation-delay: 0.2s"></div>
                <div class="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style="animation-delay: 0.4s"></div>
            </div>
        </div>
    `;
    chatContent.appendChild(loadingDiv);
    scrollToBottom();
}

function hideLoadingState() {
    const loadingDiv = document.querySelector('.loading-indicator');
    if (loadingDiv) loadingDiv.remove();
}

function scrollToBottom() {
    const chatContent = document.getElementById('chat-content');
    chatContent.scrollTop = chatContent.scrollHeight;
}

// 获取当前会话ID
function getCurrentSessionId() {
    if (window.chatState && window.chatState.currentSessionId) {
        return window.chatState.currentSessionId;
    }

    const activeChatItem = document.querySelector('[data-session-id].sidebar-active');
    return activeChatItem ? activeChatItem.getAttribute('data-session-id') : 'default-session';
};