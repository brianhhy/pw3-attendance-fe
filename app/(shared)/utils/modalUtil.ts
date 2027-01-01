export const formatPhoneNumber = (value: string): string => {
  const numbers = value.replace(/[^\d]/g, '');
  
  if (numbers.length <= 3) {
    return numbers;
  } else if (numbers.length <= 7) {
    return `${numbers.slice(0, 3)}-${numbers.slice(3)}`;
  } else {
    return `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}-${numbers.slice(7, 11)}`;
  }
};

// 관리자 연락처는 숫자만 저장된다. 휴대폰 번호일 때만 하이픈을 넣고 다른 번호는 숫자 그대로 보여준다.
export const formatAdminPhone = (value: string): string => {
  const numbers = value.replace(/\D/g, '');
  return /^01\d{8,9}$/.test(numbers) ? formatPhoneNumber(numbers) : numbers;
};

export const adminPhoneError = (value: string): string => {
  const { length } = value.replace(/\D/g, '');
  return length > 0 && (length < 9 || length > 15) ? '연락처는 숫자 9~15자리여야 합니다.' : '';
};

export const handlePhoneNumberChange = (
  value: string,
  onChange: (formattedValue: string) => void
): void => {
  const formatted = formatPhoneNumber(value);
  onChange(formatted);
};

