<template>
  <div class="admin-panel">
    <div v-if="!isLoggedIn" class="login-wrap">
      <div class="card login-card">
        <h2>管理员登录</h2>
        <form @submit.prevent="handleLogin">
          <div class="form-group">
            <label>用户名</label>
            <input v-model="loginForm.username" type="text" required />
          </div>
          <div class="form-group">
            <label>密码</label>
            <input v-model="loginForm.password" type="password" required />
          </div>
          <button class="btn btn-primary" type="submit">登录</button>
        </form>
        <p class="hint">默认: admin / admin123</p>
      </div>
    </div>

    <div v-else class="admin-wrap">
      <header class="admin-header card">
        <h1>校园导航管理后台</h1>
        <button class="btn" @click="handleLogout">退出</button>
      </header>

      <section class="stats-grid">
        <div class="card stat"><div class="label">在线人数</div><div class="value">{{ stats.onlineUsers }}</div></div>
        <div class="card stat"><div class="label">景点</div><div class="value">{{ stats.totalAttractions }}</div></div>
        <div class="card stat"><div class="label">路线</div><div class="value">{{ stats.totalRoutes }}</div></div>
        <div class="card stat"><div class="label">宿舍</div><div class="value">{{ stats.totalDormitories }}</div></div>
        <div class="card stat"><div class="label">停车场</div><div class="value">{{ stats.totalParkingLots }}</div></div>
        <div class="card stat"><div class="label">评论</div><div class="value">{{ stats.totalComments }}</div></div>
      </section>

      <section class="card tabs-wrap">
        <button class="tab" :class="{ active: activeTab === 'attractions' }" @click="switchTab('attractions')">景点管理</button>
        <button class="tab" :class="{ active: activeTab === 'routes' }" @click="switchTab('routes')">路线管理</button>
        <button class="tab" :class="{ active: activeTab === 'dormitories' }" @click="switchTab('dormitories')">宿舍管理</button>
        <button class="tab" :class="{ active: activeTab === 'parking' }" @click="switchTab('parking')">停车场管理</button>
      </section>

      <section v-if="activeTab === 'attractions'" class="card">
        <div class="toolbar">
          <button class="btn btn-primary" @click="openAttractionModal()">+ 添加景点</button>
          <button class="btn" @click="loadAttractions">刷新</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>名称</th><th>坐标</th><th>分类</th><th>描述</th><th>操作</th></tr>
            </thead>
            <tbody>
              <tr v-if="!attractions.length"><td colspan="6" class="empty">暂无数据</td></tr>
              <tr v-for="item in attractions" :key="item.id">
                <td>{{ item.id }}</td>
                <td>{{ item.name }}</td>
                <td>{{ item.latitude }}, {{ item.longitude }}</td>
                <td>{{ item.category }}</td>
                <td class="desc">{{ item.description }}</td>
                <td>
                  <button class="btn btn-sm" @click="openAttractionModal(item)">编辑</button>
                  <button class="btn btn-sm btn-danger" @click="deleteAttraction(item.id)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-if="activeTab === 'routes'" class="card">
        <div class="toolbar">
          <button class="btn btn-primary" @click="openRouteModal()">+ 新建路线</button>
          <button class="btn" @click="loadRoutes">刷新</button>
        </div>
        <div class="route-list">
          <div class="route-item" v-if="!routes.length">暂无路线</div>
          <div class="route-item" v-for="route in routes" :key="route.id">
            <div class="route-title">{{ route.name }}</div>
            <div class="route-meta">{{ route.description || '暂无描述' }} | 景点数: {{ route.waypoints?.length || 0 }}</div>
            <div class="route-actions">
              <button class="btn btn-sm" @click="openRouteModal(route)">编辑</button>
              <button class="btn btn-sm btn-danger" @click="deleteRoute(route.id)">删除</button>
            </div>
          </div>
        </div>
      </section>

      <section v-if="activeTab === 'dormitories'" class="card">
        <div class="toolbar">
          <button class="btn btn-primary" @click="openDormitoryModal()">+ 添加宿舍</button>
          <button class="btn" @click="loadDormitories">刷新</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>宿舍名</th><th>区域</th><th>坐标</th><th>电话</th><th>描述</th><th>操作</th></tr>
            </thead>
            <tbody>
              <tr v-if="!dormitories.length"><td colspan="7" class="empty">暂无数据</td></tr>
              <tr v-for="item in dormitories" :key="item.id">
                <td>{{ item.id }}</td>
                <td>{{ item.name }}</td>
                <td>{{ item.area || '-' }}</td>
                <td>{{ item.latitude }}, {{ item.longitude }}</td>
                <td>{{ item.contactPhone || '-' }}</td>
                <td class="desc">{{ item.description || '-' }}</td>
                <td>
                  <button class="btn btn-sm" @click="openDormitoryModal(item)">编辑</button>
                  <button class="btn btn-sm btn-danger" @click="deleteDormitory(item.id)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-if="activeTab === 'parking'" class="card">
        <div class="toolbar">
          <button class="btn btn-primary" @click="openParkingModal()">+ 添加停车场</button>
          <button class="btn" @click="loadParkingLots">刷新</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>名称</th><th>坐标</th><th>总车位</th><th>空余</th><th>收费</th><th>描述</th><th>操作</th></tr>
            </thead>
            <tbody>
              <tr v-if="!parkingLots.length"><td colspan="8" class="empty">暂无数据</td></tr>
              <tr v-for="item in parkingLots" :key="item.id">
                <td>{{ item.id }}</td>
                <td>{{ item.name }}</td>
                <td>{{ item.latitude }}, {{ item.longitude }}</td>
                <td>{{ item.totalSpaces }}</td>
                <td>{{ item.availableSpaces }}</td>
                <td>{{ item.fee || '-' }}</td>
                <td class="desc">{{ item.description || '-' }}</td>
                <td>
                  <button class="btn btn-sm" @click="openParkingModal(item)">编辑</button>
                  <button class="btn btn-sm btn-danger" @click="deleteParkingLot(item.id)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <div v-if="showAttractionModal" class="modal" @click.self="closeAttractionModal">
      <div class="modal-card card">
        <h3>{{ editingAttractionId ? '编辑景点' : '添加景点' }}</h3>
        <form @submit.prevent="saveAttraction">
          <div class="form-group"><label>名称</label><input v-model="attractionForm.name" required /></div>
          <div class="form-row">
            <div class="form-group"><label>纬度</label><input v-model.number="attractionForm.latitude" type="number" step="0.000001" required /></div>
            <div class="form-group"><label>经度</label><input v-model.number="attractionForm.longitude" type="number" step="0.000001" required /></div>
          </div>
          <div class="form-group"><label>分类</label><input v-model="attractionForm.category" /></div>
          <div class="form-group"><label>描述</label><textarea v-model="attractionForm.description" rows="3"></textarea></div>
          <div class="modal-actions"><button class="btn" type="button" @click="closeAttractionModal">取消</button><button class="btn btn-primary" type="submit">保存</button></div>
        </form>
      </div>
    </div>

    <div v-if="showRouteModal" class="modal" @click.self="closeRouteModal">
      <div class="modal-card card">
        <h3>{{ editingRouteId ? '编辑路线' : '新建路线' }}</h3>
        <form @submit.prevent="saveRoute">
          <div class="form-group"><label>名称</label><input v-model="routeForm.name" required /></div>
          <div class="form-group"><label>描述</label><input v-model="routeForm.description" /></div>
          <div class="form-row">
            <div class="form-group"><label>时长</label><input v-model="routeForm.duration" /></div>
            <div class="form-group"><label>距离</label><input v-model="routeForm.distance" /></div>
          </div>
          <div class="modal-actions"><button class="btn" type="button" @click="closeRouteModal">取消</button><button class="btn btn-primary" type="submit">保存</button></div>
        </form>
      </div>
    </div>

    <div v-if="showDormitoryModal" class="modal" @click.self="closeDormitoryModal">
      <div class="modal-card card">
        <h3>{{ editingDormitoryId ? '编辑宿舍' : '添加宿舍' }}</h3>
        <form @submit.prevent="saveDormitory">
          <div class="form-group"><label>名称</label><input v-model="dormitoryForm.name" required /></div>
          <div class="form-group"><label>区域</label><input v-model="dormitoryForm.area" /></div>
          <div class="form-row">
            <div class="form-group"><label>纬度</label><input v-model.number="dormitoryForm.latitude" type="number" step="0.000001" required /></div>
            <div class="form-group"><label>经度</label><input v-model.number="dormitoryForm.longitude" type="number" step="0.000001" required /></div>
          </div>
          <div class="form-group"><label>电话</label><input v-model="dormitoryForm.contactPhone" /></div>
          <div class="form-group"><label>描述</label><textarea v-model="dormitoryForm.description" rows="3"></textarea></div>
          <div class="modal-actions"><button class="btn" type="button" @click="closeDormitoryModal">取消</button><button class="btn btn-primary" type="submit">保存</button></div>
        </form>
      </div>
    </div>

    <div v-if="showParkingModal" class="modal" @click.self="closeParkingModal">
      <div class="modal-card card">
        <h3>{{ editingParkingId ? '编辑停车场' : '添加停车场' }}</h3>
        <form @submit.prevent="saveParkingLot">
          <div class="form-group"><label>名称</label><input v-model="parkingForm.name" required /></div>
          <div class="form-row">
            <div class="form-group"><label>纬度</label><input v-model.number="parkingForm.latitude" type="number" step="0.000001" required /></div>
            <div class="form-group"><label>经度</label><input v-model.number="parkingForm.longitude" type="number" step="0.000001" required /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label>总车位</label><input v-model.number="parkingForm.totalSpaces" type="number" min="0" required /></div>
            <div class="form-group"><label>空余车位</label><input v-model.number="parkingForm.availableSpaces" type="number" min="0" required /></div>
          </div>
          <div class="form-group"><label>收费</label><input v-model="parkingForm.fee" /></div>
          <div class="form-group"><label>描述</label><textarea v-model="parkingForm.description" rows="3"></textarea></div>
          <div class="modal-actions"><button class="btn" type="button" @click="closeParkingModal">取消</button><button class="btn btn-primary" type="submit">保存</button></div>
        </form>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { io } from 'socket.io-client';
