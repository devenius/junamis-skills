export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function findDuplicateIds(items) {
  const seen = new Set();
  const dup = new Set();
  for (const item of items) {
    if (seen.has(item.id)) dup.add(item.id);
    seen.add(item.id);
  }
  return [...dup];
}

export function hasRequiredSections(text, sections) {
  return sections.filter(re => !re.test(text));
}

export function containsRuntimeCoupling(text) {
  return [/\.junamis\b/, /\.orchestrator\b/, /~\/\.config\/junamis/, /skills-lock\.json/, /agent-permissions/, /route-external/]
    .filter(re => re.test(text))
    .map(re => re.source);
}

export function isGenericPlan(text, id) {
  const bullets = (text.match(/^[-*] /gm) || []).length;
  const mentionsId = text.includes(id);
  const mentionsFamily = /family|capability|skill/i.test(text);
  return !mentionsId || bullets < 8 || !mentionsFamily;
}
