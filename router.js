// router.js - 处理页面导航
document.addEventListener('DOMContentLoaded', function() {
  // 处理左侧菜单点击
  const menuItems = document.querySelectorAll('[data-tool]');
  
  menuItems.forEach(item => {
    item.addEventListener('click', function() {
      const tool = this.getAttribute('data-tool');
      
      // 根据点击的工具项跳转到对应页面
      switch(tool) {
        case 'constitution-test':
          window.location.href = 'constitution-test.html';
          break;
        case 'solar-term':
          window.location.href = 'seasonal-health.html';
          break;
        case 'favorites':
          window.location.href = 'my-collection.html';
          break;
      }
    });
  });
});