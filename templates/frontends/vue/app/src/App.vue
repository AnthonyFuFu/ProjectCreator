<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { checkHealth } from './api/health';
import { PROJECT_NAME } from './config';

type BackendStatus = 'unknown' | 'up' | 'down';

const backendStatus = ref<BackendStatus>('unknown');
const controller = new AbortController();

onMounted(async () => {
  try {
    await checkHealth(controller.signal);
    backendStatus.value = 'up';
  } catch {
    if (!controller.signal.aborted) backendStatus.value = 'down';
  }
});

onUnmounted(() => controller.abort());
</script>

<template>
  <main>
    <h1>Hello, {{ PROJECT_NAME }}</h1>
    <p>這是由 ProjectCreator 產生的 Vue 起始畫面。</p>
    <p>
      後端健康檢查狀態：<strong data-testid="backend-status">{{ backendStatus }}</strong>
    </p>
    <p>
      請參考專案根目錄的 <code>AGENTS.md</code> 與 <code>docs/architecture.md</code> 以繼續開發。
    </p>
  </main>
</template>

<style scoped>
main {
  padding: 2rem;
  max-width: 640px;
  margin: 0 auto;
}
</style>
