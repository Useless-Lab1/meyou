// 어드민 페이지 전용. 비밀번호를 서버에서 직접 검증하고, 여기서만 개인키로 복호화한다.
// 개인키(KUJI_PRIVATE_KEY_B64)는 운영 화면(브라우저)에는 절대 전달되지 않는 서버 환경변수.
const { Redis } = require("@upstash/redis");
const crypto = require("crypto");
const kv = new Redis({ url: process.env.KV_REST_API_URL, token: process.env.KV_REST_API_TOKEN });

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "method-not-allowed" });
    return;
  }
  try {
    const { password } = req.body || {};
    if (!password || !process.env.KUJI_ADMIN_PASSWORD || password !== process.env.KUJI_ADMIN_PASSWORD) {
      res.status(401).json({ ok: false, error: "invalid-password" });
      return;
    }
    const record = await kv.get("kuji:latest");
    if (!record) {
      res.status(404).json({ ok: false, error: "no-data" });
      return;
    }

    const privateKey = crypto.createPrivateKey({
      key: Buffer.from(process.env.KUJI_PRIVATE_KEY_B64, "base64"),
      format: "der",
      type: "pkcs8",
    });
    const wrappedKey = Buffer.from(record.wrappedKey, "base64");
    const rawAesKey = crypto.privateDecrypt(
      { key: privateKey, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256" },
      wrappedKey
    );
    const iv = Buffer.from(record.iv, "base64");
    const cipherBuf = Buffer.from(record.cipher, "base64");
    const tag = cipherBuf.subarray(cipherBuf.length - 16);
    const encrypted = cipherBuf.subarray(0, cipherBuf.length - 16);
    const decipher = crypto.createDecipheriv("aes-256-gcm", rawAesKey, iv);
    decipher.setAuthTag(tag);
    const plainBuf = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    const payload = JSON.parse(plainBuf.toString("utf8"));

    res.status(200).json({ ok: true, payload, savedAt: record.savedAt });
  } catch (e) {
    res.status(500).json({ ok: false, error: "decrypt-failed" });
  }
};
