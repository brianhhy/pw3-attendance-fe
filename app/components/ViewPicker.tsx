import { LayoutGrid, List, Rows3 } from "lucide-react";
import { viewIds, views, type View } from "@/components/attendance/views";
import styles from "./picker.module.css";

const icons = { simple: Rows3, cards: LayoutGrid, list: List };

export default function ViewPicker({ view, onSelect }: { view: View; onSelect: (view: View) => void }) {
  return (
    <div className={styles.picker} role="group" aria-label="보기 방식">
      {viewIds.map((id) => {
        const Icon = icons[id];
        const { name } = views[id];
        return (
          <button type="button" key={id} aria-label={name} title={name} aria-pressed={view === id} onClick={() => onSelect(id)}>
            <Icon size={16} aria-hidden /> <span>{name}</span>
          </button>
        );
      })}
    </div>
  );
}
