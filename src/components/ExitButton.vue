<template>
  <button class="exit-btn" @click="handleExit">退出</button>
</template>

<script setup>
const handleExit = () => {
  if (confirm('确定要退出系统吗？')) {
    alert('感谢使用校园智慧导览！');
  }
};
</script>

<style scoped>
.exit-btn {
  position: fixed;
  right: 20px;
  bottom: 20px;
  padding: 12px 30px;
  background: #e74c3c;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 16px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
  transition: background 0.3s;
  z-index: 1000;
}

.exit-btn:hover {
  background: #c0392b;
}
</style>