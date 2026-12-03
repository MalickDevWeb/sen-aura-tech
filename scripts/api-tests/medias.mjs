/**
 * Médias : envoi direct signé vers Cloudinary (POST /api/v1/techniques/medias/signatures puis multipart direct).
 * Faux serveur (signature et envoi simulés) et envoi réel par XMLHttpRequest (simulé ici, sans réseau).
 */
const SIGN = "/api/v1/techniques/medias/signatures";
const MO = 1024 * 1024;

/** XMLHttpRequest factice : garde le FormData envoyé, simule la progression puis la réponse de Cloudinary. */
function fakeXhr(status, body) {
  const sent = [];
  class FakeXhr {
    upload = {};
    open(method, url) {
      this.method = method;
      this.url = url;
    }
    send(form) {
      sent.push({ method: this.method, url: this.url, form });
      setTimeout(() => {
        this.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 100 });
        this.upload.onprogress?.({ lengthComputable: true, loaded: 100, total: 100 });
        this.status = status;
        this.responseText = JSON.stringify(body);
        this.onload?.();
      }, 5);
    }
  }
  return { FakeXhr, sent };
}

export default async function ({ call, login, check, jiti }) {
  console.log("Médias (envoi direct signé)");
  const { setAuthToken } = await jiti.import("@/services/api/transport/token.ts");
  const { writeSessionCookie } = await jiti.import("@/services/api/transport/mock/session.ts");
  const { uploadToCloudinary } = await jiti.import("@/services/api/cloudinary.ts");
  const { sendToCloudinary } = await jiti.import("@/services/api/media-upload/cloudinary-direct.ts");

  setAuthToken(null);
  writeSessionCookie(null);
  const anon = await call("POST", SIGN, { folder: "sen_aura_pro_gallery", size: 1000, mimeType: "image/png" });
  check(anon.status === 401, "signature sans session : refusée (401)", `${anon.status}`);

  await login("771000002", "2222");
  const body = { folder: "sen_aura_pro_portfolio", resourceType: "video", filename: "chantier.mp4", size: 8 * MO };
  const sig = await call("POST", SIGN, { ...body, mimeType: "video/mp4" });
  check(
    sig.ok &&
      sig.data.resourceType === "video" &&
      sig.data.folder === "sen_aura_pro_portfolio" &&
      sig.data.maxBytes === 50 * MO &&
      !!sig.data.signature &&
      !!sig.data.publicId &&
      Number.isInteger(sig.data.timestamp) &&
      sig.data.uploadUrl.endsWith("/video/upload"),
    "signature d'une vidéo de 8 Mo : paramètres d'envoi complets",
    sig.error,
  );
  check(
    !JSON.stringify(sig.data ?? {})
      .toLowerCase()
      .includes("secret"),
    "aucun secret dans la signature",
  );

  const folder = await call("POST", SIGN, { ...body, folder: "../autre", mimeType: "video/mp4" });
  check(folder.status === 400 && folder.error === "Dossier de destination non autorisé.", "dossier hors liste (400)");
  const noSize = await call("POST", SIGN, { ...body, size: undefined, mimeType: "video/mp4" });
  check(noSize.status === 400 && noSize.error === "Taille du fichier invalide.", "taille absente (400)");
  const exe = await call("POST", SIGN, { ...body, mimeType: "application/x-msdownload" });
  check(exe.status === 415, "type de fichier refusé (415)", `${exe.status}`);
  const big = await call("POST", SIGN, { ...body, size: 60 * MO, mimeType: "video/mp4" });
  check(big.status === 413 && big.error === "Fichier trop volumineux. Limite : 50 Mo.", "vidéo de 60 Mo (413)");
  const bigPdf = await call("POST", SIGN, {
    ...body,
    folder: "community_cv",
    size: 21 * MO,
    mimeType: "application/pdf",
  });
  check(bigPdf.status === 413 && bigPdf.error === "Fichier trop volumineux. Limite : 20 Mo.", "PDF de 21 Mo (413)");

  // Parcours complet en mode démo : signature puis envoi simulé, même résultat qu'avant.
  const steps = [];
  const small = new Blob([new Uint8Array(2048).fill(7)], { type: "image/png" });
  const r = await uploadToCloudinary(small, "sen_aura_pro_gallery", "image", (p) => steps.push(p));
  check(
    r.success && r.provider === "cloudinary" && r.secure_url.startsWith("data:image/png;base64,") && r.bytes === 2048,
    "petite image : data URL conservée (mode démo)",
    r.message,
  );
  check(r.public_id.startsWith("sen_aura_pro_gallery/"), "public_id = <dossier>/<identifiant>", r.public_id);
  check(
    steps.at(-1) === 100 && steps.every((p, i) => i === 0 || p >= steps[i - 1]),
    "progression croissante jusqu'à 100 %",
    steps.join(","),
  );
  const large = new Blob([new Uint8Array(700 * 1024)], { type: "video/mp4" });
  const rl = await uploadToCloudinary(large, "sen_aura_pro_portfolio", "video");
  check(rl.success && rl.secure_url.startsWith("blob:"), "grosse vidéo : URL d'objet (mode démo)", rl.secure_url);
  const refused = await uploadToCloudinary(new Blob(["x"], { type: "text/html" }), "sen_aura_pro_gallery", "auto");
  check(!refused.success && /Type de fichier non accepté/.test(refused.message), "fichier HTML refusé avant l'envoi");

  // Envoi réel : multipart direct à l'adresse signée, avec les champs signés et la progression.
  const realSig = { ...sig.data, apiKey: "123456", uploadUrl: "https://api.cloudinary.com/v1_1/demo/video/upload" };
  const cloud = { secure_url: "https://res.cloudinary.com/demo/video/upload/v1/x.mp4", public_id: "x", bytes: 3 };
  const ok = fakeXhr(200, cloud);
  globalThis.XMLHttpRequest = ok.FakeXhr;
  const fractions = [];
  const sent = await sendToCloudinary(new Blob(["abc"], { type: "video/mp4" }), "x.mp4", realSig, (f) =>
    fractions.push(f),
  );
  const form = ok.sent[0]?.form;
  check(
    ok.sent[0]?.url === realSig.uploadUrl &&
      form?.get("api_key") === "123456" &&
      form?.get("signature") === realSig.signature &&
      form?.get("timestamp") === String(realSig.timestamp) &&
      form?.get("folder") === realSig.folder &&
      form?.get("public_id") === realSig.publicId &&
      form?.get("file") instanceof Blob,
    "multipart envoyé directement à Cloudinary avec les champs signés",
  );
  check(sent?.secure_url === cloud.secure_url && fractions.join() === "0.5,1", "réponse et progression réelles");
  const ko = fakeXhr(400, { error: { message: "Invalid Signature" } });
  globalThis.XMLHttpRequest = ko.FakeXhr;
  const err = await sendToCloudinary(new Blob(["abc"]), "x", realSig).catch((e) => e.message);
  check(err === "Cloudinary a refusé le fichier (Invalid Signature).", "refus de Cloudinary expliqué", err);
  delete globalThis.XMLHttpRequest;
}
