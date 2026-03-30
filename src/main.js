// src/main.js
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import router from './router'; // 这里会自动寻找 ./router/index.js 的 default 导出
import './assets/css/global.css';
import './assets/css/dashboard.css';
import App from './App.vue';

const app = createApp(App);
app.use(createPinia());
app.use(router);
app.mount('#app');
