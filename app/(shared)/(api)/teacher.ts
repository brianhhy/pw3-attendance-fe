import axios from "./apiClient";

interface NewTeacherFormData {
  name: string;
  birth: string;
  sex: string;
  phone: string;
  teacherType: string;
  memo: string;
  registeredAt: string;
}

export type LeaveReason = "MILITARY" | "STUDY_ABROAD" | "OTHER";

export interface TeacherLeave {
  id: number;
  startDate: string; // yyyy-MM-dd
  returnDate: string | null; // 다시 나오는 첫날. null이면 복귀 미정
  reason: LeaveReason;
  memo: string | null;
}

export type TeacherLeaveInput = Omit<TeacherLeave, "id">;

// 선생님 목록을 조회한다. date(yyyy-MM-dd)를 주면 그날의 명단(이후 삭제된 선생님 포함)이,
// 없으면 현재 선생님 전체(휴직 중 포함)가 온다. React Query에는 반드시 화살표 함수로 감싸 넘긴다.
export const getTeacherList = async (date?: string) => {
    const response = await axios.get(`${process.env.API_URL}/teacher`, { params: { date } });
    return response.data;
}

// 새 선생님을 추가한다. teacherType은 대문자로 변환하여 전송하며, 서버 에러 메시지를 포함한 에러를 throw한다.
export const addNewTeacher = async (formData: NewTeacherFormData) => {
  try {
    const payload: any = {};

    payload.name = formData.name;
    payload.sex = formData.sex;

    if (formData.birth) payload.birth = formData.birth;
    if (formData.phone) payload.phone = formData.phone;
    if (formData.memo) payload.memo = formData.memo;
    // 생략하면 추가할 때는 오늘, 수정할 때는 기존 값이 유지된다.
    if (formData.registeredAt) payload.registeredAt = formData.registeredAt;

    if (formData.teacherType && formData.teacherType.trim() !== "") {
      const typeMap: { [key: string]: string } = {
        "teacher": "TEACHER",
        "helper": "HELPER",
        "pastor": "PASTOR"
      };
      const upperType = typeMap[formData.teacherType.toLowerCase()] || formData.teacherType.toUpperCase();
      payload.teacherType = upperType;
    }

    const response = await axios.post(`${process.env.API_URL}/teacher`, payload, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    return response.data;
  } catch (error: any) {
    const errorData = error.response?.data;
    const enhancedError = new Error(
      errorData?.message ||
      errorData?.error ||
      error.message ||
      "선생님 추가에 실패했습니다."
    );
    (enhancedError as any).response = error.response;
    throw enhancedError;
  }
};

// 특정 선생님의 정보를 수정한다. teacherType은 대문자로 변환하여 전송하며, 서버 에러 메시지를 포함한 에러를 throw한다.
export const updateTeacher = async (teacherId: number, formData: NewTeacherFormData) => {
  try {
    const payload: any = {};

    payload.name = formData.name;
    payload.sex = formData.sex;

    if (formData.birth) payload.birth = formData.birth;
    if (formData.phone) payload.phone = formData.phone;
    if (formData.memo) payload.memo = formData.memo;
    // 생략하면 추가할 때는 오늘, 수정할 때는 기존 값이 유지된다.
    if (formData.registeredAt) payload.registeredAt = formData.registeredAt;

    if (formData.teacherType && formData.teacherType.trim() !== "") {
      const typeMap: { [key: string]: string } = {
        "teacher": "TEACHER",
        "helper": "HELPER",
        "pastor": "PASTOR"
      };
      const upperType = typeMap[formData.teacherType.toLowerCase()] || formData.teacherType.toUpperCase();
      payload.teacherType = upperType;
    }

    const response = await axios.put(`${process.env.API_URL}/teacher/${teacherId}`, payload, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    return response.data;
  } catch (error: any) {
    const errorData = error.response?.data;
    const enhancedError = new Error(
      errorData?.message ||
      errorData?.error ||
      error.message ||
      "선생님 수정에 실패했습니다."
    );
    (enhancedError as any).response = error.response;
    throw enhancedError;
  }
};

// 특정 선생님을 삭제한다.
export const deleteTeacher = async (teacherId: number) => {
    const response = await axios.delete(`${process.env.API_URL}/teacher/${teacherId}`);
    return response.data;
}

const leavesUrl = (teacherId: number) => `${process.env.API_URL}/teacher/${teacherId}/leaves`;

// 휴직 기록 전체를 최근 순으로 조회한다. 아직 시작하지 않은 휴직도 들어 있다.
export const getTeacherLeaves = async (teacherId: number): Promise<TeacherLeave[]> => {
  const response = await axios.get(leavesUrl(teacherId));
  return response.data;
};

export const addTeacherLeave = async (teacherId: number, input: TeacherLeaveInput) => {
  await axios.post(leavesUrl(teacherId), input);
};

// 전체를 덮어쓴다. 빠뜨린 값은 지워지므로 항상 모든 값을 보낸다.
export const updateTeacherLeave = async (teacherId: number, leaveId: number, input: TeacherLeaveInput) => {
  await axios.put(`${leavesUrl(teacherId)}/${leaveId}`, input);
};

// 잘못 등록한 기록을 지울 때만 쓴다. 복귀는 updateTeacherLeave로 returnDate를 넣는다.
export const deleteTeacherLeave = async (teacherId: number, leaveId: number) => {
  await axios.delete(`${leavesUrl(teacherId)}/${leaveId}`);
};
