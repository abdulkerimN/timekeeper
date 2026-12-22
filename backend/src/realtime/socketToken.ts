import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

interface SocketTokenPayload {
  userId: string;
  exp: number;
}

const getTokenSecret = (): string => {
  const secret =
    process.env.SOCKET_TOKEN_SECRET ||
    process.env.SESSION_SECRET;

  if (!secret) {
    throw new Error("Socket token secret is missing.");
  }

  return secret;
};

export const createSocketToken = (userId: string): string => {
  const payload: SocketTokenPayload = {
    userId,
    exp: Math.floor(Date.now() / 1000) + 5 * 60,
  };

  const encodedPayload = Buffer
    .from(JSON.stringify(payload))
    .toString("base64url");

  const signature = createHmac(
    "sha256",
    getTokenSecret()
  )
    .update(encodedPayload)
    .digest("hex");

  return `${encodedPayload}.${signature}`;
};

export const verifySocketToken = (
  token: string
): string | null => {
  try {
    const parts = token.split(".");

    if (parts.length !== 2) {
      return null;
    }

    const [encodedPayload, providedSignature] = parts;

    const expectedSignature = createHmac(
      "sha256",
      getTokenSecret()
    )
      .update(encodedPayload)
      .digest("hex");

    const providedBuffer = Buffer.from(
      providedSignature,
      "hex"
    );

    const expectedBuffer = Buffer.from(
      expectedSignature,
      "hex"
    );

    if (
      providedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(providedBuffer, expectedBuffer)
    ) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as SocketTokenPayload;

    if (
      typeof payload.userId !== "string" ||
      !payload.userId ||
      typeof payload.exp !== "number" ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return payload.userId;
  } catch {
    return null;
  }
};
