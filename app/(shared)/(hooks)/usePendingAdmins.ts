import { useQuery } from "@tanstack/react-query";
import { getAdmins } from "../(api)/admin";
import { queryKeys } from "../(api)/queryKeys";

// 승인을 기다리는 가입 신청. 사이드바 알림과 모바일 메뉴 버튼이 함께 쓴다.
export function usePendingAdmins() {
  return useQuery({
    queryKey: queryKeys.pendingAdmins(),
    queryFn: () => getAdmins(),
    select: (admins) => admins.filter((admin) => admin.approvalStatus === "PENDING"),
    retry: false,
  });
}
