import { isAxiosError } from "axios";

export function errorMessage(error: unknown, fallback: string) {
  if (isAxiosError(error)) {
    if (error.response?.status === 403) return "승인된 슈퍼 어드민만 처리할 수 있습니다.";
    if (error.response?.status === 404) return "계정을 찾을 수 없습니다. 목록을 새로고침해주세요.";
    const message = error.response?.data?.message;
    if (typeof message === "string") return message;
  }
  return fallback;
}
