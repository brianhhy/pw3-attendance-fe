const kstDate = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
});

// KST 기준 오늘 날짜를 YYYY-MM-DD 형식으로 반환 (서버 시간대가 UTC여도 동일)
export const getTodayKST = (): string => kstDate.format(new Date());

// YYYY-MM-DD 날짜에 일수를 더한다. 시간대의 영향을 받지 않도록 UTC로 계산한다.
export const addDays = (date: string, days: number): string => {
    const next = new Date(`${date}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + days);
    return next.toISOString().slice(0, 10);
};

const getWeekday = (date: string): number => new Date(`${date}T00:00:00Z`).getUTCDay();

export const isSunday = (date: string): boolean => getWeekday(date) === 0;

// 출석은 일요일에만 기록하며, 그 기록을 일요일부터 토요일까지 한 주 동안 보여준다.
// 어떤 날짜든 그 주의 출석 기준일인 일요일로 바꾼다.
export const getAttendanceSunday = (date: string = getTodayKST()): string =>
    addDays(date, -getWeekday(date));

// 조회 날짜에 해당하는 학년도. 학년도는 1월에 시작하므로 날짜의 연도와 같다.
export const getSchoolYear = (date: string): number => Number(date.slice(0, 4));

// 출석 주간을 "2026년 12월 20일 (일) ~ 12월 26일 (토)" 형식으로 반환
export const formatAttendanceWeek = (date: string): string => {
    const sunday = getAttendanceSunday(date);
    const saturday = addDays(sunday, 6);
    const [year, month, day] = sunday.split("-").map(Number);
    const [endYear, endMonth, endDay] = saturday.split("-").map(Number);
    const end = `${endYear === year ? "" : `${endYear}년 `}${endMonth}월 ${endDay}일`;
    return `${year}년 ${month}월 ${day}일 (일) ~ ${end} (토)`;
};

// <input type="date">에서 일요일만 고를 수 있게 하는 속성. min이 일요일이어야 7일 간격이 일요일에 맞는다.
export const sundayInputProps = { min: "2023-01-01", step: 7 } as const;
