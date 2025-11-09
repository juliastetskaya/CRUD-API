import http, { ServerResponse, IncomingMessage } from "http";
import { db } from "./db";
import { validate } from "uuid";
import { parseJsonSafe } from "./utils";
import dotenv from "dotenv";

dotenv.config();

const PORT = parseInt(process.env.PORT || "4000", 10);
const API_BASE = "/api/users";

function jsonResponse(res: ServerResponse, status: number, data?: any) {
  const body = data !== undefined ? JSON.stringify(data) : "";
  res.writeHead(status, {
    "Content-Type": "application/json",
  });

  res.end(body);
}

function notFound(res: ServerResponse, message = "Not found") {
  jsonResponse(res, 404, { message });
}

function badRequest(res: ServerResponse, message = "Bad request") {
  jsonResponse(res, 400, { message });
}

function serverError(res: ServerResponse, message = "Internal Server Error") {
  jsonResponse(res, 500, { message });
}

async function collectRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk.toString()));
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = req.url || "";
    const method = req.method || "GET";

    if (url === "/api" && method === "GET") {
      return jsonResponse(res, 200, { status: "ok" });
    }

    if (url === API_BASE && method === "GET") {
      const all = await db.getAll();
      return jsonResponse(res, 200, all);
    }

    if (url === API_BASE && method === "POST") {
      const raw = await collectRequestBody(req);
      const data = parseJsonSafe(raw);

      if (
        !data ||
        typeof data.username !== "string" ||
        typeof data.age !== "number" ||
        !Array.isArray(data.hobbies)
      ) {
        return badRequest(
          res,
          "Body must contain username:string, age:number, hobbies: string[]"
        );
      }
      const created = await db.create({
        username: data.username,
        age: data.age,
        hobbies: data.hobbies,
      });
      res.setHeader("Location", `${API_BASE}/${created.id}`);
      return jsonResponse(res, 201, created);
    }

    if (url.startsWith(API_BASE + "/")) {
      const id = url.slice((API_BASE + "/").length);
      if (!validate(id)) return badRequest(res, "Invalid userId");

      if (method === "GET") {
        const user = await db.getById(id);
        if (!user) return notFound(res, "User not found");
        return jsonResponse(res, 200, user);
      }

      if (method === "PUT") {
        const raw = await collectRequestBody(req);
        const data = parseJsonSafe(raw);
        if (!data) return badRequest(res, "Invalid JSON body");

        const partial: any = {};
        if (data.username !== undefined) {
          if (typeof data.username !== "string")
            return badRequest(res, "username must be string");
          partial.username = data.username;
        }
        if (data.age !== undefined) {
          if (typeof data.age !== "number")
            return badRequest(res, "age must be number");
          partial.age = data.age;
        }
        if (data.hobbies !== undefined) {
          if (!Array.isArray(data.hobbies))
            return badRequest(res, "hobbies must be an array");
          partial.hobbies = data.hobbies;
        }
        const updated = await db.update(id, partial);
        if (!updated) return notFound(res, "User not found");
        return jsonResponse(res, 200, updated);
      }

      if (method === "DELETE") {
        const deleted = await db.delete(id);
        if (!deleted) return notFound(res, "User not found");
        res.writeHead(204);
        return res.end();
      }
    }

    notFound(res, "Such endpoint not found");
  } catch (err) {
    console.error("Server error:", err);
    serverError(res, "Internal Server Error");
  }
});

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);

  if (process.send) {
    process.send({ type: "worker:ready" });
  }
});

export default server;
