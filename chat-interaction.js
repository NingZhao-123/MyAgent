// chat-interaction.js - 中医养生助手前端交互逻辑
// 整合版：修复历史对话内容加载问题，确保完整显示
// 全局状态管理
const chatState = {
    currentSessionId: null,
    currentChatTitle: '新对话',
    isLoading: false,
    contextMenuChatId: null,
    currentLanguage: 'zh' // 默认中文
};

// 多语言文本映射
const langText = {
    zh: {
        placeholder: "请输入您的问题...",
        emptyState: "开始您的中医养生咨询吧",
        emptyStateSub: "可以询问体质调理、饮食建议等问题",
        quickQuestion1: "湿热体质如何调理",
        quickQuestion2: "夏季养生要点",
        quickQuestion3: "失眠的食疗方法",
        loginAlert: "请先登录后再发送消息",
        sessionInitAlert: "会话初始化中，请稍后再试",
        historyEmpty: "该对话暂无历史消息",
        historyEmptySub: "可以开始发送新的咨询内容",
        renamePrompt: "请输入新的对话名称"
    },
    en: {
        placeholder: "Please enter your question...",
        emptyState: "Start your TCM health consultation",
        emptyStateSub: "You can ask about constitution regulation, diet advice, etc.",
        quickQuestion1: "How to regulate damp-heat constitution",
        quickQuestion2: "Key points for summer health preservation",
        quickQuestion3: "Dietary remedies for insomnia",
        loginAlert: "Please log in before sending messages",
        sessionInitAlert: "Session is initializing, please try again later",
        historyEmpty: "No history messages in this conversation",
        historyEmptySub: "You can start sending new consultation content",
        renamePrompt: "Please enter the new chat name"
    },
    es: {
        placeholder: "Por favor, ingrese su pregunta...",
        emptyState: "Comience su consulta de salud TCM",
        emptyStateSub: "Puede preguntar sobre regulación de la constitución, consejos dietéticos, etc.",
        quickQuestion1: "Cómo regular la constitución húmedo-caliente",
        quickQuestion2: "Puntos clave para la preservación de la salud en verano",
        quickQuestion3: "Remedios dietéticos para el insomnio",
        loginAlert: "Por favor, inicie sesión antes de enviar mensajes",
        sessionInitAlert: "La sesión se está inicializando, inténtelo de nuevo más tarde",
        historyEmpty: "No hay mensajes históricos en esta conversación",
        historyEmptySub: "Puede comenzar a enviar nuevo contenido de consulta",
        renamePrompt: "Por favor, ingrese el nuevo nombre del chat"
    },
    fr: {
        placeholder: "Veuillez entrer votre question...",
        emptyState: "Commencez votre consultation de santé TCM",
        emptyStateSub: "Vous pouvez demander des informations sur la régulation de la constitution, les conseils diététiques, etc.",
        quickQuestion1: "Comment réguler une constitution humide-chaleureuse",
        quickQuestion2: "Points clés pour la préservation de la santé en été",
        quickQuestion3: "Remèdes diététiques pour l'insomnie",
        loginAlert: "Veuillez vous connecter avant d'envoyer des messages",
        sessionInitAlert: "La session est en cours d'initialisation, veuillez réessayer plus tard",
        historyEmpty: "Aucun message historique dans cette conversation",
        historyEmptySub: "Vous pouvez commencer à envoyer de nouveaux contenus de consultation",
        renamePrompt: "Veuillez entrer le nouveau nom du chat"
    },
    ar: {
        placeholder: "يرجى إدخال سؤالك...",
        emptyState: "ابدا استشاراتك الصحية بالطب الصيني التقليدي",
        emptyStateSub: "يمكنك السؤال عن تنظيم البنية الجسدية، النصائح الغذائية، إلخ",
        quickQuestion1: "كيفية تنظيم البنية الجسدية الرطبة-الحرارية",
        quickQuestion2: "النقاط الرئيسية للحفاظ على الصحة في الصيف",
        quickQuestion3: "الأدوية الغذائية للإرق",
        loginAlert: "يرجى تسجيل الدخول قبل إرسال الرسائل",
        sessionInitAlert: "جارٍ تهيئة الجلسة، يرجى المحاولة مرة أخرى لاحقًا",
        historyEmpty: "لا توجد رسائل سابقة في هذه المحادثة",
        historyEmptySub: "يمكنك البدء بإرسال محتوى استشاري جديد",
        renamePrompt: "يرجى إدخال اسم المحادثة الجديد"
    }
};

