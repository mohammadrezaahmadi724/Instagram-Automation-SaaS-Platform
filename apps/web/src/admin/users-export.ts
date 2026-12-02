import { getPrisma } from '@directora/db';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

function csvEscape(value: string) {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function userSearchWhere(query: string) {
  if (!query) return {};
  return {
    OR: [
      { displayName: { contains: query, mode: 'insensitive' as const } },
      { phoneE164: { contains: query } },
      { email: { contains: query, mode: 'insensitive' as const } },
    ],
  };
}

export async function exportUsersCsv(query: string) {
  const client = db();
  if (!client) return null;
  const users = await client.user.findMany({
    where: userSearchWhere(query),
    orderBy: { createdAt: 'desc' },
    take: 5000,
    include: {
      memberships: { include: { workspace: true } },
    },
  });
  const header = [
    'id',
    'displayName',
    'phoneE164',
    'email',
    'isActive',
    'isSuperAdmin',
    'adminInternalNote',
    'workspaceCount',
    'createdAt',
  ];
  const lines = [header.join(',')];
  for (const user of users) {
    lines.push(
      [
        csvEscape(user.id),
        csvEscape(user.displayName ?? ''),
        csvEscape(user.phoneE164 ?? ''),
        csvEscape(user.email ?? ''),
        user.isActive ? 'true' : 'false',
        user.isSuperAdmin ? 'true' : 'false',
        csvEscape(user.adminInternalNote ?? ''),
        String(user.memberships.length),
        csvEscape(user.createdAt.toISOString()),
      ].join(','),
    );
  }
  return lines.join('\n');
}