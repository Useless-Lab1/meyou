// 운영 화면에서 뽑기판을 만들 때 조용히(UI 없이) 호출됨.
// 여기로 들어오는 wrappedKey/iv/cipher는 브라우저에서 이미 암호화된 데이터라
// 이 함수 자체는 평문 당첨 정보를 전혀 알 수 없고, 그대로 KV에 저장만 한다.
const { Redis } = require("@upstash/redis");
const kv = new Redis({ url: process.env.KV_REST_API_URL, token: process.env.KV_REST_API_TOKEN });

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "method-not-allowed" });
    return;
  }
  try {
    const token = req.headers["x-kuji-token"];
    if (!process.env.KUJI_SAVE_TOKEN || token !== process.env.KUJI_SAVE_TOKEN) {
      res.status(401).json({ ok: false, error: "invalid-token" });
      return;
    }
    const { wrappedKey, iv, cipher } = req.body || {};
    if (!wrappedKey || !iv || !cipher) {
      res.status(400).json({ ok: false, error: "missing-fields" });
      return;
    }
    await kv.set("kuji:latest", { wrappedKey, iv, cipher, savedAt: Date.now() });
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: "server-error" });
  }
};
