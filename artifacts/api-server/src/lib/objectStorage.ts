import { randomUUID } from "node:crypto";

const SIDECAR_ENDPOINT = "http://127.0.0.1:1106";
const OBJECT_PATH_PREFIX = "/objects/";

type SignedMethod = "GET" | "PUT";

function getPrivateObjectDir(): string {
  const directory = process.env.PRIVATE_OBJECT_DIR?.replace(/\/+$/, "");
  if (!directory) {
    throw new Error("PRIVATE_OBJECT_DIR is not configured.");
  }
  return directory;
}

function parseObjectPath(path: string): {
  bucketName: string;
  objectName: string;
} {
  const parts = path.replace(/^\/+/, "").split("/");
  const bucketName = parts.shift();
  const objectName = parts.join("/");
  if (!bucketName || !objectName) {
    throw new Error("Invalid private object path.");
  }
  return { bucketName, objectName };
}

function assertSafeUserId(userId: string): void {
  if (!/^[a-zA-Z0-9_-]{1,255}$/.test(userId)) {
    throw new Error("Invalid authenticated user identifier.");
  }
}

export function isOwnedResumePath(
  objectPath: string,
  userId: string,
): boolean {
  if (!/^[a-zA-Z0-9_-]{1,255}$/.test(userId)) return false;
  const prefix = `${OBJECT_PATH_PREFIX}uploads/users/${userId}/`;
  const objectId = objectPath.startsWith(prefix)
    ? objectPath.slice(prefix.length)
    : "";
  return /^[0-9a-f-]{36}$/i.test(objectId);
}

async function signObjectUrl(
  fullPath: string,
  method: SignedMethod,
  ttlSeconds: number,
): Promise<string> {
  const { bucketName, objectName } = parseObjectPath(fullPath);
  const response = await fetch(
    `${SIDECAR_ENDPOINT}/object-storage/signed-object-url`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bucket_name: bucketName,
        object_name: objectName,
        method,
        expires_at: new Date(Date.now() + ttlSeconds * 1000).toISOString(),
      }),
      signal: AbortSignal.timeout(30_000),
    },
  );

  if (!response.ok) {
    throw new Error(`Object storage could not sign the ${method} URL.`);
  }

  const payload: unknown = await response.json();
  if (
    !payload ||
    typeof payload !== "object" ||
    !("signed_url" in payload) ||
    typeof payload.signed_url !== "string"
  ) {
    throw new Error("Object storage returned an invalid signed URL.");
  }

  return payload.signed_url;
}

export async function createResumeUploadUrl(userId: string): Promise<{
  uploadURL: string;
  objectPath: string;
}> {
  assertSafeUserId(userId);
  const objectId = randomUUID();
  const relativePath = `uploads/users/${userId}/${objectId}`;
  const fullPath = `${getPrivateObjectDir()}/${relativePath}`;
  const uploadURL = await signObjectUrl(fullPath, "PUT", 900);

  return {
    uploadURL,
    objectPath: `${OBJECT_PATH_PREFIX}${relativePath}`,
  };
}

export async function createResumeDownloadUrl(
  objectPath: string,
  userId: string,
): Promise<string> {
  if (!isOwnedResumePath(objectPath, userId)) {
    throw new Error("Resume path does not belong to this user.");
  }

  const relativePath = objectPath.slice(OBJECT_PATH_PREFIX.length);
  return signObjectUrl(
    `${getPrivateObjectDir()}/${relativePath}`,
    "GET",
    300,
  );
}
