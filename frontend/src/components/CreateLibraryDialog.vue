<script setup>
import { ref } from "vue";
import AppIcon from "./AppIcon.vue";

const props = defineProps({ busy: Boolean, error: String });
const emit = defineEmits(["submit", "clear-error"]);
const dialog = ref(null);
const nameInput = ref(null);
const name = ref("");
const description = ref("");
const validationError = ref("");

function open() {
    if (dialog.value.open) return;
    name.value = "";
    description.value = "";
    validationError.value = "";
    emit("clear-error");
    dialog.value.showModal();
    nameInput.value.focus();
}

function close() {
    dialog.value.close();
}

function cancel() {
    if (!props.busy) close();
}
defineExpose({ open, close });

function submit() {
    if (props.busy) return;
    if (!name.value.trim()) {
        validationError.value = "请输入知识库名称。";
        emit("clear-error");
        return;
    }
    validationError.value = "";
    emit("submit", { name: name.value.trim(), description: description.value.trim() });
}
</script>

<template>
    <dialog ref="dialog" class="modal" aria-labelledby="create-title" @cancel.prevent="cancel">
        <button class="icon-button modal-close" type="button" aria-label="关闭" :disabled="busy" @click="cancel"><AppIcon name="close" /></button>
        <span class="heading-icon modal-mark"><AppIcon name="folder" /></span>
        <h2 id="create-title">新建知识库</h2>
        <p class="modal-note">为一组文档创建独立的问答空间。</p>
        <form @submit.prevent="submit">
            <label for="library-name">知识库名称</label>
            <input id="library-name" ref="nameInput" v-model="name" name="name" required maxlength="100" placeholder="例如：实习学习资料">
            <label for="library-description">描述 <span>选填</span></label>
            <textarea id="library-description" v-model="description" name="description" rows="3" maxlength="500" placeholder="填写知识库的用途"></textarea>
            <p v-if="validationError || error" class="form-error" role="alert">{{ validationError || error }}</p>
            <button class="button button-primary modal-submit" type="submit" :disabled="busy">
                创建知识库<AppIcon name="arrow" />
            </button>
        </form>
    </dialog>
</template>