// 多语言推荐问题标记映射
const questionMarkers = {
    zh: { start: '### 推荐问题 ###', end: '### 结束 ###' },
    en: { start: '### Recommended Questions ###', end: '### End ###' },
    es: { start: '### Preguntas Recomendadas ###', end: '### Fin ###' },
    fr: { start: '### Questions Recommandées ###', end: '### Fin ###' },
    ar: { start: '### الأسئلة المقترحة ###', end: '### النهاية ###' }
};

// DOM元素缓存
const domElements = {
    chatContent: null,
    messageInput: null,
    sendBtn: null,
    newChatBtn: null,
    chatTitle: null,
    chatList: null,
    searchInput: null,
    emptyStateText: null,
    emptyStateSubtext: null,
    quickQuestion1: null,
    quickQuestion2: null,
    quickQuestion3: null
};

// 初始化函数
function initChatInteraction() {
    cacheDomElements();
    if (!validateDomElements()) {
        console.error('关键DOM元素缺失，聊天功能初始化失败');
        return;
    }
    bindEventListeners();
    initChatList();
    loadChatSessions();
    
    const userSessionId = localStorage.getItem('user_session_id');
    if (userSessionId && !chatState.currentSessionId) {
        handleNewChat();
    }
    
    document.getElementById('delete-chat-btn')?.addEventListener('click', () => {
        if (chatState.contextMenuChatId) {
            deleteChatSession(chatState.contextMenuChatId);
        }
    });
    
    document.getElementById('rename-chat-btn')?.addEventListener('click', () => {
        if (chatState.contextMenuChatId) {
            const newTitle = prompt(getLangText('renamePrompt'));
            if (newTitle && newTitle.trim()) {
                renameChatSession(chatState.contextMenuChatId, newTitle.trim());
            }
        }
    });

    // 加载保存的语言设置
    const savedLang = localStorage.getItem('selectedLanguage') || 'zh';
    setLanguage(savedLang);
}

// 获取当前语言对应的文本
function getLangText(key) {
    return langText[chatState.currentLanguage][key] || langText['zh'][key];
}

// 设置语言
function setLanguage(lang) {
    chatState.currentLanguage = lang;
    localStorage.setItem('selectedLanguage', lang);
    
    // 更新UI文本
    if (domElements.messageInput) {
        domElements.messageInput.placeholder = getLangText('placeholder');
    }
    
    if (domElements.emptyStateText) {
        domElements.emptyStateText.textContent = getLangText('emptyState');
    }
    
    if (domElements.emptyStateSubtext) {
        domElements.emptyStateSubtext.textContent = getLangText('emptyStateSub');
    }
    
    if (domElements.quickQuestion1) {
        domElements.quickQuestion1.textContent = getLangText('quickQuestion1');
    }
    
    if (domElements.quickQuestion2) {
        domElements.quickQuestion2.textContent = getLangText('quickQuestion2');
    }
    
    if (domElements.quickQuestion3) {
        domElements.quickQuestion3.textContent = getLangText('quickQuestion3');
    }
    
    // 更新语言选择菜单的选中状态
    document.querySelectorAll('.language-option').forEach(option => {
        if (option.getAttribute('data-lang') === lang) {
            option.classList.add('active');
        } else {
            option.classList.remove('active');
        }
    });
}

