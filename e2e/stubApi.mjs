import { createServer } from "node:http";

// Characters that break when a link is decoded too many or too few times.
export const CONFIRMATION = { userId: "e2e-user", code: "a+b/c=100%25 d&e" };

const legalDocument = (name) => ({
    id: `e2e-${name}`,
    version: "1.0.0-e2e",
    createdAtUtc: "2026-01-01T00:00:00Z",
    summary: `Summary of the **${name}** document.`,
    content: [
        `# E2E ${name} heading`,
        "A paragraph with **bold text** and a [sample link](https://example.com).",
        "- First bullet\n- Second bullet",
        "1. First step\n2. Second step",
    ].join("\n\n"),
});

export const startStubApi = (port) =>
    new Promise((resolve, reject) => {
        const server = createServer((request, response) => {
            const url = new URL(request.url, "http://localhost");
            const send = (status, body) => {
                console.log(`[stub] ${request.method} ${url.pathname} ${status}`);
                response.writeHead(status, { "Content-Type": "application/json" });
                response.end(JSON.stringify(body));
            };

            switch (`${request.method} ${url.pathname}`) {
                case "GET /api/version":
                    return send(200, { version: "1.0.0" });
                case "GET /api/v1/legal/terms":
                    return send(200, legalDocument("terms"));
                case "GET /api/v1/legal/privacy":
                    return send(200, legalDocument("privacy"));
                case "POST /api/v1/auth/confirmEmail": {
                    const matches =
                        url.searchParams.get("userId") === CONFIRMATION.userId &&
                        url.searchParams.get("code") === CONFIRMATION.code;
                    return send(matches ? 200 : 400, {});
                }
                default:
                    return send(404, {});
            }
        });
        server.once("error", reject);
        server.listen(port, () => resolve(server));
    });
