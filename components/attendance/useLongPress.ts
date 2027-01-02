import { useRef, type MouseEvent, type PointerEvent } from "react";

const HOLD_MS = 500;
const MOVE_LIMIT = 10; // 손가락은 가만히 있어도 조금씩 흔들린다.

// 손가락이나 마우스 왼쪽 버튼으로 꾹 누르면 우클릭과 같은 메뉴를 연다.
export function useLongPress() {
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);
  // 꾹 눌러 메뉴를 연 뒤 손을 뗄 때, 출석 버튼이나 메뉴 항목이 같이 눌리지 않게 한다.
  const held = useRef(false);

  const cancel = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  };

  return {
    triggerProps: {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        cancel();
        held.current = false;
        if (event.button !== 0 || !event.isPrimary) return;
        const { currentTarget, clientX, clientY } = event;
        const timer = window.setTimeout(() => {
          currentTarget.dispatchEvent(new window.MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX, clientY }));
        }, HOLD_MS);
        press.current = { timer, x: clientX, y: clientY };
      },
      onPointerMove: (event: PointerEvent) => {
        if (press.current && Math.hypot(event.clientX - press.current.x, event.clientY - press.current.y) > MOVE_LIMIT) cancel();
      },
      onPointerUp: cancel,
      onPointerCancel: cancel,
      onPointerLeave: cancel,
      // 안드로이드는 꾹 누르면 브라우저가 직접 이 이벤트를 보내기도 한다.
      onContextMenu: () => {
        if (press.current) held.current = true;
        cancel();
      },
      onClickCapture: (event: MouseEvent) => {
        if (!held.current || event.detail === 0) return;
        event.preventDefault();
        event.stopPropagation();
      },
    },
    contentProps: {
      onPointerDownCapture: () => { held.current = false; },
      onPointerUpCapture: (event: PointerEvent) => {
        if (held.current) event.stopPropagation();
        held.current = false;
      },
    },
  };
}
