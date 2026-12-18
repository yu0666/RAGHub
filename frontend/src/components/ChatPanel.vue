<script setup>
import { computed, nextTick, ref, watch } from "vue";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
    library: Object,
    signedIn: Boolean,
    messages: Array,
    conversations: Array,
    conversationId: [Number, String],
    historyLoading: Boolean,
    streaming: Boolean,
    status: String,
    hasError: Boolean
});
const emit = defineEmits(["ask", "stop", "new-chat", "select-conversation"]);

// v-model 将输入框和状态绑定。父组件可以在请求开始或切换会话时清空它。
const question = defineModel("question", { type: String, required: true });
const thread = ref(null);
const input = ref(null);
const suggestions = [
    { label: "总结文档内容", text: "请总结知识库中主要文档的内容。" },
    { label: "提取关键信息", text: "请提取文档中的关键信息，并列出要点。" }
];
const emptyNote = computed(() => {
    if (!props.signedIn) return "登录后创建知识库，上传文档即可开始提问。";
    if (!props.library) return "创建或选择一个知识库，即可开始对话。";
    return "在这里提问，KnowHub 会从当前知识库检索相关资料。";
});
const buttonLabel = computed(() => props.streaming ? "停止接收" : "发送问题");

function submitQuestion() {
    const text = question.value.trim();
    if (text && !props.streaming && !props.historyLoading) emit("ask", text);
}

function onConversationChange(event) {
    const selected = props.conversations.find((item) => String(item.id) === event.target.value);
    if (selected) emit("select-conversation", selected.id);
}

function onEnter(event) {
    if (event.shiftKey || event.isComposing) return;
    event.preventDefault();
    submitQuestion();
}

function useSuggestion(text) {
    question.value = text;
    input.value?.focus();
}

watch(
    [() => props.messages.length, () => props.messages.at(-1)?.content],
    async ([length], [oldLength]) => {
        const element = thread.value;
        if (!element) return;
        const nearBottom = element.scrollHeight - element.scrollTop - element.clientHeight < 70;
        // 等待 Vue 将新消息绘制到 DOM，再读取最新的滚动高度。
        if (length !== oldLength || nearBottom) {
            await nextTick();
            element.scrollTop = element.scrollHeight;
        }
    },
    { flush: "pre" }
);

watch(() => props.streaming, async (streaming) => {
    if (!streaming) {
        await nextTick();
        if (input.value?.getClientRects().length) input.value.focus();
    }
});

async function focusQuestion() {
    await nextTick();
    input.value?.focus();
}
defineExpose({ focusQuestion });
</script>

<template>
    <section class="panel chat-panel" aria-labelledby="chat-title">
        <header class="panel-header">
            <div class="panel-heading">
                <span class="heading-icon"><AppIcon name="chat" /></span>
                <div><h2 id="chat-title">知识库对话</h2><p>{{ library?.name || "请选择一个知识库" }}</p></div>
            </div>
            <button class="button button-outline button-small" type="button" @click="emit('new-chat')">
                <AppIcon name="plus" />新对话
            </button>
        </header>
        <div v-if="conversations.length" class="chat-history-picker">
            <label for="chat-history">历史会话</label>
            <select id="chat-history" :value="conversationId ?? ''" :disabled="streaming || historyLoading" @change="onConversationChange">
                <option value="" disabled>选择历史会话</option>
                <option v-for="conversation in conversations" :key="conversation.id" :value="conversation.id">
                    {{ conversation.title || "未命名会话" }}
                </option>
            </select>
        </div>
        <div ref="thread" class="chat-thread">
            <p v-if="historyLoading" class="chat-history-status" role="status">正在加载聊天记录…</p>
            <div v-else-if="!messages.length" class="chat-empty">
                <span class="empty-symbol"><AppIcon name="spark" /></span>
                <h3>你想了解什么？</h3>
                <p>{{ emptyNote }}</p>
                <div class="suggestions" aria-label="示例问题">
                    <button v-for="suggestion in suggestions" :key="suggestion.label" type="button"
                            @click="useSuggestion(suggestion.text)">
                        {{ suggestion.label }}<AppIcon name="diagonal" />
                    </button>
                </div>
            </div>
            <div v-else class="messages" role="log" aria-label="对话消息">
                <article v-for="message in messages" :key="message.id" class="message" :class="{ 'message-user': message.role === 'user' }">
                    <span class="message-avatar"><AppIcon :name="message.role === 'user' ? 'user' : 'spark'" /></span>
                    <div>
                        <h3>{{ message.role === "user" ? "你" : "KnowHub" }}</h3>
                        <p :class="{ 'message-pending': message.pending }">{{ message.content }}</p>
                    </div>
                </article>
            </div>
        </div>
        <form class="question-form" @submit.prevent="submitQuestion">
            <div class="composer">
                <textarea ref="input" v-model="question" name="question" rows="2" maxlength="2000"
                          aria-label="输入问题" placeholder="输入你想了解的问题…" :disabled="streaming" @keydown.enter="onEnter"></textarea>
                <div class="composer-footer">
                    <span class="composer-scope"><AppIcon name="layers" /><span>{{ library?.name || "未选择知识库" }}</span></span>
                    <button class="send-button" :type="streaming ? 'button' : 'submit'" :aria-label="buttonLabel" :title="buttonLabel"
                            :disabled="historyLoading"
                            @click="streaming && emit('stop')">
                        <AppIcon :name="streaming ? 'stop' : 'send'" />
                    </button>
                </div>
            </div>
            <div class="composer-hint"><span role="status" :class="{ 'error-text': hasError }">{{ status }}</span></div>
        </form>
    </section>
</template>
