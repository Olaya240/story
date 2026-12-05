import { execFile } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { PrismaClient } from "@prisma/client";

const execFileAsync = promisify(execFile);
const image = "postgres:16-alpine";
const passwordMount = "/run/secrets/story-postgres-password";
const harnessLabel = "com.story-connect.test-harness";
const runIdLabel = "com.story-connect.test-run-id";
const isLocalDockerEndpoint = (endpoint: string) => /^(unix|npipe):\/\//i.test(endpoint);

type DockerInspect = {
  Id: string;
  Image: string;
  Name: string;
  State: { Status: string };
  Config: { Image: string; Env: string[]; Labels: Record<string, string> };
  HostConfig: {
    PortBindings?: Record<string, Array<{ HostIp: string; HostPort: string }> | null>;
    Tmpfs?: Record<string, string>;
    Mounts?: Array<{ Type: string; Source: string; Target: string; ReadOnly: boolean }>;
  };
  Mounts?: Array<{ Type: string; Destination: string; RW: boolean }>;
  NetworkSettings: {
    Ports?: Record<string, Array<{ HostIp: string; HostPort: string }> | null>;
    Networks?: Record<string, { IPAddress?: string }>;
  };
};

const safeSubprocessEnvironment = (): NodeJS.ProcessEnv => {
  const pathValue = process.env.PATH;
  if (!pathValue) throw new Error("A PATH is required to run the disposable PostgreSQL harness.");
  const environment: NodeJS.ProcessEnv = { PATH: pathValue };
  for (const key of ["SystemRoot", "TEMP", "TMP", "USERPROFILE", "HOME"]) {
    const value = process.env[key];
    if (value) environment[key] = value;
  }
  return environment;
};

const run = async (program: string, args: string[], options: { cwd?: string; env?: NodeJS.ProcessEnv; timeout?: number } = {}) => {
  try {
    const result = await execFileAsync(program, args, {
      cwd: options.cwd,
      env: options.env,
      timeout: options.timeout ?? 30_000,
      maxBuffer: 2 * 1024 * 1024,
      windowsHide: true
    });
    return result.stdout.trim();
  } catch {
    throw new Error("A disposable PostgreSQL harness command failed.");
  }
};

const docker = (args: string[], timeout?: number) => run("docker", ["--context", "default", ...args], {
  env: safeSubprocessEnvironment(),
  timeout
});

const inspectContainer = async (containerId: string) => {
  const result = JSON.parse(await docker(["inspect", containerId])) as DockerInspect[];
  const metadata = result[0];
  if (result.length !== 1 || !metadata) throw new Error("Disposable PostgreSQL container metadata could not be verified.");
  return metadata;
};

const verifyContainer = (
  metadata: DockerInspect,
  expected: { id: string; name: string; database: string; username: string; imageId: string; runId: string; passwordFile: string }
) => {
  verifyContainerIdentity(metadata, expected);
  const configured = new Set(metadata.Config.Env);
  const configuredMounts = metadata.HostConfig.Mounts ?? [];
  const secretSourceDirectory = path.basename(path.dirname(expected.passwordFile));
  const secretMount = configuredMounts.some((mount) =>
    mount.Type === "bind" &&
    mount.Target === passwordMount &&
    mount.ReadOnly &&
    mount.Source.replaceAll("\\", "/").includes(secretSourceDirectory)
  );
  if (
    !configured.has(`POSTGRES_DB=${expected.database}`) ||
    !configured.has(`POSTGRES_USER=${expected.username}`) ||
    !configured.has(`POSTGRES_PASSWORD_FILE=${passwordMount}`) ||
    [...configured].some((value) => value.startsWith("DATABASE_URL=") || value.startsWith("POSTGRES_PASSWORD=")) ||
    !secretMount ||
    !metadata.HostConfig.Tmpfs?.["/var/lib/postgresql/data"] ||
    metadata.Mounts?.some((mount) => mount.Type === "volume" || (mount.Destination === "/var/lib/postgresql/data" && mount.Type !== "tmpfs"))
  ) {
    throw new Error("Disposable PostgreSQL container identity or configuration did not match this run.");
  }
};

