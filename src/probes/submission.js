import net from "net";
import tls from "tls";
import { withTimeout } from "../shared/timeout.js";

export async function probeSubmission(host) {
  return await withTimeout(new Promise((resolve) => {
    const socket = net.createConnection(587, host);
    let banner = "";
    let ehloPhase = false;
    let starttlsAttempted = false;

    socket.setTimeout(3500);

    socket.on("data", (chunk) => {
      const text = chunk.toString();

      if (!ehloPhase) {
        banner += text;
        ehloPhase = true;
        socket.write("EHLO probe.local\r\n");
        return;
      }

      if (!starttlsAttempted && /STARTTLS/i.test(text)) {
        starttlsAttempted = true;
        socket.write("STARTTLS\r\n");
        return;
      }

      if (starttlsAttempted && /^220/i.test(text.trim())) {
        const secure = tls.connect({
          socket,
          servername: host,
          rejectUnauthorized: false
        }, () => {
          const cert = secure.getPeerCertificate(true);
          resolve({
            banner: banner.trim(),
            starttls: {
              subject: cert.subject,
              issuer: cert.issuer,
              fingerprint256: cert.fingerprint256,
              valid_to: cert.valid_to
            }
          });
          secure.destroy();
        });

        secure.on("error", () => resolve({ banner: banner.trim(), starttls: null }));
      }
    });

    socket.on("timeout", () => {
      socket.destroy();
      resolve(null);
    });

    socket.on("error", () => resolve(null));
  }), 4000, null);
}
