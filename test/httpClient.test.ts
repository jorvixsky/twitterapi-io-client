import { afterEach, describe, expect, it, vi } from "vitest";
import { ServiceDiscontinuedError, TwitterAPIIOClient } from "../src";

describe("HTTP error handling", () => {
    afterEach(() => { vi.unstubAllGlobals(); });

    it("reports a permanent shutdown even without a reason phrase", async () => {
        const client = new TwitterAPIIOClient({ apiKey: "test" });
        const fetch = vi.fn().mockResolvedValue(
            Response.json({ code: "service_discontinued" }, { status: 410 }),
        );
        vi.stubGlobal("fetch", fetch);

        const result = client.myEndpoint.getMyAccountInfo();
        await expect(result).rejects.toMatchObject({ status: 410, code: "service_discontinued" });
        await expect(result).rejects.toBeInstanceOf(ServiceDiscontinuedError);
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    it.each([
        [410, "Gone", "not JSON"],
        [410, "Gone", '{"code":"resource_deleted"}'],
        [429, "Too Many Requests", '{"code":"service_discontinued"}'],
    ] as const)("preserves the original error for %i %s (%s)", async (status, statusText, body) => {
        const client = new TwitterAPIIOClient({ apiKey: "test" });
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body, { status, statusText })));
        await expect(client.myEndpoint.getMyAccountInfo()).rejects.toEqual(new Error(statusText));
    });

    it("still returns the JSON from a configured endpoint", async () => {
        const client = new TwitterAPIIOClient({ apiKey: "test", baseUrl: "https://example.invalid" });
        const fetch = vi.fn().mockResolvedValue(Response.json({ status: "ok" }));
        vi.stubGlobal("fetch", fetch);
        await expect(client.myEndpoint.getMyAccountInfo()).resolves.toEqual({ status: "ok" });
        expect(fetch).toHaveBeenCalledWith("https://example.invalid/oapi/my/info", expect.anything());
    });
});
