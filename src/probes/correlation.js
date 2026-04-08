export function correlateTargets(targets) {
  const fps = targets.map(t => t.tls?.fingerprint256 || t.starttls?.fingerprint256).filter(Boolean);
  const unique = new Set(fps);

  return {
    total_targets: targets.length,
    same_tls_fingerprint: unique.size <= 1 && fps.length > 0
  };
}
