import { getPrisma } from '@directora/db';
import { contactCreateSchema, contactPatchSchema, contactQuerySchema, parsePhone } from './schemas';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('database is unavailable');
  return getPrisma(url);
}

export async function listContacts(workspaceId: string, rawQuery: Record<string, string | undefined>) {
  const query = contactQuerySchema.parse(rawQuery);
  const where = {
    workspaceId,
    ...(query.tag ? { tags: { has: query.tag } } : {}),
    ...(query.hasPhone === '1' ? { phoneE164: { not: null } } : {}),
    ...(query.hasPhone === '0' ? { phoneE164: null } : {}),
    ...(query.source ? { source: query.source } : {}),
    ...(query.q
      ? {
          OR: [
            { displayName: { contains: query.q, mode: 'insensitive' as const } },
            { instagramUsername: { contains: query.q, mode: 'insensitive' as const } },
            { phoneE164: { contains: query.q } },
            { notes: { contains: query.q, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };
  const [rows, total, withPhone] = await Promise.all([
    db().workspaceContact.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    db().workspaceContact.count({ where }),
    db().workspaceContact.count({ where: { workspaceId, phoneE164: { not: null } } }),
  ]);
  return { rows, total, page: query.page, pageSize: query.pageSize, withPhone };
}

export async function createContact(workspaceId: string, input: unknown) {
  const parsed = contactCreateSchema.parse(input);
  const phoneE164 = parsePhone(parsed.phone);
  return db().workspaceContact.create({
    data: {
      workspaceId,
      displayName: parsed.displayName ?? null,
      instagramUsername: parsed.instagramUsername?.replace(/^@/, '') ?? null,
      phoneE164,
      tags: parsed.tags,
      notes: parsed.notes ?? null,
      source: parsed.source,
    },
  });
}

export async function updateContact(workspaceId: string, id: string, input: unknown) {
  const parsed = contactPatchSchema.parse(input);
  const existing = await db().workspaceContact.findFirst({ where: { id, workspaceId } });
  if (!existing) return null;
  const phoneE164 =
    parsed.phone === undefined ? undefined : parsed.phone ? parsePhone(parsed.phone) : null;
  return db().workspaceContact.update({
    where: { id: existing.id },
    data: {
      ...(parsed.displayName !== undefined ? { displayName: parsed.displayName || null } : {}),
      ...(parsed.instagramUsername !== undefined
        ? { instagramUsername: parsed.instagramUsername?.replace(/^@/, '') || null }
        : {}),
      ...(phoneE164 !== undefined ? { phoneE164 } : {}),
      ...(parsed.tags !== undefined ? { tags: parsed.tags } : {}),
      ...(parsed.notes !== undefined ? { notes: parsed.notes || null } : {}),
      ...(parsed.source !== undefined ? { source: parsed.source } : {}),
    },
  });
}

export async function importContactsCsv(workspaceId: string, csvText: string) {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const header = lines[0]?.toLowerCase();
  const start = header?.includes('name') || header?.includes('نام') ? 1 : 0;
  let created = 0;
  for (const line of lines.slice(start)) {
    const parts = line.split(/[,;\t]/).map((p) => p.trim().replace(/^"|"$/g, ''));
    if (!parts.length) continue;
    const [name, username, phone, tagCol, notes] = parts;
    const tags = tagCol ? tagCol.split('|').map((t) => t.trim()).filter(Boolean) : [];
    await db().workspaceContact.create({
      data: {
        workspaceId,
        displayName: name || null,
        instagramUsername: username?.replace(/^@/, '') || null,
        phoneE164: phone ? parsePhone(phone) : null,
        tags,
        notes: notes || null,
        source: 'MANUAL',
      },
    });
    created += 1;
  }
  return created;
}

export async function panelSearch(workspaceId: string, q: string) {
  const needle = q.trim();
  if (needle.length < 2) return { contacts: [], rules: [] };
  const [contacts, rules] = await Promise.all([
    db().workspaceContact.findMany({
      where: {
        workspaceId,
        OR: [
          { displayName: { contains: needle, mode: 'insensitive' as const } },
          { instagramUsername: { contains: needle, mode: 'insensitive' as const } },
          { phoneE164: { contains: needle } },
        ],
      },
      take: 8,
      orderBy: { updatedAt: 'desc' },
    }),
    db().automationRule.findMany({
      where: {
        workspaceId,
        OR: [
          { name: { contains: needle, mode: 'insensitive' } },
          { keywords: { hasSome: [needle] } },
        ],
      },
      take: 8,
      orderBy: { updatedAt: 'desc' },
    }),
  ]);
  return { contacts, rules };
}