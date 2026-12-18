<script setup>
import { computed, ref } from "vue";
import AppIcon from "./AppIcon.vue";

const props = defineProps({ busy: Boolean, error: String });
const emit = defineEmits(["submit", "cancel", "clear-error"]);
const dialog = ref(null);
const usernameInput = ref(null);
const mode = ref("login");
const username = ref("");
const password = ref("");
const validationError = ref("");
const registering = computed(() => mode.value === "register");

function setMode(nextMode) {
    mode.value = nextMode;
    validationError.value = "";
    emit("clear-error");
}

function open() {
    if (!dialog.value.open) {
        username.value = "";
        password.value = "";
        setMode("login");
        dialog.value.showModal();
    }
    usernameInput.value.focus();
}

function close() {
    dialog.value.close();
    password.value = "";
}

function cancel() {
    if (props.busy) return;
    close();
    emit("cancel");
}
defineExpose({ open, close, setMode });

function submit() {
    if (props.busy) return;
    const name = username.value.trim();
    const secret = password.value;
    if (!name || !secret || (registering.value && (name.length < 3 || secret.length < 6 || secret.length > 50))) {
        validationError.value = registering.value
            ? "请输入符合长度要求的用户名和密码。"
            : "请输入用户名和密码。";
        emit("clear-error");
        return;
    }
    validationError.value = "";
    emit("submit", { username: name, password: secret }, registering.value);
}
</script>

<template>
    <dialog ref="dialog" class="modal" aria-labelledby="auth-title" @cancel.prevent="cancel">
        <button class="icon-button modal-close" type="button" aria-label="关闭" :disabled="busy" @click="cancel"><AppIcon name="close" /></button>
        <span class="brand-mark modal-mark"><AppIcon name="layers" /></span>
        <h2 id="auth-title">{{ registering ? "注册 KnowHub" : "登录 KnowHub" }}</h2>
        <p class="modal-note">{{ registering ? "用户名 3–50 个字符，密码 6–50 个字符。" : "登录以访问你的知识库和对话。" }}</p>
        <div class="auth-switch" aria-label="账号操作">
            <button type="button" :class="{ selected: !registering }" :aria-pressed="!registering" :disabled="busy" @click="setMode('login')">登录</button>
            <button type="button" :class="{ selected: registering }" :aria-pressed="registering" :disabled="busy" @click="setMode('register')">注册</button>
        </div>
        <form @submit.prevent="submit">
            <label for="username">用户名</label>
            <input id="username" ref="usernameInput" v-model="username" name="username" autocomplete="username" required maxlength="50" placeholder="输入用户名">
            <label for="password">密码</label>
            <input id="password" v-model="password" name="password" type="password" :autocomplete="registering ? 'new-password' : 'current-password'" required placeholder="输入密码">
            <p v-if="validationError || error" class="form-error" role="alert">{{ validationError || error }}</p>
            <button class="button button-primary modal-submit" type="submit" :disabled="busy">
                {{ registering ? "注册并登录" : "登录" }}<AppIcon name="arrow" />
            </button>
        </form>
    </dialog>
</template>
