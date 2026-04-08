import { probeSMTP } from "../probes/smtp.js";
import { probeSubmission } from "../probes/submission.js";
import { probeIMAP } from "../probes/imap.js";
import { probeTLS } from "../probes/tlsprobe.js";
import { correlateTargets } from "../probes/correlation.js";

export async function probeRoute(req, res) {
  const sharedSecret = process.env.PROBE_SHARED_SECRET || "";
  if (sharedSecret && req.get("x-probe-secret") !== sharedSecret) {
    return res.status(403).json({ error: "forbidden" });
  }

  const {
    mx_hosts = [],
    hosts = [],
    options = {}
  } = req.body || {};

  const maxHosts = Math.min(options.max_hosts || 4, 6);

  const targetHosts = [...new Set([...mx_hosts, ...hosts])]
    .filter(Boolean)
    .slice(0, maxHosts);

  const targets = [];

  for (const host of targetHosts) {
    const [smtp, submission, imap, tls] = await Promise.all([
      options.smtp ? probeSMTP(host) : null,
      options.submission ? probeSubmission(host) : null,
      options.imap ? probeIMAP(host) : null,
      options.tls ? probeTLS(host, 443) : null
    ]);

    targets.push({ host, smtp, submission, imap, tls, starttls: submission?.starttls || null });
  }

  const correlation = correlateTargets(targets);

  return res.json({ targets, correlation });
}