import { attractionAPI, dormitoryAPI, parkingAPI, adminAPI } from '@/api';

let socket = null;

const isLoggedIn = ref(false);
const loginForm = ref({ username: '', password: '' });
const activeTab = ref('attractions');

const stats = ref({
  onlineUsers: 0,
  totalAttractions: 0,
  totalComments: 0,
  totalDormitories: 0,
  totalParkingLots: 0,
  totalRoutes: 0
});

const attractions = ref([]);
const routes = ref([]);
const dormitories = ref([]);
const parkingLots = ref([]);

const showAttractionModal = ref(false);
const editingAttractionId = ref(null);
const attractionForm = ref({ name: '', latitude: 0, longitude: 0, category: '学习', description: '' });

const showRouteModal = ref(false);
const editingRouteId = ref(null);
const routeForm = ref({ name: '', description: '', duration: '', distance: '', waypoints: [] });

const showDormitoryModal = ref(false);
const editingDormitoryId = ref(null);
const dormitoryForm = ref({ name: '', area: '', latitude: 0, longitude: 0, contactPhone: '', description: '' });

const showParkingModal = ref(false);
const editingParkingId = ref(null);
const parkingForm = ref({ name: '', latitude: 0, longitude: 0, totalSpaces: 0, availableSpaces: 0, fee: '', description: '' });

