import { computed, onScopeDispose, ref } from "vue";
import { createApi, readSse } from "../api.js";
import { readStorage, writeStorage } from "../storage.js";

const SESSION_KEY = "knowhub.session";
const CHAT_HINT = "Enter 发送 · Shift + Enter 换行";
const NEW_CHAT = "new";

export function useWorkspace(onSessionExpired) {
    // ref 保存会随操作变化的数据。Vue 会在值变化时重新渲染用到它的模板。
    const user = ref(readStorage(sessionStorage, SESSION_KEY));
    const libraries = ref([]);
    const library = ref(null);
    const documents = ref([]);
    const conversations = ref([]);
    const conversationId = ref(null);
    const historyLoading = ref(false);
    const messages = ref([]);
    const question = ref("");
    const streaming = ref(false);
    const chatStatus = ref(CHAT_HINT);
    const chatError = ref(false);
    const notice = ref(null);
    const authBusy = ref(false);
    const authError = ref("");
    const createBusy = ref(false);
    const createError = ref("");
    const uploadLibrary = ref(null);
    const uploading = computed(() => library.value != null && uploadLibrary.value === library.value.id);

    let stream = null;
    let nextMessageId = 0;
    let historyRequest = 0;
    let conversationListRequest = 0;
    let documentPoll;
    let documentRequest = 0;
    let noticeTimer;

    const api = createApi(() => user.value, () => {
        clearSession();
        onSessionExpired();
    });

    function preference(key) {
        return "knowhub." + user.value.userId + "." + key;
    }

    function notify(message, kind = "success") {
        notice.value = { message, kind };
        clearTimeout(noticeTimer);
        noticeTimer = setTimeout(() => { notice.value = null; }, 4200);
    }

    function stopAnswer() {
        stream?.abort();
    }

    function clearChat() {
        stopAnswer();
        stream = null;
        historyRequest++;
        historyLoading.value = false;
        streaming.value = false;
        messages.value = [];
        conversationId.value = null;
        chatStatus.value = CHAT_HINT;
        chatError.value = false;
    }

    function stopDocumentPolling() {
        clearTimeout(documentPoll);
        documentRequest++;
    }

    function clearSession() {
        clearChat();
        stopDocumentPolling();
        conversationListRequest++;
        user.value = null;
        libraries.value = [];
        library.value = null;
        documents.value = [];
        conversations.value = [];
        question.value = "";
        uploadLibrary.value = null;
        writeStorage(sessionStorage, SESSION_KEY, null);
    }

    function logOut() {
        clearSession();
        notify("已退出登录");
    }

    async function logIn(credentials, registering, onRegistered) {
        if (authBusy.value) return false;
        authBusy.value = true;
        authError.value = "";
        try {
            if (registering) {
                await api("/api/auth/register", { method: "POST", body: credentials });
                onRegistered();
            }
            user.value = await api("/api/auth/login", { method: "POST", body: credentials });
            writeStorage(sessionStorage, SESSION_KEY, user.value);
            notify("已登录");
            return true;
        } catch (error) {
            authError.value = error.message;
            return false;
        } finally {
            authBusy.value = false;
        }
    }

    async function refreshLibraries() {
        const session = user.value;
        if (!session) return;
        try {
            const result = await api("/api/kb");
            if (session !== user.value) return;
            libraries.value = result;
            const preferred = library.value?.id ?? readStorage(localStorage, preference("library"));
            const selected = result.find((item) => item.id === preferred) ?? result[0] ?? null;
            if (selected?.id !== library.value?.id) selectLibrary(selected);
            else library.value = selected;
        } catch (error) {
            if (session === user.value) notify(error.message, "error");
        }
    }

    function selectLibrary(selected) {
        clearChat();
        stopDocumentPolling();
        conversationListRequest++;
        documents.value = [];
        conversations.value = [];
        library.value = selected;
        writeStorage(localStorage, preference("library"), selected?.id ?? null);
        if (!selected) return;
        refreshDocuments(selected.id);
        loadConversations(selected.id, true);
    }

    async function loadConversations(id, restore = false) {
        const listRequest = ++conversationListRequest;
        const activeHistoryRequest = historyRequest;
        const isCurrent = () => listRequest === conversationListRequest && library.value?.id === id;
        if (restore) historyLoading.value = true;
        try {
            const result = await api("/api/chat/conversations?knowledgeBaseId=" + encodeURIComponent(id));
            if (!isCurrent()) return;
            conversations.value = result;
            if (restore && activeHistoryRequest === historyRequest) {
                const previous = readStorage(localStorage, preference("conversation." + id));
                // 保留当前浏览器的选择。首次打开时从后端选最近创建的会话。
                if (previous !== NEW_CHAT) {
                    const selected = result.find((item) => item.id === previous) ?? result[0];
                    if (selected) await restoreConversation(id, selected.id);
                }
            }
        } catch (error) {
            if (isCurrent()) notify("加载历史会话失败：" + error.message, "error");
        } finally {
            if (restore && isCurrent() && activeHistoryRequest === historyRequest) historyLoading.value = false;
        }
    }

    async function createLibrary(body) {
        const session = user.value;
        if (!session || createBusy.value) return false;
        createBusy.value = true;
        createError.value = "";
        try {
            const created = await api("/api/kb", { method: "POST", body });
            if (session !== user.value) return false;
            libraries.value = [created, ...libraries.value];
            selectLibrary(created);
            notify("知识库已创建");
            return true;
        } catch (error) {
            if (session === user.value) createError.value = error.message;
            return false;
        } finally {
            createBusy.value = false;
        }
    }

    async function refreshDocuments(id, announce = false) {
        const request = ++documentRequest;
        clearTimeout(documentPoll);
        const isCurrent = () => request === documentRequest && library.value?.id === id;
        try {
            const result = await api("/api/kb/" + id + "/documents");
            if (!isCurrent()) return;
            documents.value = result;
            if (result.some((doc) => doc.status === 0 || doc.status === 1)) {
                documentPoll = setTimeout(() => refreshDocuments(id), 2500);
            }
            if (announce) notify("文档列表已刷新");
        } catch (error) {
            if (isCurrent()) notify(error.message, "error");
        }
    }

    async function uploadFiles(files) {
        if (!files.length || uploadLibrary.value !== null) return;
        const session = user.value;
        const id = library.value.id;
        const mimeTypes = { pdf: "application/pdf", md: "text/markdown", txt: "text/plain" };
        uploadLibrary.value = id;
        let uploaded = 0;
        const failures = [];

        try {
            for (const file of files) {
                if (session !== user.value) break;
                const extension = file.name.match(/\.(pdf|md|txt)$/i)?.[1].toLowerCase();
                if (!extension || file.size === 0 || file.size > 50 * 1024 ** 2) {
                    failures.push(file.name + " 的类型或大小不符合要求");
                    continue;
                }

                const name = file.name.replace(/\.[^.]+$/, "." + extension);
                const body = new FormData();
                body.append("file", new File([file], name, { type: mimeTypes[extension] }));
                try {
                    await api("/api/kb/" + id + "/documents", { method: "POST", body });
                    uploaded++;
                } catch (error) {
                    failures.push(file.name + " · " + error.message);
                }
            }
            if (session === user.value && uploaded && library.value?.id === id) await refreshDocuments(id);
            if (session !== user.value) return;
            if (failures.length) notify(failures.join("；"), "error");
            else if (uploaded) notify("已上传 " + uploaded + " 份文档");
        } finally {
            if (session === user.value) uploadLibrary.value = null;
        }
    }

    function makeMessage(role, content, pending = false) {
        return { id: ++nextMessageId, role, content, pending };
    }

    async function restoreConversation(id, previous) {
        const request = ++historyRequest;
        conversationId.value = previous;
        historyLoading.value = true;
        const isCurrent = () => request === historyRequest && library.value?.id === id;
        try {
            const history = await api("/api/chat/history?conversationId=" + encodeURIComponent(previous));
            if (isCurrent()) {
                messages.value = history.map((message) => makeMessage(message.role, message.content));
                writeStorage(localStorage, preference("conversation." + id), previous);
            }
        } catch (error) {
            if (isCurrent()) {
                conversationId.value = null;
                notify(error.message, "error");
            }
        } finally {
            if (isCurrent()) historyLoading.value = false;
        }
    }

    function selectConversation(id) {
        if (stream || !library.value || !conversations.value.some((item) => item.id === id)) return;
        clearChat();
        restoreConversation(library.value.id, id);
    }

    function newChat() {
        clearChat();
        question.value = "";
        writeStorage(localStorage, preference("conversation." + library.value.id), NEW_CHAT);
    }

    async function askQuestion(text) {
        if (stream || historyLoading.value) return;
        historyRequest++;
        const id = library.value.id;
        const body = { knowledgeBaseId: id, question: text, conversationId: conversationId.value };
        const controller = new AbortController();
        stream = controller;
        streaming.value = true;
        question.value = "";
        messages.value.push(makeMessage("user", text), makeMessage("assistant", "正在检索文档…", true));
        const answer = messages.value.at(-1);
        chatStatus.value = "正在生成回答，点击发送按钮可停止接收";
        chatError.value = false;

        let received = "";
        let finished = false;
        try {
            const response = await api("/api/chat", {
                method: "POST", body, accept: "text/event-stream", signal: controller.signal
            });
            await readSse(response, (event) => {
                if (stream !== controller) return;
                if (event.conversationId) {
                    conversationId.value = event.conversationId;
                    writeStorage(localStorage, preference("conversation." + id), event.conversationId);
                }
                if (typeof event.content === "string" && event.content.length) {
                    received += event.content;
                    answer.content = received;
                    answer.pending = false;
                }
                if (event.done) finished = true;
            });
            if (stream !== controller) return;
            if (!finished) throw new Error("回答连接提前结束，请重试。");
            if (!received) answer.content = "这次没有收到回答。";
            chatStatus.value = CHAT_HINT;
        } catch (error) {
            if (stream !== controller) return;
            const stopped = controller.signal.aborted;
            if (!received) answer.content = stopped ? "已停止接收回答。" : "生成回答失败。";
            chatStatus.value = stopped ? "已停止接收回答" : error.message;
            chatError.value = !stopped;
        } finally {
            if (stream === controller) {
                answer.pending = false;
                stream = null;
                streaming.value = false;
                if (body.conversationId == null) loadConversations(id);
            }
        }
    }

    onScopeDispose(() => {
        stopAnswer();
        stream = null;
        historyRequest++;
        conversationListRequest++;
        stopDocumentPolling();
        clearTimeout(noticeTimer);
    });

    return {
        user, libraries, library, documents, uploading, messages, streaming, question, chatStatus, chatError,
        notice, authBusy, authError, createBusy, createError, refreshLibraries, selectLibrary, refreshDocuments,
        uploadFiles, logIn, logOut, createLibrary, askQuestion, stopAnswer, newChat,
        conversations, conversationId, historyLoading, selectConversation
    };
}
