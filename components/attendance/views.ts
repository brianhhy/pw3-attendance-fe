export const views = {
  simple: { name: "기본형" },
  cards: { name: "카드형" },
  list: { name: "목록형" },
} as const;

export type View = keyof typeof views;
export const viewIds = Object.keys(views) as View[];

export function resolveView(value: string | undefined, fallback: View): View {
  return viewIds.find((id) => id === value) ?? fallback;
}
