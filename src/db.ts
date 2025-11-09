import { v4 as uuidv4 } from "uuid";
import cluster from "cluster";
import { setMockUsers } from "./utils";

export type User = {
  id: string;
  username: string;
  age: number;
  hobbies: string[];
};

const store = new Map<string, User>();

if (!cluster.isWorker) {
  setMockUsers(store);
}

function sendIpcRequest(type: string, data: any = {}): Promise<any> {
  return new Promise((resolve, reject) => {
    if (!process.send) {
      reject(new Error("IPC not available"));
      return;
    }

    const requestId = uuidv4();
    const timeout = setTimeout(() => {
      process.off("message", handler);
      reject(new Error("IPC request timeout"));
    }, 5000);

    const handler = (msg: any) => {
      if (msg.requestId === requestId) {
        clearTimeout(timeout);
        process.off("message", handler);
        resolve(msg.data);
      }
    };

    process.on("message", handler);
    process.send({ type, requestId, ...data });
  });
}

if (cluster.isWorker && process.on) {
  process.on("message", (msg: any) => {
    if (msg.type === "db:sync") {
      if (msg.operation === "create" || msg.operation === "update") {
        store.set(msg.data.id, msg.data);
      } else if (msg.operation === "delete") {
        store.delete(msg.id);
      }
    }
  });
}

export const db = {
  async getAll(): Promise<User[]> {
    if (cluster.isWorker) {
      return await sendIpcRequest("db:getAll");
    }
    return Array.from(store.values());
  },

  async getById(id: string): Promise<User | null> {
    if (cluster.isWorker) {
      return await sendIpcRequest("db:getById", { id });
    }
    return store.get(id) ?? null;
  },

  async create(payload: Omit<User, "id">): Promise<User> {
    const id = uuidv4();
    const user: User = { id, ...payload };

    if (cluster.isWorker) {
      return await sendIpcRequest("db:create", { user });
    }

    store.set(id, user);
    return user;
  },

  async update(
    id: string,
    payload: Partial<Omit<User, "id">>
  ): Promise<User | null> {
    if (cluster.isWorker) {
      const existUser = store.get(id);
      if (!existUser) return null;
      const updated: User = { ...existUser, ...payload };
      return await sendIpcRequest("db:update", { id, user: updated });
    }

    const existUser = store.get(id);
    if (!existUser) return null;
    const updated: User = { ...existUser, ...payload };
    store.set(id, updated);
    return updated;
  },

  async delete(id: string): Promise<boolean> {
    if (cluster.isWorker) {
      return await sendIpcRequest("db:delete", { id });
    }
    return store.delete(id);
  },

  async clear(): Promise<void> {
    store.clear();
  },
};