// 缓存DOM元素
function cacheDomElements() {
    domElements.chatContent = document.getElementById('chat-content');
    domElements.messageInput = document.getElementById('message-input') || 
                             document.querySelector('textarea[placeholder="请输入您的问题..."]');
    domElements.sendBtn = document.getElementById('send-btn') || 
                         document.querySelector('button:has(.fa-paper-plane-o)');
    domElements.newChatBtn = document.getElementById('new-chat-btn') || 
                           document.querySelector('.fa-plus').closest('button');
    domElements.chatTitle = document.getElementById('chat-title') || 
                          document.querySelector('main > div:first-child h2');
    domElements.chatList = document.getElementById('chat-list') || 
                         document.getElementById('my-chats-list') ||
                         document.querySelector('.custom-scrollbar .space-y-1');
    domElements.searchInput = document.getElementById('search-input');
    domElements.emptyStateText = document.getElementById('empty-state-text');
    domElements.emptyStateSubtext = document.getElementById('empty-state-subtext');
    domElements.quickQuestion1 = document.getElementById('quick-question-1');
    domElements.quickQuestion2 = document.getElementById('quick-question-2');
    domElements.quickQuestion3 = document.getElementById('quick-question-3');
}

// 验证DOM元素
function validateDomElements() {
    return !!domElements.chatContent && 
           !!domElements.messageInput && 
           !!domElements.sendBtn && 
           !!domElements.newChatBtn && 
           !!domElements.chatTitle && 
           !!domElements.chatList &&
           !!domElements.searchInput;
}

// 绑定事件监听器
function bindEventListeners() {
    domElements.sendBtn.addEventListener('click', handleSendMessage);
    domElements.messageInput.addEventListener('keydown', handleEnterKey);
    domElements.newChatBtn.addEventListener('click', handleNewChat);
    
    if (domElements.chatList) {
        domElements.chatList.addEventListener('click', handleChatSwitch);
    }
    
    domElements.searchInput.addEventListener('keydown', handleSearchKeydown);

    // 快速提问按钮事件重新绑定（考虑语言变化）
    if (domElements.quickQuestion1) {
        domElements.quickQuestion1.addEventListener('click', function() {
            domElements.messageInput.value = this.textContent;
            handleSendMessage();
        });
    }
    if (domElements.quickQuestion2) {
        domElements.quickQuestion2.addEventListener('click', function() {
            domElements.messageInput.value = this.textContent;
            handleSendMessage();
        });
    }
    if (domElements.quickQuestion3) {
        domElements.quickQuestion3.addEventListener('click', function() {
            domElements.messageInput.value = this.textContent;
            handleSendMessage();
        });
    }
}

// 搜索相关
function handleSearchKeydown(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        handleSearch();
    }
}

function handleSearch() {
    const searchTerm = domElements.searchInput.value.trim().toLowerCase();
    if (!searchTerm) return;
    
    const chatItems = domElements.chatList.querySelectorAll('[data-session-id]');
    let found = false;
    
    chatItems.forEach(item => {
        const titleElement = item.querySelector('p:first-of-type');
        if (!titleElement) return;
        
        const title = titleElement.textContent.toLowerCase();
        if (title.includes(searchTerm)) {
            item.click();
            item.classList.add('bg-green-50');
            setTimeout(() => item.classList.remove('bg-green-50'), 1000);
            found = true;
        }
    });
    
    if (!found) {
        alert(`未找到包含"${searchTerm}"的对话`);
    }
}

// 初始化会话列表
function initChatList() {
    if (!domElements.chatList) return;
    
    domElements.chatList.querySelectorAll('div').forEach((item, index) => {
        if (!item.getAttribute('data-session-id')) {
            item.setAttribute('data-session-id', 'temp_session_' + index);
        }
    });
}

// 加载历史会话
function loadChatSessions() {
    const userSessionId = localStorage.getItem('user_session_id');
    if (!userSessionId) return;
    
    fetch(`http://127.0.0.1:5001/get_chat_sessions?session_id=${userSessionId}`)
        .then(response => {
            if (!response.ok) throw new Error('获取会话列表失败');
            return response.json();
        })
        .then(data => {
            if (data.sessions && data.sessions.length > 0) {
                const sessionItems = domElements.chatList.querySelectorAll('[data-session-id]');
                sessionItems.forEach(item => item.remove());
                
                data.sessions.forEach(session => {
                    addChatSessionToSidebar(session.session_id, session.title);
                });
                
                const firstSession = domElements.chatList.querySelector('[data-session-id]');
                if (firstSession) {
                    firstSession.click();
                }
            }
        })
        .catch(error => {
            console.error('加载会话列表失败:', error);
        });
}

