// src/router/index.js 完整示例
import { createRouter, createWebHistory } from 'vue-router';
import CampusGuide from '@/views/CampusGuideDashboard.vue';
import AdminPanel from '@/views/AdminPanel.vue';

const routes = [
  {
    path: '/',
    name: 'CampusGuide',
    component: CampusGuide
  },
  {
    path: '/admin',
    name: 'AdminPanel',
    component: AdminPanel
  }
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
});

// 必须添加这一行，导出默认路由实例
export default router;
