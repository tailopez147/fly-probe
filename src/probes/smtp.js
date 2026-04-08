import net from "net";
import { withTimeout } from "../shared/timeout.js";

export async function probeSMTP(host) {
  return await withTimeout(new Promise((resolve) => {
    const socket = net.createConnection(25, host);
    let banner = "";
    let stage = "banner";
    let ehloLines = [];

    socket.setTimeout(3000);

    socket.on("data", (chunk) => {
      const text = chunk.toString();
      if (stage === "banner") {
        banner += text;
        stage = "ehlo";
        socket.write("EHLO probe.local\r\n");
        return;
      }

      if (stage === "ehlo") {
        ehloLines.push(...text.split("\n").map(x => x.trim()).filter(Boolean));
        socket.destroy();
        resolve({
          banner: banner.trim(),
          ehlo: ehloLines.map(x => x.replace(/^250[- ]/, "")).filter(Boolean)
        });
      }
    });

    socket.on("timeout", () => {
      socket.destroy();
      resolve(null);
    });

    socket.on("error", () => resolve(null));
  }), 3500, null);
}
