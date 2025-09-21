// 新增用户个人信息功能的JavaScript代码
        document.addEventListener('DOMContentLoaded', function() {
            // 获取用户信息
            const sessionId = localStorage.getItem('user_session_id');
            const username = localStorage.getItem('username');
            
            if (sessionId && username) {
                // 更新侧边栏用户信息
                document.getElementById('userName').textContent = username;
                document.getElementById('loginStatus').textContent = '用户信息';
                
                // 绑定用户信息点击事件
                document.getElementById('userInfo').addEventListener('click', function() {
                    window.location.href = 'user-profile.html';
                });
            } else {
                // 绑定登录点击事件
                document.getElementById('userInfo').addEventListener('click', function() {
                    window.location.href = 'login.html';
                });
            }
        });
    