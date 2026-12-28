/** 한 사용자의 데이터 전체. 오래된 것부터 읽힌다. */
export const createUserRange = (userId: string) =>
  IDBKeyRange.bound([userId, -Infinity], [userId, Infinity])
