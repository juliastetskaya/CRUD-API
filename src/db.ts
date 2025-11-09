import { v4 as uuidv4 } from "uuid";

export type User = {
  id: string;
  username: string;
  age: number;
  hobbies: string[];
};

const store = new Map<string, User>();

const mockUsers: Omit<User, "id">[] = [
  { username: "Mike", age: 25, hobbies: ["reading", "cycling"] },
  { username: "John", age: 30, hobbies: ["gaming", "cooking"] },
  { username: "Bob", age: 22, hobbies: [] },
];

for (const user of mockUsers) {
  const id = uuidv4();
  store.set(id, { id, ...user });
}

export const db = {
  async getAll(): Promise<User[]> {
    return Array.from(store.values());
  },

  async getById(id: string): Promise<User | null> {
    return store.get(id) ?? null;
  },

  async create(payload: Omit<User, "id">): Promise<User> {
    const id = uuidv4();
    const user: User = { id, ...payload };
    store.set(id, user);
    return user;
  },

  async update(
    id: string,
    payload: Partial<Omit<User, "id">>
  ): Promise<User | null> {
    const existUser = store.get(id);
    if (!existUser) return null;
    const updated: User = { ...existUser, ...payload } as User;
    store.set(id, updated);
    return updated;
  },

  async delete(id: string): Promise<boolean> {
    return store.delete(id);
  },

  async clear(): Promise<void> {
    store.clear();
  },
};
