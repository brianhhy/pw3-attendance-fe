import type { ReactElement } from "react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { statusLabel, type Mark, type Person } from "./rosterData";

interface Props {
  person: Person;
  // 학생은 반, 선생님은 담임 반이나 역할
  group: string;
  children: ReactElement;
}

const statuses = Object.entries(statusLabel) as [Mark, string][];

// 우클릭하거나 길게 누르면 시각과 관계없이 상태를 직접 고른다. 이미 체크한 사람도 바꿀 수 있다.
export default function StatusMenu({ person, group, children }: Props) {
  const current = person.recorded ?? person.status ?? "";
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild disabled={person.deleted}>{children}</ContextMenuTrigger>
      <ContextMenuContent className="min-w-40 rounded-xl border-gray-200 bg-white p-1.5 text-gray-900 shadow-lg dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100">
        <ContextMenuLabel>
          {person.name}
          <span className="block text-xs font-normal text-gray-500 dark:text-gray-400">{group}</span>
        </ContextMenuLabel>
        <ContextMenuSeparator className="bg-gray-200 dark:bg-gray-700" />
        <ContextMenuRadioGroup value={current}
          onValueChange={(status) => { if (status !== current) void person.onMark(status as Mark); }}>
          {statuses.map(([status, label]) => (
            <ContextMenuRadioItem key={status} value={status}
              className="cursor-pointer rounded-lg py-2 focus:bg-gray-100 dark:focus:bg-gray-700">
              {label}
            </ContextMenuRadioItem>
          ))}
        </ContextMenuRadioGroup>
      </ContextMenuContent>
    </ContextMenu>
  );
}
