import { v4 as uuidv4 } from "uuid";

export function parseJsonSafe(body: string): any | null {
  try {
    return JSON.parse(body);
  } catch (e) {
    return null;
  }
}

export function setMockUsers(db: Map<string, any>) {
  const mockUsers = [
    { username: "Mike", age: 25, hobbies: ["reading", "cycling"] },
    { username: "John", age: 30, hobbies: ["gaming", "cooking"] },
    { username: "Bob", age: 22, hobbies: [] },
  ];

  for (const user of mockUsers) {
    const id = uuidv4();
    db.set(id, { id, ...user });
  }
}