function verifyContainerIdentity(
  metadata: DockerInspect,
  expected: { id: string; name: string; imageId: string; runId: string }
) {
  if (
    metadata.Id !== expected.id ||
    metadata.Name !== `/${expected.name}` ||
    metadata.Image !== expected.imageId ||
    metadata.Config.Image !== image ||
    metadata.Config.Labels[harnessLabel] !== "password-reset-postgres" ||
    metadata.Config.Labels[runIdLabel] !== expected.runId
  ) {
    throw new Error("Disposable PostgreSQL container ownership could not be verified.");
  }
}

const cleanupContainer = async (containerId: string, expected: Parameters<typeof verifyContainer>[1]) => {
  const metadata = await inspectContainer(containerId);
  verifyContainerIdentity(metadata, expected);
  await docker(["rm", "--force", "--volumes", containerId]);
};

const copyMigrationProject = async (directory: string) => {
  const projectDirectory = path.join(directory, "prisma-project");
  await mkdir(projectDirectory, { recursive: true });
  await cp(path.join(path.dirname(fileURLToPath(import.meta.url)), "../../../prisma/schema.prisma"), path.join(projectDirectory, "schema.prisma"));
  await cp(
    path.join(path.dirname(fileURLToPath(import.meta.url)), "../../../prisma/migrations"),
    path.join(projectDirectory, "migrations"),
    { recursive: true }
  );
  return { directory: projectDirectory, schema: path.join(projectDirectory, "schema.prisma") };
};

export type DisposablePostgres = {
  prisma: PrismaClient;
  databaseName: string;
  close(): Promise<void>;
};

