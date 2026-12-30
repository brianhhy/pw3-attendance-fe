"use client";

import { useEffect, useEffectEvent } from "react";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../(api)/queryKeys";
import type { ClassData } from "./useStudentAttendance";
import type { TeacherAttendanceStatuses } from "./useTeacherAttendance";

interface AttendanceMessage {
  type: "STUDENT" | "TEACHER";
  id: number;
  name: string;
  status: "ATTEND" | "LATE" | "ABSENT" | "OTHER";
  timestamp: string;
  // 저장한 시각이 아니라 출석 대상 날짜(yyyy-MM-dd)
  date: string;
  studentId: number | null;
}

const mapStatus = (status: string): ClassData["students"][number]["status"] => {
  if (status === "ATTEND") return "attended";
  if (status === "LATE") return "late";
  if (status === "ABSENT") return "absent";
  if (status === "OTHER") return "other";
  return undefined;
};

// 실시간 주소는 API 서버와 같은 호스트의 /ws-attendance 이다(/api 하위가 아님).
const socketUrl = `${(process.env.API_URL ?? "").replace(/\/$/, "").replace(/\/api$/, "")}/ws-attendance`;

export function useAttendanceWebSocket(date: string) {
  const queryClient = useQueryClient();

  // 항상 현재 선택된 날짜를 읽으므로 날짜가 바뀌어도 다시 연결하지 않는다.
  const applyMessage = useEffectEvent((data: AttendanceMessage) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.dailySummary(data.date) });
    if (data.date !== date) return;

    // 아직 불러오는 중인 날짜에는 쓰지 않는다. 일부만 담긴 명단이 먼저 보이게 된다.
    if (data.type === "TEACHER") {
      queryClient.setQueryData<TeacherAttendanceStatuses>(
        queryKeys.teacherAttendance(date),
        (old) => old && ({ ...old, [data.id]: { status: data.status } })
      );
      return;
    }

    const mappedStatus = mapStatus(data.status);
    if (!mappedStatus) return;

    queryClient.setQueryData<ClassData[]>(
      queryKeys.studentAttendance(date),
      (old) =>
        old?.map((classItem) => ({
          ...classItem,
          students: classItem.students.map((student) =>
            student.id === data.studentId
              ? { ...student, status: mappedStatus }
              : student
          ),
        }))
    );
  });

  useEffect(() => {
    let closed = false;
    const client = new Client({
      webSocketFactory: () => new SockJS(socketUrl),
      onConnect: () => {
        client.subscribe("/topic/attendance", (message) => {
          applyMessage(JSON.parse(message.body));
        });
      },
      onStompError: (frame) => {
        console.error("[WS] STOMP 에러:", frame.headers.message);
      },
      onWebSocketError: () => {
        // 연결 도중 페이지를 떠나면 정상 종료여도 에러가 발생하므로 무시한다.
        if (closed) return;
        console.warn("[WS] 실시간 연결에 실패해 잠시 후 다시 시도합니다.");
      },
    });

    client.activate();
    return () => {
      closed = true;
      client.deactivate();
    };
  }, []);
}