// 添加会话到侧边栏
function addChatSessionToSidebar(sessionId, title) {
    const newChatItem = document.createElement('div');
    newChatItem.className = 'flex items-center p-3 hover:bg-gray-50 rounded-r-lg sidebar-hover group relative';
    newChatItem.setAttribute('data-session-id', sessionId);
    newChatItem.innerHTML = `
        <div class="w-10 h-10 rounded-md bg-gray-100 flex items-center justify-center text-gray-600 mr-3 flex-shrink-0">
            <i class="fa fa-comment"></i>
        </div>
        <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between">
                <p class="text-sm font-medium text-gray-800 truncate">${title}</p>
                <span class="text-xs text-gray-400">最近</span>
            </div>
            <p class="text-xs text-gray-500 truncate">点击查看历史对话</p>
        </div>
        <button class="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-gray-600 transition-opacity chat-menu-btn">
            <i class="fa fa-ellipsis-v"></i>
        </button>
    `;
    
    newChatItem.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        showContextMenu(e, sessionId);
    });
    
    const menuBtn = newChatItem.querySelector('.chat-menu-btn');
    menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        showContextMenu(e, sessionId);
    });
    
    domElements.chatList.appendChild(newChatItem);
}

// 上下文菜单
function showContextMenu(e, sessionId) {
    const menu = document.getElementById('chat-context-menu');
    if (!menu) return;
    
    menu.classList.remove('hidden');
    chatState.contextMenuChatId = sessionId;
    
    const x = e.clientX;
    const y = e.clientY;
    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
    
    const closeMenu = () => {
        menu.classList.add('hidden');
        document.removeEventListener('click', closeMenu);
    };
    
    setTimeout(() => {
        document.addEventListener('click', closeMenu);
    }, 100);
}

// 删除对话
function deleteChatSession(sessionId) {
    const userSessionId = localStorage.getItem('user_session_id');
    if (!userSessionId) {
        alert('请先登录');
        return;
    }
    
    if (!confirm('确定要删除这个对话吗？所有聊天记录将无法恢复。')) {
        return;
    }
    
    fetch('http://127.0.0.1:5001/delete_chat_session', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            session_id: userSessionId,
            chat_session_id: sessionId
        })
    })
    .then(response => {
        if (!response.ok) throw new Error('删除失败');
        return response.json();
    })
    .then(data => {
        if (data.success) {
            const chatItem = document.querySelector(`[data-session-id="${sessionId}"]`);
            if (chatItem) chatItem.remove();
            
            if (chatState.currentSessionId === sessionId) {
                handleNewChat();
            }
        } else {
            throw new Error(data.error || '删除失败');
        }
    })
    .catch(error => {
        console.error('删除对话失败:', error);
        alert('删除对话失败: ' + error.message);
    });
}

// 重命名对话
function renameChatSession(sessionId, newTitle) {
    const userSessionId = localStorage.getItem('user_session_id');
    if (!userSessionId) {
        alert('请先登录');
        return;
    }
    
    fetch('http://127.0.0.1:5001/update_chat_title', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            session_id: userSessionId,
            chat_session_id: sessionId,
            title: newTitle
        })
    })
    .then(response => {
        if (!response.ok) throw new Error('重命名失败');
        return response.json();
    })
    .then(data => {
        if (data.success) {
            const chatItem = document.querySelector(`[data-session-id="${sessionId}"]`);
            if (chatItem) {
                chatItem.querySelector('p:first-of-type').textContent = newTitle;
            }
            
            if (chatState.currentSessionId === sessionId) {
                chatState.currentChatTitle = newTitle;
                domElements.chatTitle.textContent = newTitle;
            }
        } else {
            throw new Error(data.error || '重命名失败');
        }
    })
    .catch(error => {
        console.error('重命名对话失败:', error);
        alert('重命名对话失败: ' + error.message);
    });
}

