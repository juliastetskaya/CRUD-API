import cluster from "cluster";
import os from "os";
import http from "http";
import dotenv from "dotenv";
import { setMockUsers } from "./utils";

dotenv.config();

const CPU_COUNT = Math.max(
  1,
  os.availableParallelism ? os.availableParallelism() : os.cpus().length
);
const workersCount = Math.max(1, CPU_COUNT - 1);
const basePort = parseInt(process.env.PORT || "4000", 10);

if (cluster.isPrimary) {
  console.log(`Primary PID=${process.pid}. Spawning ${workersCount} workers.`);

  const sharedDb = new Map<string, any>();

  setMockUsers(sharedDb);

  const workerPorts: number[] = [];
  const workerPortMap = new Map<number, number>();
  const readyWorkers = new Set<number>();
  let roundRobinIndex = 0;

  cluster.on("message", (worker, msg: any) => {
    const workerPort = workerPortMap.get(worker.id) || 0;

    if (msg.type === "worker:ready") {
      readyWorkers.add(workerPort);
    } else if (msg.type === "db:getAll") {
      worker.send({
        type: "db:getAll:response",
        requestId: msg.requestId,
        data: Array.from(sharedDb.values()),
      });
    } else if (msg.type === "db:getById") {
      worker.send({
        type: "db:getById:response",
        requestId: msg.requestId,
        data: sharedDb.get(msg.id) || null,
      });
    } else if (msg.type === "db:create") {
      sharedDb.set(msg.user.id, msg.user);
      for (const w of Object.values(cluster.workers || {})) {
        if (w) {
          w.send({
            type: "db:sync",
            operation: "create",
            data: msg.user,
          });
        }
      }
      worker.send({
        type: "db:create:response",
        requestId: msg.requestId,
        data: msg.user,
      });
    } else if (msg.type === "db:update") {
      const updated = msg.user;
      sharedDb.set(msg.id, updated);
      for (const w of Object.values(cluster.workers || {})) {
        if (w) {
          w.send({
            type: "db:sync",
            operation: "update",
            data: updated,
          });
        }
      }
      worker.send({
        type: "db:update:response",
        requestId: msg.requestId,
        data: updated,
      });
    } else if (msg.type === "db:delete") {
      const existed = sharedDb.has(msg.id);
      sharedDb.delete(msg.id);
      for (const w of Object.values(cluster.workers || {})) {
        if (w) {
          w.send({
            type: "db:sync",
            operation: "delete",
            id: msg.id,
          });
        }
      }
      worker.send({
        type: "db:delete:response",
        requestId: msg.requestId,
        data: existed,
      });
    }
  });

  for (let i = 0; i < workersCount; i++) {
    const workerPort = basePort + 1 + i;
    const worker = cluster.fork({
      PORT: String(workerPort),
      WORKER_ID: String(i),
    });

    workerPorts.push(workerPort);
    workerPortMap.set(worker.id, workerPort);

    console.log(
      `Worker ${worker.process.pid} starting on port ${workerPort} (localhost:${workerPort}/api)`
    );

    worker.on("exit", (code, signal) => {
      console.log(
        `Worker ${worker.process.pid} (port ${workerPort}) died (${
          signal || code
        }). Restarting...`
      );
      readyWorkers.delete(workerPort);
      const newWorker = cluster.fork({
        PORT: String(workerPort),
        WORKER_ID: String(i),
      });
      workerPortMap.set(newWorker.id, workerPort);
      console.log(
        `New worker ${newWorker.process.pid} started on port ${workerPort}`
      );
    });
  }

  const loadBalancer = http.createServer((req, res) => {
    if (readyWorkers.size === 0) {
      res.writeHead(503, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({ message: "Service Unavailable - No workers ready" })
      );
      return;
    }

    const targetPort = workerPorts[roundRobinIndex % workerPorts.length];
    roundRobinIndex++;

    const options = {
      hostname: "localhost",
      port: targetPort,
      path: req.url,
      method: req.method,
      headers: req.headers,
    };

    const proxyReq = http.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
      proxyRes.pipe(res);
    });

    proxyReq.on("error", (err) => {
      console.error(`Proxy error to port ${targetPort}:`, err.message);
      res.writeHead(502, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ message: "Bad Gateway" }));
    });

    req.pipe(proxyReq);
  });

  loadBalancer.listen(basePort, () => {
    console.log(`Load balancer listening on http://localhost:${basePort}/api`);
    console.log(`Workers will listen on ports: ${workerPorts.join(", ")}`);
  });
}

if (cluster.isWorker) {
  require("./server");
}
