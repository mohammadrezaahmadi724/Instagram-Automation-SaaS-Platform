import type { ReactNode } from 'react';
import { SearchX } from 'lucide-react';
import { Icon } from './icon';
import {
  IllustrationAutomations,
  IllustrationInbox,
  IllustrationInstagram,
  IllustrationLogs,
} from '../illustrations/panel-empty';

const scene = {
  'first-use': IllustrationInbox,
  filter: null,
  automations: IllustrationAutomations,
  logs: IllustrationLogs,
  instagram: IllustrationInstagram,
} as const;

export function EmptyState({
  kind,
  title,
  description,
  action,
}: {
  kind: keyof typeof scene;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  const Scene = kind === 'filter' ? null : scene[kind];
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed border-border bg-surface p-6 shadow-sm">
      {kind === 'filter' ? (
        <SearchX className="size-6 text-muted" aria-hidden="true" />
      ) : Scene ? (
        <Scene />
      ) : (
        <Icon name="dashboard" size={24} className="text-muted" />
      )}
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <p className="max-w-prose text-sm text-subtle">{description}</p>
      {action}
    </div>
  );
}