// 处理发送消息
function handleSendMessage() {
    const message = domElements.messageInput.value.trim();
    if (!message || chatState.isLoading) return;
    
    const userSessionId = localStorage.getItem('user_session_id');
    if (!userSessionId) {
        alert(getLangText('loginAlert'));
        return;
    }
    
    if (!chatState.currentSessionId) {
        alert(getLangText('sessionInitAlert'));
        return;
    }
    
    const sessionId = chatState.currentSessionId;
    renderUserMessage(message);
    domElements.messageInput.value = '';
    scrollToBottom();
    showLoadingState();
    
    // 发送消息时带上语言参数
    fetch('http://127.0.0.1:5000/chat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            message: message,
            session_id: sessionId,
            language: chatState.currentLanguage // 添加语言参数
        })
    })
    .then(response => {
        hideLoadingState();
        if (!response.ok) throw new Error(`HTTP错误: ${response.status}`);
        return response.json();
    })
    .then(data => {
        console.log("收到AI回复数据:", data);
        const { content, suggestedQuestions } = parseAiResponse(data.reply);
        renderAiMessage(content, suggestedQuestions);
        scrollToBottom();
        
        if (chatState.currentChatTitle === '新对话') {
            updateChatTitle(message);
        }
        
        saveMessageToHistory(sessionId, 'user', message)
            .then(() => saveMessageToHistory(sessionId, 'ai', data.reply))
            .catch(error => console.error('消息保存失败:', error));
    })
    .catch(error => {
        hideLoadingState();
        renderErrorMessage(error.message);
        scrollToBottom();
    });
}

// 解析AI回复中的推荐问题（适配多语言标记）
function parseAiResponse(reply) {
    const lang = chatState.currentLanguage;
    const { start, end } = questionMarkers[lang] || questionMarkers['zh']; // 默认中文标记
    
    const startIndex = reply.indexOf(start);
    const endIndex = reply.indexOf(end);
    
    let content = startIndex > -1 ? reply.substring(0, startIndex).trim() : reply.trim();
    let suggestedQuestions = [];
    
    if (startIndex > -1 && endIndex > startIndex) {
        const questionsStr = reply.substring(startIndex + start.length, endIndex).trim();
        suggestedQuestions = questionsStr.split('\n')
            .map(q => q.replace(/^\d+\.\s*/, '').trim()) // 移除数字编号和空格
            .filter(q => q); // 过滤空字符串
    }
    
    return { content, suggestedQuestions };
}

// 快捷提问处理
function handleQuickQuestionClick(question) {
    domElements.messageInput.value = question;
    handleSendMessage();
}

// 保存消息到历史
function saveMessageToHistory(sessionId, role, content) {
    return new Promise((resolve, reject) => {
        const userSessionId = localStorage.getItem('user_session_id');
        if (!userSessionId) {
            reject(new Error('未登录'));
            return;
        }
        
        fetch('http://127.0.0.1:5001/save_chat_message', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                session_id: userSessionId,
                chat_session_id: sessionId,
                role: role,
                content: content
            })
        })
        .then(response => {
            if (!response.ok) throw new Error('保存消息失败');
            return response.json();
        })
        .then(data => {
            console.log('消息保存成功:', data);
            resolve(data);
        })
        .catch(error => {
            console.error('保存消息失败:', error);
            reject(error);
        });
    });
}

// 处理回车键
function handleEnterKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
    }
}

