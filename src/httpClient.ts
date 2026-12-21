export interface HttpClientOptions {
    apiKey: string;
    baseUrl?: string;
}

export class ServiceDiscontinuedError extends Error {
    readonly status = 410;
    readonly code = "service_discontinued";

    constructor() {
        super("The API service has been permanently discontinued.");
        this.name = "ServiceDiscontinuedError";
    }
}

export class HttpClient {
    private apiKey: string;
    private baseUrl: string;

    constructor({ apiKey, baseUrl = "https://api.twitterapi.io" }: HttpClientOptions) {
        this.apiKey = apiKey;
        this.baseUrl = baseUrl;
    }

    async request<T>(path: string, init: RequestInit = {}): Promise<T> {
        const response = await fetch(`${this.baseUrl}${path}`, {
            ...init,
            headers: {
                ...(init.headers ?? {}),
                "X-API-Key": this.apiKey,
            },
        });

        if (!response.ok) {
            if (response.status === 410) {
                const body = await response.json().catch(() => null);
                if (body?.code === "service_discontinued") {
                    throw new ServiceDiscontinuedError();
                }
            }
            throw new Error(response.statusText);
        }

        const json = await response.json();
        return json as T;
    }
}