const handleLogin = async () => {
  const result = await adminAPI.login(loginForm.value.username, loginForm.value.password);
  if (!result.success) {
    alert(result.error || '登录失败');
    return;
  }
  isLoggedIn.value = true;
  await loadAll();
};

const handleLogout = () => {
  isLoggedIn.value = false;
  loginForm.value = { username: '', password: '' };
};

const switchTab = async (tab) => {
  activeTab.value = tab;
  if (tab === 'attractions') await loadAttractions();
  if (tab === 'routes') await loadRoutes();
  if (tab === 'dormitories') await loadDormitories();
  if (tab === 'parking') await loadParkingLots();
};

const loadAll = async () => {
  await Promise.all([loadStats(), loadAttractions(), loadRoutes(), loadDormitories(), loadParkingLots()]);
};

const loadStats = async () => {
  const res = await adminAPI.getStats();
  if (res.success) stats.value = { ...stats.value, ...res.data };
  const onlineRes = await fetch('http://localhost:3000/api/online-users');
  const online = await onlineRes.json();
  if (online.success) stats.value.onlineUsers = online.count;
};

const loadAttractions = async () => {
  const res = await attractionAPI.getAll();
  if (res.success) attractions.value = res.data;
};

const loadRoutes = async () => {
  const response = await fetch('http://localhost:3000/api/routes');
  const res = await response.json();
  if (res.success) {
    routes.value = res.data;
    stats.value.totalRoutes = res.data.length;
  }
};

