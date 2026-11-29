/**
 * Maps API path prefixes to the owning team + contract file, so a page whose
 * backend endpoint is not implemented yet can say exactly who owns it.
 * Source of truth: team-handoffs/integration/integration-map.md
 */
export interface ContractOwner {
  team: 'Team 1 · Academic' | 'Team 2 · AI' | 'Team 3 · Platform' | 'Unassigned';
  contract: string;
}

const RULES: Array<[RegExp, ContractOwner]> = [
  [/^\/(ai|interventions|analytics\/(risk|top-at-risk|system-alerts|alerts))/, { team: 'Team 2 · AI', contract: 'team-handoffs/team-2-ai/OUTPUT/ai-api-contract.yaml' }],
  [/^\/(auth|users|roles|permissions|notifications|announcements|audit-logs|settings|messages|import-jobs|export-jobs)/, { team: 'Team 3 · Platform', contract: 'team-handoffs/team-3-platform/OUTPUT/auth-api-contract.yaml' }],
  [/^\/finance/, { team: 'Unassigned', contract: 'docs/TEAM_INTEGRATION_GUIDE.md §12 (finance decision pending)' }],
  [/^\/(students|courses|sections|enrollments|attendance|grades|assessments|transcripts|academic|departments|faculties|programs|semesters|staff|materials|document-requests|analytics|me\/)/, { team: 'Team 1 · Academic', contract: 'team-handoffs/team-1-academic/OUTPUT/academic-api-contract.yaml' }],
];

export function ownerForPath(path: string): ContractOwner | null {
  for (const [re, owner] of RULES) if (re.test(path)) return owner;
  return null;
}
