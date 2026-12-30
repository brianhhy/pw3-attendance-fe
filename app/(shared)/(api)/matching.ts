import axios from "./apiClient";

interface AssignStudentRequest {
  studentId: number;
  classRoomId: number;
  schoolYear: number;
}

interface AssignTeacherRequest {
  teacherId: number;
  classRoomId: number;
  schoolYear: number;
}

// 학생 배정
export const assignStudentToClass = async (data: AssignStudentRequest) => {
  try {
    const response = await axios.post(
      `${process.env.API_URL}/student-classes`,
      {
        studentId: data.studentId,
        classRoomId: data.classRoomId,
        schoolYear: data.schoolYear,
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
    return response.data;
  } catch (error: any) {
    console.error("Student Assignment API Error Response:", error.response?.data);
    console.error("Student Assignment API Error Status:", error.response?.status);
    throw error;
  }
};

// 학생의 반을 바꾼다. 출석 기록은 유지된다.
export const changeStudentClass = async (data: AssignStudentRequest) => {
  await axios.put(`${process.env.API_URL}/student-classes`, data);
};

// 선생님 배정
export const assignTeacherToClass = async (data: AssignTeacherRequest) => {
  try {
    const response = await axios.post(
      `${process.env.API_URL}/teacher-classes`,
      {
        teacherId: data.teacherId,
        classRoomId: data.classRoomId,
        schoolYear: data.schoolYear,
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
    return response.data;
  } catch (error: any) {
    console.error("Teacher Assignment API Error Response:", error.response?.data);
    console.error("Teacher Assignment API Error Status:", error.response?.status);
    throw error;
  }
};
