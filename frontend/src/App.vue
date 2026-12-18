<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useWorkspace } from "./composables/useWorkspace.js";
import AppIcon from "./components/AppIcon.vue";
import WorkspaceHero from "./components/WorkspaceHero.vue";
import WorkspaceSidebar from "./components/WorkspaceSidebar.vue";
import ChatPanel from "./components/ChatPanel.vue";
import DocumentsPanel from "./components/DocumentsPanel.vue";
import AuthDialog from "./components/AuthDialog.vue";
import CreateLibraryDialog from "./components/CreateLibraryDialog.vue";

const {
    user, libraries, library, documents, uploading, messages, streaming, question, chatStatus,
    chatError, notice, authBusy, authError, createBusy, createError, refreshLibraries, selectLibrary,
    refreshDocuments, uploadFiles, logIn, logOut, createLibrary, askQuestion, stopAnswer, newChat,
    conversations, conversationId, historyLoading, selectConversation
} = useWorkspace(() => {
    createDialog.value?.close();
    showAuth();
});

const view = ref("chat");
const drawerOpen = ref(false);
const menu = ref(null);
const authDialog = ref(null);
const createDialog = ref(null);
const chatPanel = ref(null);
const documentsPanel = ref(null);
const title = computed(() => view.value === "chat" ? "知识库问答" : "文档管理");
const description = computed(() => view.value === "chat"
    ? "从你的文档中检索信息，生成有依据的回答。"
    : "上传资料，查看文档的索引状态。");
let afterAuth = null;

function showAuth(action = null) {
    afterAuth = action;
    authDialog.value.open();
}

function showCreate() {
    drawerOpen.value = false;
    if (!user.value) {
        showAuth(showCreate);
        return;
    }
    createDialog.value.open();
}

function needLibrary(action) {
    if (!user.value) {
        showAuth(() => needLibrary(action));
    } else if (!library.value) {
        showCreate();
    } else {
        action();
    }
}

async function submitAuth(credentials, registering) {
    if (await logIn(credentials, registering, () => authDialog.value.setMode("login"))) {
        const next = afterAuth;
        afterAuth = null;
        authDialog.value.close();
        await refreshLibraries();
        if (user.value) next?.();
    }
}

async function submitLibrary(fields) {
    if (await createLibrary(fields)) createDialog.value.close();
}

function changeView(nextView) {
    view.value = nextView;
    drawerOpen.value = false;
}

function chooseLibrary(nextLibrary) {
    drawerOpen.value = false;
    if (nextLibrary.id !== library.value?.id) selectLibrary(nextLibrary);
}

function closeDrawer() {
    drawerOpen.value = false;
    menu.value?.focus();
}

function onEscape(event) {
    if (event.key === "Escape" && drawerOpen.value && !document.querySelector("dialog[open]")) closeDrawer();
}

function handleNewChat() {
    needLibrary(() => {
        newChat();
        chatPanel.value.focusQuestion();
    });
}

onMounted(() => {
    document.addEventListener("keydown", onEscape);
    refreshLibraries();
});
onBeforeUnmount(() => document.removeEventListener("keydown", onEscape));
</script>

<template>
    <div class="layout">
        <WorkspaceSidebar :user="user" :libraries="libraries" :selected-id="library?.id" :view="view" :open="drawerOpen"
                          @view="changeView" @select="chooseLibrary" @create="showCreate"
                          @logout="drawerOpen = false; logOut()" />
        <button v-show="drawerOpen" class="mobile-overlay" type="button" aria-label="关闭导航" @click="closeDrawer"></button>
        <div class="main-shell">
            <header class="topbar">
                <div class="breadcrumbs">
                    <button ref="menu" class="icon-button mobile-menu" type="button" aria-controls="sidebar"
                            :aria-expanded="drawerOpen" aria-label="打开导航" @click="drawerOpen = !drawerOpen"><AppIcon name="menu" /></button>
                    <span class="crumb-root">工作台</span><AppIcon class="crumb-separator" name="chevron" /><strong>{{ title }}</strong>
                </div>
                <div class="top-actions">
                    <button class="button button-quiet" type="button" @click="showCreate"><AppIcon name="plus" />新建知识库</button>
                    <button v-if="!user" class="button button-primary" type="button" @click="showAuth()">登录 / 注册<AppIcon name="arrow" /></button>
                </div>
            </header>
            <main class="workspace">
                <WorkspaceHero :title="title" :description="description" />
                <div class="workspace-grid" :class="{ 'documents-view': view === 'documents' }">
                    <ChatPanel v-show="view === 'chat'" ref="chatPanel" v-model:question="question"
                               :library="library" :signed-in="!!user" :messages="messages" :streaming="streaming"
                               :status="chatStatus" :has-error="chatError"
                               :conversations="conversations" :conversation-id="conversationId" :history-loading="historyLoading"
                               @ask="text => needLibrary(() => askQuestion(text))" @stop="stopAnswer" @new-chat="handleNewChat"
                               @select-conversation="selectConversation" />
                    <DocumentsPanel ref="documentsPanel" :library="library" :documents="documents" :uploading="uploading"
                                    @pick="needLibrary(() => documentsPanel.chooseFiles())"
                                    @upload="files => needLibrary(() => uploadFiles(files))"
                                    @refresh="needLibrary(() => refreshDocuments(library.id, true))" />
                </div>
            </main>
        </div>
    </div>
    <AuthDialog ref="authDialog" :busy="authBusy" :error="authError"
                @submit="submitAuth" @cancel="afterAuth = null" @clear-error="authError = ''" />
    <CreateLibraryDialog ref="createDialog" :busy="createBusy" :error="createError"
                         @submit="submitLibrary" @clear-error="createError = ''" />
    <div v-if="notice" class="toast" role="status" :data-kind="notice.kind">{{ notice.message }}</div>
</template>
