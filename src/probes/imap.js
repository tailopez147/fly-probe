import tls from "tls";
import { withTimeout } from "../shared/timeout.js";

export async function probeIMAP(host) {
  return await withTimeout(new Promise((resolve) => {
    const socket = tls.connect(993, host, {
      servername: host,
      rejectUnauthorized: false
    });

    let data = "";
    let asked = false;

    socket.setTimeout(3500);

    socket.on("data", (chunk) => {
      data += chunk.toString();

      if (!asked && /\* OK/i.test(data)) {
        asked = true;
        socket.write("a1 CAPABILITY\r\n");
        return;
      }

      const match = data.match(/\* CAPABILITY (.*)/i);
      if (match) {
        resolve({
          banner: data.split("\n")[0]?.trim() || "",
          capabilities: match[1].split(" ").map(x => x.trim()).filter(Boolean)
        });
        socket.destroy();
      }
    });

    socket.on("timeout", () => {
      socket.destroy();
      resolve(null);
    });

    socket.on("error", () => resolve(null));
  }), 4000, null);
}