export const startDisposablePostgres = async (): Promise<DisposablePostgres> => {
  const runId = randomUUID().replaceAll("-", "");
  const containerName = `story-reset-it-${runId}`;
  const databaseName = `story_reset_it_${runId}`;
  const username = "story_reset_test";
  const password = randomBytes(32).toString("base64url");
  const temporaryDirectory = await mkdtemp(path.join(tmpdir(), "story-reset-postgres-"));
  const passwordFile = path.join(temporaryDirectory, "postgres-password");

  let containerId: string | undefined;
  let client: PrismaClient | undefined;
  let expectedContainer: Parameters<typeof verifyContainer>[1] | undefined;
  let closed = false;

  const close = async () => {
    if (closed) return;
    closed = true;
    let cleanupError: unknown;
    try {
      await client?.$disconnect();
    } catch {
      cleanupError = new Error("The disposable Prisma client did not disconnect cleanly.");
    }
    try {
      if (containerId && expectedContainer) await cleanupContainer(containerId, expectedContainer);
    } catch {
      cleanupError ??= new Error("The exact disposable PostgreSQL container could not be safely removed.");
    }
    try {
      await rm(temporaryDirectory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      cleanupError ??= new Error("The disposable PostgreSQL temporary directory could not be removed.");
    }
    if (cleanupError) throw cleanupError;
  };

  try {
    await writeFile(passwordFile, password, { encoding: "utf8", flag: "wx", mode: 0o600 });
    const dockerEnvironment = safeSubprocessEnvironment();
    const context = await run("docker", ["--context", "default", "context", "inspect", "default"], { env: dockerEnvironment });
    const contextMetadata = JSON.parse(context) as Array<{ Endpoints?: { docker?: { Host?: string } } }>;
    const endpoint = contextMetadata[0]?.Endpoints?.docker?.Host;
    if (!endpoint || !isLocalDockerEndpoint(endpoint)) {
      throw new Error("The default Docker context is not a verifiable local Docker endpoint.");
    }

    const imageId = (await docker(["image", "inspect", image, "--format", "{{.Id}}"])).trim();
    if (!/^sha256:[a-f0-9]{64}$/i.test(imageId)) throw new Error("The pinned local PostgreSQL test image could not be verified.");

    const createdId = (await docker([
      "create",
      "--name", containerName,
      "--label", `${harnessLabel}=password-reset-postgres`,
      "--label", `${runIdLabel}=${runId}`,
      "--publish", "127.0.0.1::5432",
      "--tmpfs", "/var/lib/postgresql/data:rw,noexec,nosuid,size=256m",
      "--env", `POSTGRES_DB=${databaseName}`,
      "--env", `POSTGRES_USER=${username}`,
      "--env", `POSTGRES_PASSWORD_FILE=${passwordMount}`,
      "--mount", `type=bind,source=${passwordFile},target=${passwordMount},readonly`,
      image
    ])).trim();
    if (!/^[a-f0-9]{12,64}$/i.test(createdId)) throw new Error("Docker did not return a verifiable container identity.");
    containerId = createdId;
    expectedContainer = { id: createdId, name: containerName, database: databaseName, username, imageId, runId, passwordFile };
    verifyContainer(await inspectContainer(createdId), expectedContainer);

    await docker(["start", createdId]);
    const deadline = Date.now() + 60_000;
    let startedMetadata: DockerInspect | undefined;
    while (Date.now() < deadline) {
      const metadata = await inspectContainer(createdId);
      verifyContainer(metadata, expectedContainer);
      const binding = metadata.NetworkSettings.Ports?.["5432/tcp"];
      const hostBinding = binding?.[0];
      if (metadata.State.Status === "running" && binding?.length === 1 && hostBinding?.HostIp === "127.0.0.1" && /^\d+$/.test(hostBinding.HostPort)) {
        startedMetadata = metadata;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
    if (!startedMetadata) throw new Error("The disposable PostgreSQL container did not expose a verified loopback port.");

    const portBinding = startedMetadata.NetworkSettings.Ports?.["5432/tcp"]?.[0];
    const hostPort = Number(portBinding?.HostPort);
    const containerAddresses = Object.values(startedMetadata.NetworkSettings.Networks ?? {})
      .map((network) => network.IPAddress)
      .filter((address): address is string => Boolean(address));
    if (!Number.isInteger(hostPort) || hostPort < 1 || hostPort > 65535 || containerAddresses.length === 0) {
      throw new Error("Disposable PostgreSQL network metadata could not be verified.");
    }

    const connectionUrl = new URL(`postgresql://${encodeURIComponent(username)}:${encodeURIComponent(password)}@127.0.0.1:${hostPort}/${databaseName}`);
    if (
      connectionUrl.protocol !== "postgresql:" ||
      connectionUrl.hostname !== "127.0.0.1" ||
      Number(connectionUrl.port) !== hostPort ||
      decodeURIComponent(connectionUrl.pathname.slice(1)) !== databaseName
    ) {
      throw new Error("The generated PostgreSQL connection target failed validation.");
    }

    const readinessDeadline = Date.now() + 60_000;
    let ready = false;
    while (Date.now() < readinessDeadline) {
      try {
        await docker(["exec", createdId, "pg_isready", "-h", "127.0.0.1", "-p", "5432", "-U", username, "-d", databaseName], 5_000);
        ready = true;
        break;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
    if (!ready) throw new Error("The disposable PostgreSQL instance did not become ready.");

    client = new PrismaClient({ datasources: { db: { url: connectionUrl.toString() } } });
    await client.$connect();
    const identity = await client.$queryRaw<Array<{ database: string; address: string | null }>>`
      SELECT current_database() AS database, host(inet_server_addr())::text AS address
    `;
    const serverIdentity = identity[0];
    const serverAddress = serverIdentity?.address ? serverIdentity.address.replace(/\/\d+$/, "") : null;
    if (identity.length !== 1 || !serverIdentity || serverIdentity.database !== databaseName || !containerAddresses.includes(serverAddress ?? "")) {
      throw new Error("The PostgreSQL server identity did not match the disposable container.");
    }

    const migrationProject = await copyMigrationProject(temporaryDirectory);
    const migrationEnvironment: NodeJS.ProcessEnv = {
      ...safeSubprocessEnvironment(),
      HOME: temporaryDirectory,
      USERPROFILE: temporaryDirectory,
      TEMP: temporaryDirectory,
      TMP: temporaryDirectory,
      DATABASE_URL: connectionUrl.toString(),
      DIRECT_URL: connectionUrl.toString()
    };
    const prismaCli = createRequire(import.meta.url).resolve("prisma/build/index.js");
    await run(process.execPath, [prismaCli, "migrate", "deploy", "--schema", migrationProject.schema], {
      cwd: migrationProject.directory,
      env: migrationEnvironment,
      timeout: 120_000
    });

    return { prisma: client, databaseName, close };
  } catch (error) {
    try {
      await close();
    } catch {
      throw new Error("Disposable PostgreSQL setup failed and safe cleanup needs manual attention.");
    }
    if (error instanceof Error && error.message.startsWith("A ")) throw error;
    throw new Error("Disposable PostgreSQL setup failed a safety or readiness check.");
  }
};