const loadDormitories = async () => {
  const res = await dormitoryAPI.getOptions();
  if (res.success) dormitories.value = res.data;
};

const loadParkingLots = async () => {
  const res = await parkingAPI.getOptions();
  if (res.success) parkingLots.value = res.data;
};

const openAttractionModal = (item = null) => {
  editingAttractionId.value = item ? item.id : null;
  attractionForm.value = item ? { ...item } : { name: '', latitude: 0, longitude: 0, category: '学习', description: '' };
  showAttractionModal.value = true;
};
const closeAttractionModal = () => { showAttractionModal.value = false; };

const saveAttraction = async () => {
  const fd = new FormData();
  Object.keys(attractionForm.value).forEach((k) => fd.append(k, attractionForm.value[k]));
  const res = editingAttractionId.value ? await attractionAPI.update(editingAttractionId.value, fd) : await attractionAPI.create(fd);
  if (!res.success) return alert(res.error || '保存失败');
  closeAttractionModal();
  await loadAttractions();
  await loadStats();
};

const deleteAttraction = async (id) => {
  if (!confirm('确定删除？')) return;
  const res = await attractionAPI.delete(id);
  if (!res.success) return alert(res.error || '删除失败');
  await loadAttractions();
  await loadStats();
};

const openRouteModal = (item = null) => {
  editingRouteId.value = item ? item.id : null;
  routeForm.value = item
    ? { name: item.name, description: item.description || '', duration: item.duration || '', distance: item.distance || '', waypoints: item.waypoints || [] }
    : { name: '', description: '', duration: '', distance: '', waypoints: [] };
  showRouteModal.value = true;
};
const closeRouteModal = () => { showRouteModal.value = false; };

const saveRoute = async () => {
  const url = editingRouteId.value ? `http://localhost:3000/api/routes/${editingRouteId.value}` : 'http://localhost:3000/api/routes';
  const method = editingRouteId.value ? 'PUT' : 'POST';
  const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(routeForm.value) });
  const res = await response.json();
  if (!res.success) return alert(res.error || '保存失败');
  closeRouteModal();
  await loadRoutes();
  await loadStats();
};

const deleteRoute = async (id) => {
  if (!confirm('确定删除？')) return;
  const response = await fetch(`http://localhost:3000/api/routes/${id}`, { method: 'DELETE' });
  const res = await response.json();
  if (!res.success) return alert(res.error || '删除失败');
  await loadRoutes();
  await loadStats();
};
const openDormitoryModal = (item = null) => {
  editingDormitoryId.value = item ? item.id : null;
  dormitoryForm.value = item ? { ...item } : { name: '', area: '', latitude: 0, longitude: 0, contactPhone: '', description: '' };
  showDormitoryModal.value = true;
};
const closeDormitoryModal = () => { showDormitoryModal.value = false; };
const saveDormitory = async () => {
  const payload = { ...dormitoryForm.value, latitude: Number(dormitoryForm.value.latitude), longitude: Number(dormitoryForm.value.longitude) };
  const res = editingDormitoryId.value ? await dormitoryAPI.update(editingDormitoryId.value, payload) : await dormitoryAPI.create(payload);
  if (!res.success) return alert(res.error || '保存失败');
  closeDormitoryModal();
  await loadDormitories();
  await loadStats();
};

