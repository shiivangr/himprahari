import {
  GraftConfig,
  HimPrahariService,
} from "@graft/pypi-himprahari-service";

const DEFAULT_GATEWAY = import.meta.env.DEV ? "ws://localhost:8080/ws" : "";
const REQUEST_TIMEOUT_MS = 15_000;

export const GRAFT_GATEWAY_URL = (
  import.meta.env?.VITE_GRAFT_GATEWAY || DEFAULT_GATEWAY
).trim();

function configureGateway() {
  if (GraftConfig.rtmCtx) return;

  GraftConfig.setConfig(
    `name=${GraftConfig.graftName}; runtime=python; host=${GRAFT_GATEWAY_URL}; stateless=false`,
  );
}

function withTimeout(promise, operation) {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error(`${operation} timed out after 15 seconds.`)),
      REQUEST_TIMEOUT_MS,
    );
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timeoutId));
}

export async function checkHimPrahariBackend() {
  configureGateway();
  const [health, projectInfo] = await Promise.allSettled([
    withTimeout(
      Promise.resolve().then(() => HimPrahariService.healthCheck()),
      "Backend health check",
    ),
    withTimeout(
      Promise.resolve().then(() => HimPrahariService.getProjectInfo()),
      "Project information request",
    ),
  ]);

  return { health, projectInfo };
}
