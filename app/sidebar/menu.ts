import {
  CalendarCheck, ChartColumn, ClipboardCheck, ContactRound, FileText, Gift,
  GraduationCap, HeartHandshake, KeyRound, LayoutDashboard, LogOut, Presentation,
  Settings, ShieldUser, UserRoundPlus, UsersRound, type LucideIcon,
} from "lucide-react";

export const designs = [
  { id: "tree", letter: "A", title: "트리형" },
  { id: "group", letter: "B", title: "그룹형" },
  { id: "rail", letter: "C", title: "아이콘 분리형" },
] as const;
export type Design = (typeof designs)[number]["id"];

// 시안에서는 실제 권한이나 행사 설정을 조회하지 않고 최고 관리자 메뉴를 보여 준다.
export interface Item {
  label: string;
  icon: LucideIcon;
  children?: Item[];
}

const home: Item[] = [
  { label: "대시보드", icon: LayoutDashboard },
  { label: "출석 체크", icon: ClipboardCheck },
];
const people = [
  { label: "학생", icon: GraduationCap },
  { label: "선생님", icon: Presentation },
];
const management: Item[] = [
  { label: "사용자 관리", icon: UsersRound, children: people },
  { label: "출결 관리", icon: CalendarCheck },
  { label: "계정 관리", icon: ShieldUser },
];
const reports: Item[] = [
  { label: "통계", icon: ChartColumn },
  { label: "월별 보고서", icon: FileText },
];
const events: Item[] = [
  { label: "부모님 출석체크", icon: HeartHandshake },
  {
    label: "친구초청예배", icon: Gift, children: [
      { label: "새친구 등록", icon: UserRoundPlus },
      { label: "등록된 친구", icon: ContactRound },
      { label: "상품 추첨", icon: Gift },
    ],
  },
];
export const account: Item[] = [
  { label: "비밀번호 변경", icon: KeyRound },
  { label: "로그아웃", icon: LogOut },
];

export function menuSections(design: Design, showEvents: boolean) {
  const extra = showEvents ? events : [];
  if (design === "tree") {
    return [{ title: "전체 메뉴", items: [
      ...home, ...extra, { label: "관리", icon: Settings, children: management }, ...reports,
    ] }];
  }
  return [
    { title: "주요 메뉴", items: home },
    ...(showEvents ? [{ title: "이벤트", items: events }] : []),
    { title: "관리", items: design === "group" ? [...people, ...management.slice(1)] : management },
    { title: "분석", items: reports },
  ];
}

// 상위 메뉴 이름으로 검색해도 그 아래에서 바로 이동할 수 있는 항목을 찾는다.
export function leaves(items: Item[], query = ""): Item[] {
  return items.flatMap(item => {
    const matches = item.label.replaceAll(" ", "").includes(query);
    if (item.children) return leaves(item.children, matches ? "" : query);
    return matches ? [item] : [];
  });
}
