import tls from "tls";
import { withTimeout } from "../shared/timeout.js";

export async function probeTLS(host, port = 443) {
  return await withTimeout(new Promise((resolve) => {
    const socket = tls.connect(port, host, {
      servername: host,
      rejectUnauthorized: false
    });

    socket.setTimeout(3000);

    socket.on("secureConnect", () => {
      const cert = socket.getPeerCertificate(true);
      resolve({
        subject: cert.subject,
        issuer: cert.issuer,
        fingerprint256: cert.fingerprint256,
        valid_to: cert.valid_to,
        san: cert.subjectaltname
      });
      socket.destroy();
    });

    socket.on("timeout", () => {
      socket.destroy();
      resolve(null);
    });

    socket.on("error", () => resolve(null));
  }), 3500, null);
}