// 处理会话切换
function handleChatSwitch(e) {
    const chatItem = e.target.closest('[data-session-id]');
    if (!chatItem) return;
    
    const sessionId = chatItem.getAttribute('data-session-id');
    chatState.currentSessionId = sessionId;
    const sessionTitle = chatItem.querySelector('p:first-of-type').textContent;
    chatState.currentChatTitle = sessionTitle;
    domElements.chatTitle.textContent = sessionTitle;
    
    clearChatContent();
    clearEmptyState();
    showLoadingState();
    
    const userSessionId = localStorage.getItem('user_session_id');
    if (!userSessionId) {
        hideLoadingState();
        renderErrorMessage('请先登录以查看历史对话');
        return;
    }
    
    fetch(`http://127.0.0.1:5001/get_chat_history?session_id=${userSessionId}&chat_session_id=${sessionId}`)
        .then(response => {
            if (!response.ok) throw new Error(`获取历史消息失败，状态码: ${response.status}`);
            return response.json();
        })
        .then(data => {
            hideLoadingState();
            if (!data.success) {
                throw new Error(data.error || '获取历史消息失败');
            }
            
            if (data.history && data.history.length > 0) {
                domElements.chatContent.innerHTML = '';
                data.history.forEach(msg => {
                    if (msg.role === 'user') {
                        renderUserMessage(msg.content);
                    } else if (msg.role === 'ai') {
                        const { content, suggestedQuestions } = parseAiResponse(msg.content);
                        renderAiMessage(content, suggestedQuestions);
                    }
                });
                scrollToBottom();
            } else {
                showEmptyStateForHistory();
            }
        })
        .catch(error => {
            hideLoadingState();
            renderErrorMessage('加载历史对话失败，请重试');
            console.error('加载历史对话错误:', error);
        });
}

// 处理新建会话
function handleNewChat() {
    const userSessionId = localStorage.getItem('user_session_id');
    if (!userSessionId) {
        alert('请先登录以创建会话');
        window.location.href = 'login.html';
        return;
    }
    
    const tempSessionId = 'temp_' + Date.now();
    const newTitle = '新对话';
    
    chatState.currentSessionId = tempSessionId;
    chatState.currentChatTitle = newTitle;
    domElements.chatTitle.textContent = newTitle;
    
    clearChatContent();
    addChatSessionToSidebar(tempSessionId, newTitle);
    
    fetch('http://127.0.0.1:5001/create_chat_session', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            session_id: userSessionId,
            title: newTitle
        })
    })
    .then(response => {
        if (!response.ok) throw new Error('创建会话失败');
        return response.json();
    })
    .then(data => {
        if (data.chat_session_id) {
            chatState.currentSessionId = data.chat_session_id;
            const tempChatItem = document.querySelector(`[data-session-id="${tempSessionId}"]`);
            if (tempChatItem) {
                tempChatItem.setAttribute('data-session-id', data.chat_session_id);
            }
            console.log('会话创建成功，真实ID:', data.chat_session_id);
        }
    })
    .catch(error => {
        console.error('创建会话失败:', error);
        renderErrorMessage('创建会话失败，请重试');
    });
}

// 渲染用户消息
function renderUserMessage(content) {
    clearEmptyState();
    const messageDiv = document.createElement('div');
    messageDiv.className = 'flex justify-end mb-4 chat-message ai-message';
    messageDiv.innerHTML = `
        <div class="max-w-[80%] bg-blue-50 p-4 rounded-lg rounded-tr-none shadow-sm">
            <p class="text-gray-800">${content}</p>
        </div>
    `;
    domElements.chatContent.appendChild(messageDiv);
}

