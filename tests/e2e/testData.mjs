// Removes the data that the journey creates. Everything else on the account stays untouched.
const PREFIX = "E2E ";
// The backend's default limit for one user.
const MAX_BROKERS = 2;

export class TestData {
    #address;
    #credentials;
    #token;

    constructor(address) {
        this.#address = address;
    }

    async signIn(email, password) {
        const response = await this.#send("POST", "v1/auth/login", { email, password });
        if (!response.ok) throw new Error(`The test account cannot sign in (${response.status}).`);
        this.#credentials = { email, password };
        this.#token = (await response.json()).accessToken;
    }

    async cleanUp() {
        for (const home of await this.#list("v2/homes")) {
            if (!home.permissions.owns || !home.name.startsWith(PREFIX)) continue;
            // The backend keeps a deleted home's automations and cannot list them afterwards,
            // so they go first.
            for (const automation of await this.#list(`v1/automations/display?homeId=${home.id}`))
                await this.#remove(`v1/automations/${automation.id}`);
            // The backend removes the home's rooms, devices and dashboards with it.
            await this.#remove(`v1/homes/${home.id}`);
        }
        for (const broker of await this.#list("v2/datasources/brokers")) {
            if (!broker.name.startsWith(PREFIX)) continue;
            // A broker without a running client answers with an error, which is fine here.
            await this.#request("DELETE", `v1/datasources/brokers/${broker.id}/clients`);
            await this.#remove(`v1/datasources/brokers/${broker.id}`);
        }
    }

    async requireSpace() {
        const homes = await this.#list("v2/homes");
        if (homes.length) {
            throw new Error(
                `The journey needs an account without homes, but this one has: ${homes.map((home) => home.name).join(", ")}. Nothing was deleted.`,
            );
        }
        const brokers = await this.#list("v2/datasources/brokers");
        if (brokers.length >= MAX_BROKERS) {
            throw new Error(
                `The journey needs a free data source, but the account already has ${brokers.length}. Nothing was deleted.`,
            );
        }
    }

    async #list(path) {
        const query = `${path.includes("?") ? "&" : "?"}page=1&size=1000`;
        const response = await this.#request("GET", `${path}${query}`);
        if (!response.ok) throw new Error(`GET ${path} failed (${response.status}).`);
        return (await response.json()).items;
    }

    async #remove(path) {
        const response = await this.#request("DELETE", path);
        if (!response.ok && response.status !== 404) {
            throw new Error(`DELETE ${path} failed (${response.status}).`);
        }
    }

    async #request(method, path, body) {
        const response = await this.#send(method, path, body);
        if (response.status !== 401) return response;
        // The journey takes longer than an access token is valid.
        await this.signIn(this.#credentials.email, this.#credentials.password);
        return this.#send(method, path, body);
    }

    #send(method, path, body) {
        return fetch(new URL(`/api/${path}`, this.#address), {
            method,
            headers: {
                "Content-Type": "application/json",
                ...(this.#token && { Authorization: `Bearer ${this.#token}` }),
            },
            body: body && JSON.stringify(body),
            signal: AbortSignal.timeout(30_000),
        });
    }
}
