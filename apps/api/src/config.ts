const defaultPort = 3000;
const defaultHost = "127.0.0.1";

export interface ListenOptions {
  host: string;
  port: number;
}

export function readListenOptions(
  env: Record<string, string | undefined>,
): ListenOptions {
  return {
    host: env.API_HOST?.trim() || defaultHost,
    port: parsePort(env.PORT),
  };
}

function parsePort(value: string | undefined): number {
  if (!value) return defaultPort;

  const port = Number(value);
  if (!/^\d+$/.test(value) || port < 1 || port > 65535) {
    throw new Error(
      `PORT must be a whole number from 1 to 65535, got "${value}"`,
    );
  }
  return port;
}