// 渲染AI消息（包含快捷提问气泡）
function renderAiMessage(content, suggestedQuestions) {
    clearEmptyState();
    let cleanedContent = content.replace(/\*\*\*/g, '');
    const markedContent = marked.parse(cleanedContent);
    
    let quickQuestionsHtml = '';
    if (suggestedQuestions && suggestedQuestions.length > 0) {
        quickQuestionsHtml = `<div class="quick-questions mt-3 flex flex-wrap gap-2">`;
        suggestedQuestions.forEach(question => {
            quickQuestionsHtml += `
                <button class="quick-question-btn px-3 py-1 bg-gray-100 hover:bg-primaryLight text-sm rounded-full"
                        onclick="handleQuickQuestionClick('${escapeHtml(question)}')">
                    ${escapeHtml(question)}
                </button>
            `;
        });
        quickQuestionsHtml += `</div>`;
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = 'flex items-start mb-4 chat-message ai-message';
    messageDiv.innerHTML = `
        <div class="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center mr-3 flex-shrink-0">
            <i class="fa fa-leaf text-gray-600 text-xs"></i>
        </div>
        <div class="max-w-[80%] bg-white p-4 rounded-lg rounded-tl-none shadow-sm border border-gray-100 markdown-content">
            ${markedContent}
            ${quickQuestionsHtml}
        </div>
    `;
    domElements.chatContent.appendChild(messageDiv);
}

// HTML转义
function escapeHtml(text) {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// 渲染错误消息
function renderErrorMessage(content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'flex items-start mb-4 text-red-500';
    messageDiv.innerHTML = `
        <div class="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center mr-3 flex-shrink-0">
            <i class="fa fa-exclamation text-xs"></i>
        </div>
        <div class="max-w-[80%] bg-white p-4 rounded-lg rounded-tl-none shadow-sm border border-gray-100">
            <p>${content}</p>
        </div>
    `;
    domElements.chatContent.appendChild(messageDiv);
}

// 显示加载状态
function showLoadingState() {
    chatState.isLoading = true;
    clearEmptyState();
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
    domElements.chatContent.appendChild(loadingDiv);
}

// 隐藏加载状态
function hideLoadingState() {
    chatState.isLoading = false;
    const loadingDiv = document.querySelector('.loading-indicator');
    if (loadingDiv) loadingDiv.remove();
}

// 清空对话内容
function clearChatContent() {
    domElements.chatContent.innerHTML = `
        <div class="flex flex-col items-center justify-center h-full text-gray-400 empty-state">
            <div class="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                <i class="fa fa-comments-o text-3xl"></i>
            </div>
            <p class="text-sm">${getLangText('emptyState')}</p>
            <p class="text-xs mt-1">${getLangText('emptyStateSub')}</p>
        </div>
    `;
}

// 清除空状态
function clearEmptyState() {
    const emptyState = document.querySelector('.empty-state');
    if (emptyState) emptyState.remove();
}

// 显示历史对话空状态
function showEmptyStateForHistory() {
    const emptyState = document.createElement('div');
    emptyState.className = 'flex flex-col items-center justify-center h-full text-gray-400 empty-state';
    emptyState.innerHTML = `
        <div class="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mb-4">
            <i class="fa fa-file-text-o text-3xl"></i>
        </div>
        <p class="text-sm">${getLangText('historyEmpty')}</p>
        <p class="text-xs mt-1">${getLangText('historyEmptySub')}</p>
    `;
    domElements.chatContent.appendChild(emptyState);
}

// 滚动到底部
function scrollToBottom() {
    domElements.chatContent.scrollTop = domElements.chatContent.scrollHeight;
}

// 更新会话标题
function updateChatTitle(message) {
    const newTitle = message.length > 15 ? message.substring(0, 15) + '...' : message;
    chatState.currentChatTitle = newTitle;
    domElements.chatTitle.textContent = newTitle;
    
    const currentChatItem = document.querySelector(`[data-session-id="${chatState.currentSessionId}"]`);
    if (currentChatItem) {
        currentChatItem.querySelector('p:first-of-type').textContent = newTitle;
        currentChatItem.querySelector('p:last-of-type').textContent = message;
        currentChatItem.querySelector('span').textContent = '刚刚';
    }
    
    const userSessionId = localStorage.getItem('user_session_id');
    if (userSessionId) {
        fetch('http://127.0.0.1:5001/update_chat_title', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                session_id: userSessionId,
                chat_session_id: chatState.currentSessionId,
                title: newTitle
            })
        })
        .then(response => {
            if (!response.ok) throw new Error('更新标题失败');
            return response.json();
        })
        .catch(error => {
            console.error('更新会话标题失败:', error);
        });
    }
}

// 初始化
document.removeEventListener('DOMContentLoaded', initChatInteraction);
document.addEventListener('DOMContentLoaded', initChatInteraction);

// 引入Markdown解析库
const script = document.createElement('script');
script.src = 'https://cdn.jsdelivr.net/npm/marked/marked.min.js';
document.head.appendChild(script);