<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import AppIcon from "./AppIcon.vue";

defineProps({ title: String, description: String });
const art = ref(null);
let observer;

function drawHero() {
    const canvas = art.value;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = width * scale;
    canvas.height = height * scale;
    const context = canvas.getContext("2d");
    context.scale(scale, scale);

    const glow = context.createRadialGradient(width * .84, height * .37, 4, width * .84, height * .37, width * .55);
    glow.addColorStop(0, "#6a895343");
    glow.addColorStop(.68, "#6a89530c");
    glow.addColorStop(1, "#6a895300");
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    const artWidth = Math.min(width * .64, 760);
    const start = width - artWidth;
    const fade = context.createLinearGradient(start, 0, width, 0);
    fade.addColorStop(0, "#b6d99100");
    fade.addColorStop(.44, "#c2e6a080");
    fade.addColorStop(.75, "#b9daa294");
    fade.addColorStop(1, "#a8d49b24");
    context.strokeStyle = fade;
    context.lineWidth = .8;
    for (let line = 0; line < 35; line++) {
        const offset = line / 34;
        context.beginPath();
        for (let point = 0; point <= 150; point++) {
            const x = point / 150;
            const rise = Math.exp(-((x - .75) ** 2) * 18);
            const folds = Math.sin(x * 12 + offset * 4.3) * height * .075;
            const firstRidge = Math.exp(-((x - .33) ** 2) * 44) * height * .24;
            const y = height * (.04 + offset * 1.19) + firstRidge * (offset - .16)
                - rise * height * (.22 + .22 * Math.cos(offset * 4.1)) + folds;
            if (point === 0) context.moveTo(start + x * artWidth, y);
            else context.lineTo(start + x * artWidth, y);
        }
        context.stroke();
    }

    for (let row = 0; row < 8; row++) {
        for (let column = 0; column < 22; column++) {
            const light = ((column * 17 + row * 5) % 13) / 13;
            context.fillStyle = (column + 1) % 11 === row ? "#caefa5bb" : "rgba(209,236,182," + (light * .19) + ")";
            context.fillRect(start + (column + 1) * artWidth / 23, (row + 1) * height / 9, 1.25, 1.25);
        }
    }
}

onMounted(() => {
    observer = new ResizeObserver(drawHero);
    observer.observe(art.value);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
    <section class="hero" aria-labelledby="page-title">
        <canvas id="hero-art" ref="art" aria-hidden="true"></canvas>
        <div class="hero-copy">
            <div class="hero-label"><AppIcon name="spark" /> KNOWHUB WORKSPACE</div>
            <h1 id="page-title">{{ title }}</h1>
            <p>{{ description }}</p>
        </div>
    </section>
</template>
