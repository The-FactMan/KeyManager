import request from "supertest";
import { parseAllowedOrigins } from "./origins";

describe("parseAllowedOrigins", () => {
  it("설정이 없으면 기본 화면 주소만 허용한다", () => {
    expect(parseAllowedOrigins(undefined)).toEqual(["http://localhost:3000"]);
    expect(parseAllowedOrigins(" , ")).toEqual(["http://localhost:3000"]);
  });

  it("쉼표로 나눈 주소를 더하고 공백과 끝의 /를 뗀다", () => {
    expect(parseAllowedOrigins("http://192.168.0.10:3000/, http://pc:3000")).toEqual([
      "http://localhost:3000",
      "http://192.168.0.10:3000",
      "http://pc:3000",
    ]);
  });
});

describe("앱의 출처 제한", () => {
  // DB를 쓰지 않는 요청만 보낸다. 거절이 늦어 DB까지 가면 403이 아니라 500이 되도록 없는 포트를 가리킨다
  const load = () => {
    jest.resetModules();
    process.env.DB_PASSWORD = "unit-test";
    process.env.DB_HOST = "127.0.0.1";
    process.env.DB_PORT = "1";
    process.env.CORS_ORIGINS = "http://192.168.0.10:3000";
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return request(require("./app").default);
  };
  const EVIL = "https://evil.example";

  beforeEach(() => jest.spyOn(console, "warn").mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  it.each(["http://localhost:3000", "http://192.168.0.10:3000"])("허용한 주소는 통과: %s", async (origin) => {
    const res = await load().get("/categories").set("Origin", origin).expect(200);
    expect(res.headers["access-control-allow-origin"]).toBe(origin);
    const preflight = await load()
      .options("/items/1")
      .set("Origin", origin)
      .set("Access-Control-Request-Method", "PUT");
    expect(preflight.status).toBe(204);
    expect(preflight.headers["access-control-allow-origin"]).toBe(origin);
  });

  it.each([EVIL, "null", "http://localhost:3000.evil.example"])("다른 주소는 거절: %s", async (origin) => {
    for (const req of [
      load().get("/categories"),
      load().options("/items/1").set("Access-Control-Request-Method", "PUT"),
      load().post("/items/1/restore"),
    ]) {
      const res = await req.set("Origin", origin);
      expect(res.status).toBe(403);
      expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    }
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("CORS_ORIGINS"));
  });

  it("Origin이 없는 요청(CSV 내려받기 링크 등)은 통과", async () => {
    await load().get("/categories").expect(200);
  });
});
