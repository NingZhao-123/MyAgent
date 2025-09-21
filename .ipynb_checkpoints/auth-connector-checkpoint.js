// auth-connector.js - 确保登录状态更新的脚本
document.addEventListener('DOMContentLoaded', function() {
    console.log('页面加载完成，开始初始化登录状态检测');
    
    // 强制获取用户信息区域的DOM元素（精确选择器）
    const userContainer = document.querySelector('.border-t.border-gray-100');
    const userNameEl = userContainer ? userContainer.querySelector('.text-sm.font-medium') : null;
    const userStatusEl = userContainer ? userContainer.querySelector('.text-xs') : null;

    // 打印DOM元素获取结果（用于调试）
    console.log('用户名元素:', userNameEl);
    console.log('状态文本元素:', userStatusEl);

    // 绑定点击事件
    if (userContainer) {
        userContainer.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const sessionId = localStorage.getItem('user_session_id');
            window.location.href = sessionId ? 'user-center.html' : 'login.html';
        });
    }

    // 检查登录状态并更新显示
    checkLoginStatus(userNameEl, userStatusEl);

    // 拦截未登录发送消息
    interceptSendMessage();
});

// 检查登录状态并强制更新显示
function checkLoginStatus(userNameEl, userStatusEl) {
    // 若DOM元素不存在，直接返回（避免报错）
    if (!userNameEl || !userStatusEl) {
        console.error('未找到用户信息显示元素，请检查HTML结构');
        return;
    }

    // 从本地存储获取登录信息
    const sessionId = localStorage.getItem('user_session_id');
    const username = localStorage.getItem('username');
    console.log('当前登录信息 - sessionId:', sessionId, 'username:', username);

    // 未登录状态
    if (!sessionId || !username) {
        console.log('未检测到登录状态，显示默认文本');
        userNameEl.textContent = '我的账号';
        userStatusEl.textContent = '点击登录';
        return;
    }

    // 已登录：验证会话有效性并更新显示
    fetch(`http://localhost:5001/check_session?session_id=${sessionId}`)
        .then(res => {
            if (!res.ok) throw new Error('会话验证失败');
            return res.json();
        })
        .then(data => {
            if (data.valid) {
                console.log('登录状态有效，更新显示为用户名');
                // 强制更新文本内容（关键优化）
                userNameEl.textContent = username;       // 显示登录用户名
                userStatusEl.textContent = '用户信息';   // 显示用户信息提示
            } else {
                console.log('会话已失效，恢复未登录状态');
                resetToUnloggedState(userNameEl, userStatusEl);
            }
        })
        .catch(error => {
            console.error('登录状态验证出错:', error);
            resetToUnloggedState(userNameEl, userStatusEl);
        });
}

// 重置为未登录状态
function resetToUnloggedState(userNameEl, userStatusEl) {
    localStorage.removeItem('user_session_id');
    localStorage.removeItem('username');
    userNameEl.textContent = '我的账号';
    userStatusEl.textContent = '点击登录';
}

// 拦截未登录发送消息
function interceptSendMessage() {
    if (typeof window.handleSendMessage !== 'function') return;

    const originalSend = window.handleSendMessage;
    window.handleSendMessage = function() {
        const sessionId = localStorage.getItem('user_session_id');
        if (!sessionId) {
            alert('请先登录后再咨询哦~');
            window.location.href = 'login.html';
            return;
        }
        originalSend.apply(this, arguments);
    };
}