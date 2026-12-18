<script setup>
import AppIcon from "./AppIcon.vue";

defineProps({
    user: Object,
    libraries: Array,
    selectedId: [Number, String],
    view: String,
    open: Boolean
});
const emit = defineEmits(["view", "select", "create", "logout"]);
</script>

<template>
    <aside id="sidebar" class="sidebar" :class="{ 'is-open': open }" aria-label="工作台导航">
        <a class="brand" href="/" aria-label="KnowHub 首页">
            <span class="brand-mark"><AppIcon name="layers" /></span>
            <span><strong>KnowHub</strong><small>知识库工作台</small></span>
        </a>
        <nav class="nav">
            <button class="nav-item" :class="{ active: view === 'chat' }"
                    :aria-current="view === 'chat' ? 'page' : undefined" type="button" @click="emit('view', 'chat')">
                <AppIcon name="chat" />知识问答
            </button>
            <button class="nav-item" :class="{ active: view === 'documents' }"
                    :aria-current="view === 'documents' ? 'page' : undefined" type="button" @click="emit('view', 'documents')">
                <AppIcon name="folder" />文档管理
            </button>
        </nav>
        <div class="sidebar-rule"></div>
        <div class="library-header">
            <h2>我的知识库</h2>
            <button class="icon-button" type="button" aria-label="创建知识库" title="创建知识库" @click="emit('create')">
                <AppIcon name="plus" />
            </button>
        </div>
        <div class="libraries">
            <p v-if="!libraries.length" class="library-empty">
                <AppIcon :name="user ? 'folder' : 'user'" />
                {{ user ? "还没有知识库" : "登录后查看你的知识库" }}
            </p>
            <button v-for="library in libraries" :key="library.id" class="nav-item library-item"
                    :class="{ active: library.id === selectedId }" :aria-pressed="library.id === selectedId"
                    :title="library.description || library.name" type="button" @click="emit('select', library)">
                <AppIcon name="layers" /><span>{{ library.name }}</span>
            </button>
        </div>
        <div class="sidebar-bottom">
            <a class="nav-item api-link" href="/swagger-ui/index.html" target="_blank" rel="noopener">
                <AppIcon name="code" />接口文档<AppIcon class="tail-icon" name="external" />
            </a>
            <div class="sidebar-rule"></div>
            <div class="account">
                <span class="avatar">
                    <template v-if="user?.username">{{ [...user.username][0].toUpperCase() }}</template>
                    <AppIcon v-else name="user" />
                </span>
                <div class="account-text"><strong>{{ user?.username || "访客" }}</strong><small>{{ user ? "已登录" : "尚未登录" }}</small></div>
                <button v-if="user" class="icon-button" type="button" aria-label="退出登录" title="退出登录" @click="emit('logout')">
                    <AppIcon name="logout" />
                </button>
            </div>
        </div>
    </aside>
</template>
