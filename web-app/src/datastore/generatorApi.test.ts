jest.mock("./http-client", () => ({
  httpClient: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

import { httpClient } from "./http-client";
import {
  GeneratorApiError,
  getGeneratorRunAPI,
  getGeneratorSpecAPI,
  startGeneratorRunAPI,
  uploadWebsitesFileAPI,
} from "./generatorApi";

describe("generator API", () => {
  test("talks plain JSON to the generator server", async () => {
    (httpClient.get as jest.Mock).mockResolvedValue({ status: 200, data: { commands: [] } });
    (httpClient.post as jest.Mock).mockResolvedValue({ status: 202, data: { id: "r1" } });

    expect(await getGeneratorSpecAPI()).toEqual({ commands: [] });
    expect((httpClient.get as jest.Mock).mock.calls[0][0]).toMatch(/:4500\/generator\/options$/);

    expect(await startGeneratorRunAPI({ command: "sync", options: { dry_run: true } })).toEqual({ id: "r1" });
    const [url, body, options] = (httpClient.post as jest.Mock).mock.calls[0];
    expect(url).toMatch(/\/generator\/runs$/);
    expect(body).toEqual({ command: "sync", options: { dry_run: true } });
    expect(options.headers["Content-Type"]).toBe("application/json");

    await getGeneratorRunAPI("a/b", 7);
    expect((httpClient.get as jest.Mock).mock.calls[1][0]).toMatch(/\/generator\/runs\/a%2Fb\?since=7$/);

    await uploadWebsitesFileAPI("mine.json", { categories: [] });
    const [uploadUrl, uploadBody] = (httpClient.post as jest.Mock).mock.calls[1];
    expect(uploadUrl).toMatch(/\/generator\/websites-file$/);
    expect(uploadBody).toEqual({ filename: "mine.json", data: { categories: [] } });
  });

  test("turns error responses into a GeneratorApiError with the per-option details", async () => {
    (httpClient.post as jest.Mock).mockResolvedValue({
      status: 400,
      data: {
        error: {
          code: "INVALID_OPTIONS",
          message: "Unknown option 'x'",
          details: [{ key: "x", message: "Unknown option 'x'" }],
        },
      },
    });

    const error = await startGeneratorRunAPI({ command: "generate", options: { x: 1 } }).catch((e) => e);
    expect(error).toBeInstanceOf(GeneratorApiError);
    expect(error.status).toBe(400);
    expect(error.code).toBe("INVALID_OPTIONS");
    expect(error.message).toBe("Unknown option 'x'");
    expect(error.details).toEqual([{ key: "x", message: "Unknown option 'x'" }]);
  });
});