const deleteDormitory = async (id) => {
  if (!confirm('确定删除？')) return;
  const res = await dormitoryAPI.delete(id);
  if (!res.success) return alert(res.error || '删除失败');
  await loadDormitories();
  await loadStats();
};
const openParkingModal = (item = null) => {
  editingParkingId.value = item ? item.id : null;
  parkingForm.value = item ? { ...item } : { name: '', latitude: 0, longitude: 0, totalSpaces: 0, availableSpaces: 0, fee: '', description: '' };
  showParkingModal.value = true;
};
const closeParkingModal = () => { showParkingModal.value = false; };
const saveParkingLot = async () => {
  const payload = {
    ...parkingForm.value,
    latitude: Number(parkingForm.value.latitude),
    longitude: Number(parkingForm.value.longitude),
    totalSpaces: Number(parkingForm.value.totalSpaces),
    availableSpaces: Number(parkingForm.value.availableSpaces)
  };
  const res = editingParkingId.value ? await parkingAPI.update(editingParkingId.value, payload) : await parkingAPI.create(payload);
  if (!res.success) return alert(res.error || '保存失败');
  closeParkingModal();
  await loadParkingLots();
  await loadStats();
};

const deleteParkingLot = async (id) => {
  if (!confirm('确定删除？')) return;
  const res = await parkingAPI.delete(id);
  if (!res.success) return alert(res.error || '删除失败');
  await loadParkingLots();
  await loadStats();
};
onMounted(() => {
  socket = io('http://localhost:3000');
  socket.on('online-users-update', (count) => { stats.value.onlineUsers = count; });
});

onUnmounted(() => {
  if (socket) socket.disconnect();
});
</script>
<style scoped>
.admin-panel { min-height: 100vh; background: #f3f5fb; }
.card { background: #fff; border-radius: 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.06); }
.login-wrap { min-height: 100vh; display: flex; align-items: center; justify-content: center; }
.login-card { width: 360px; padding: 24px; }
.admin-wrap { max-width: 1400px; margin: 0 auto; padding: 20px; display: grid; gap: 14px; }
.admin-header { padding: 18px; display: flex; justify-content: space-between; align-items: center; }
.stats-grid { display: grid; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); }
.stat { padding: 12px; }
.stat .label { color: #666; font-size: 12px; }
.stat .value { font-size: 28px; font-weight: 700; color: #3d5afe; }
.tabs-wrap { padding: 8px; display: flex; gap: 8px; flex-wrap: wrap; }
.tab { border: none; background: #eef1ff; padding: 8px 14px; border-radius: 8px; cursor: pointer; }
.tab.active { background: #3d5afe; color: #fff; }
.toolbar { padding: 12px; display: flex; gap: 8px; }
.table-wrap { overflow: auto; }
table { width: 100%; border-collapse: collapse; }
th, td { padding: 10px; border-bottom: 1px solid #eee; text-align: left; font-size: 13px; }
thead th { background: #f5f7ff; }
.empty { text-align: center; color: #888; }
.desc { max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.route-list { padding: 12px; display: grid; gap: 10px; }
.route-item { background: #f7f8ff; border-radius: 8px; padding: 10px; }
.route-title { font-weight: 700; }
.route-meta { margin-top: 4px; color: #666; font-size: 13px; }
.route-actions { margin-top: 8px; display: flex; gap: 6px; }
.btn { border: 1px solid #d5d9e8; background: #fff; padding: 8px 12px; border-radius: 8px; cursor: pointer; }
.btn-primary { background: #3d5afe; color: #fff; border-color: #3d5afe; }
.btn-danger { background: #ff4d4f; color: #fff; border-color: #ff4d4f; }
.btn-sm { padding: 4px 8px; font-size: 12px; }
.modal { position: fixed; inset: 0; background: rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; z-index: 999; }
.modal-card { width: min(720px, 90vw); padding: 18px; }
.modal-actions { margin-top: 12px; display: flex; justify-content: flex-end; gap: 8px; }
.form-group { margin-bottom: 10px; }
.form-group label { display: block; font-size: 13px; margin-bottom: 6px; color: #555; }
.form-group input, .form-group textarea { width: 100%; box-sizing: border-box; padding: 8px; border: 1px solid #d5d9e8; border-radius: 8px; }
.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.hint { margin-top: 10px; color: #888; font-size: 12px; }
@media (max-width: 768px) { .form-row { grid-template-columns: 1fr; } }
</style>
