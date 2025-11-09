import http from "http";
import server from "../src/server";
import { db } from "../src/db";

const PORT = parseInt(process.env.PORT || "4000", 10);
const BASE = `http://127.0.0.1:${PORT}`;

function req(path: string, opts: { method?: string; body?: any } = {}) {
  const { method = "GET", body } = opts;
  return new Promise<{ status: number; headers: any; body: any }>(
    (resolve, reject) => {
      const data = body ? JSON.stringify(body) : undefined;
      const r = http.request(
        `${BASE}${path}`,
        {
          method,
          headers: data
            ? {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(data),
              }
            : {},
        },
        (res) => {
          let buff = "";
          res.on("data", (c) => (buff += c.toString()));
          res.on("end", () => {
            const parsed = buff ? JSON.parse(buff) : undefined;
            resolve({
              status: res.statusCode || 0,
              headers: res.headers,
              body: parsed,
            });
          });
        }
      );
      r.on("error", reject);
      if (data) r.write(data);
      r.end();
    }
  );
}

beforeAll(async () => await db.clear());
afterAll(async () => server.close());

describe("CRUD API scenarios", () => {
  test("GET /api/users initially empty", async () => {
    const res = await req("/api/users");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(0);
  });

  let createdId: string;

  test("POST /api/users create new", async () => {
    const payload = { username: "Amily", age: 30, hobbies: ["reading"] };
    const res = await req("/api/users", { method: "POST", body: payload });
    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.username).toBe(payload.username);
    createdId = res.body.id;
  });

  test("GET /api/users/{id} returns created", async () => {
    const res = await req(`/api/users/${createdId}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(createdId);
  });

  test("PUT /api/users/{id} update", async () => {
    const res = await req(`/api/users/${createdId}`, {
      method: "PUT",
      body: { age: 31 },
    });
    expect(res.status).toBe(200);
    expect(res.body.age).toBe(31);
    expect(res.body.id).toBe(createdId);
  });

  test("DELETE /api/users/{id} delete", async () => {
    const res = await req(`/api/users/${createdId}`, { method: "DELETE" });
    expect(res.status).toBe(204);
  });

  test("GET /api/users/{id} after delete -> 404", async () => {
    const res = await req(`/api/users/${createdId}`);
    expect(res.status).toBe(404);
  });
});
