import { buildApp } from "./app";
import { readListenOptions } from "./config";

const listenOptions = readListenOptions(process.env);
const app = buildApp({ logger: true });

await app.listen(listenOptions);
