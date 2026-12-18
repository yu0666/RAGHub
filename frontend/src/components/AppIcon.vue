<script setup>
defineProps({ name: { type: String, required: true } });

const strokes = {
    layers: "M2 7 12 2 22 7 12 12Z M2 12l10 5 10-5 M2 17l10 5 10-5",
    chat: "M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z M7 9h10 M7 13h6",
    folder: "M3 6h6l2 3h10v11H3Z M3 6V4h6l2 2h9v3",
    plus: "M12 5v14 M5 12h14",
    code: "M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16",
    external: "M13 4h7v7 M20 4l-9 9 M10 5H4v15h15v-6",
    user: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-2a8 8 0 0 1 16 0v2",
    logout: "M10 4H4v16h6 M9 12h12 M17 8l4 4-4 4",
    menu: "M4 6h16 M4 12h16 M4 18h16",
    chevron: "M9 6l6 6-6 6",
    arrow: "M4 12h15 M14 7l5 5-5 5",
    spark: "M10 2l2.5 6.5L19 11l-6.5 2.5L10 20l-2.5-6.5L1 11l6.5-2.5Z M19 2v6 M16 5h6 M20 16v5 M17.5 18.5h5",
    diagonal: "M6 18 18 6 M7 6h11v11",
    send: "M12 19V5 M6 11l6-6 6 6",
    file: "M5 3h10l4 4v14H5Z M14 3v5h5 M8 12h8 M8 16h6",
    refresh: "M20 6v5h-5 M20 11a8 8 0 1 0-1 6 M20 6l-1 3",
    upload: "M12 16V3 M7 8l5-5 5 5 M4 15v6h16v-6",
    archive: "M3 7h18v13H3Z M2 3h20v4H2Z M9 12h6",
    close: "M6 6l12 12 M18 6 6 18",
    stop: "M6 6h12v12H6Z"
};
</script>

<template>
    <i :data-icon="name" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"
             stroke-linecap="round" stroke-linejoin="round" focusable="false">
            <path :d="strokes[name]" />
        </svg>
    </i>
</template>
