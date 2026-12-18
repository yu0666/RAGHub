<script setup>
import { ref } from "vue";
import AppIcon from "./AppIcon.vue";

defineProps({
    library: Object,
    documents: Array,
    uploading: Boolean
});
const emit = defineEmits(["pick", "upload", "refresh"]);
const filePicker = ref(null);
const dragging = ref(false);
const statuses = ["等待处理", "索引中", "已就绪", "索引失败"];

function chooseFiles() {
    filePicker.value.click();
}
defineExpose({ chooseFiles });

function onFileChange(event) {
    emit("upload", Array.from(event.target.files));
    event.target.value = "";
}

function onDrop(event) {
    dragging.value = false;
    emit("upload", Array.from(event.dataTransfer.files));
}

function fileName(name) {
    return (name || "未命名文档").replace(/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}_/i, "");
}

function formatFileSize(bytes) {
    if (!bytes) return "0 B";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 ** 2) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1024 ** 2).toFixed(1) + " MB";
}
</script>

<template>
    <section class="panel documents-panel" aria-labelledby="docs-title">
        <header class="panel-header">
            <div class="panel-heading">
                <span class="heading-icon"><AppIcon name="file" /></span>
                <div><h2 id="docs-title">知识库文档</h2><p>{{ documents.length }} 份文档</p></div>
            </div>
            <button class="icon-button refresh-button" type="button" aria-label="刷新文档" title="刷新文档" @click="emit('refresh')">
                <AppIcon name="refresh" />
            </button>
        </header>
        <div class="documents-body">
            <button class="upload-area" :class="{ dragging: dragging && !uploading }" :disabled="uploading" type="button"
                    @click="emit('pick')" @dragover.prevent="dragging = true" @dragleave="dragging = false" @drop.prevent="onDrop">
                <span class="upload-symbol"><AppIcon name="upload" /></span>
                <strong>{{ uploading ? "正在上传文档…" : "点击或拖拽上传文档" }}</strong>
                <small>支持 PDF、Markdown、TXT · 单文件 50 MB</small>
            </button>
            <input ref="filePicker" type="file" multiple accept=".pdf,.md,.txt" hidden @change="onFileChange">
            <div class="docs-list-header"><span>文件列表</span><span>索引状态</span></div>
            <ul class="doc-list" aria-label="文档列表">
                <li v-for="doc in documents" :key="doc.id">
                    <span class="doc-file-icon"><AppIcon name="file" /></span>
                    <div class="doc-info">
                        <strong>{{ fileName(doc.fileName) }}</strong>
                        <small>{{ formatFileSize(doc.fileSize) }}<template v-if="doc.chunkCount"> · {{ doc.chunkCount }} 个片段</template></small>
                        <small v-if="doc.errorMsg" class="document-error">{{ doc.errorMsg }}</small>
                    </div>
                    <span class="doc-state" :data-status="doc.status">{{ statuses[doc.status] || "未知" }}</span>
                </li>
            </ul>
            <div v-if="!documents.length" class="docs-empty">
                <AppIcon name="archive" />
                <p>暂无文档</p>
                <small>{{ library ? "上传 PDF、Markdown 或 TXT 文档。" : "选择知识库后，可以在这里上传资料。" }}</small>
            </div>
        </div>
    </section>
</template>
