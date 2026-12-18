export function createApi(getSession, expireSession) {
    return async function api(path, { body, method = "GET", accept, signal } = {}) {
        const headers = {};
        const session = getSession();
        if (session) headers.Authorization = "Bearer " + session.token;
        if (accept) headers.Accept = accept;
        if (body && !(body instanceof FormData)) {
            headers["Content-Type"] = "application/json";
            body = JSON.stringify(body);
        }

        const response = await fetch(path, { method, headers, body, signal });
        if (!path.startsWith("/api/auth/") && [401, 403].includes(response.status)) {
            if (session && session === getSession()) expireSession();
            throw new Error("登录已过期，请重新登录。");
        }
        if (response.ok && accept === "text/event-stream" && response.headers.get("content-type")?.includes(accept)) {
            return response;
        }
        const result = await response.json().catch(() => null);
        if (!response.ok || !result || (result.code != null && result.code !== 200)) {
            throw new Error(result?.message || "请求失败，请稍后重试。");
        }
        return Array.isArray(result) ? result : result.data;
    };
}

export async function readSse(response, receive) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    try {
        for (;;) {
            const { value, done } = await reader.read();
            buffer += decoder.decode(value, { stream: !done });

            // 网络分块可能截断一条 SSE 消息。保留最后一段，等下一次读取补齐。
            const events = buffer.split(/\r?\n\r?\n/);
            buffer = events.pop();
            if (done && buffer.trim()) events.push(buffer);
            for (const event of events) {
                const data = event.split(/\r?\n/)
                    .filter((line) => line.startsWith("data:"))
                    .map((line) => line.slice(5).replace(/^ /, ""))
                    .join("\n");
                if (data) receive(JSON.parse(data));
            }
            if (done) break;
        }
    } finally {
        reader.releaseLock();
    }
}
