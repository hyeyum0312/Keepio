import { Prisma } from "../generated/prisma/client.js";

const FOREIGN_KEY_VIOLATION = "23503";
const DEADLOCK_DETECTED = "40P01";
// 사용자를 가리키는 FK는 모두 이 이름으로 끝난다(user_id, owner_user_id)
const USER_FK_SUFFIX = "_user_id_fkey";

// 없는 사용자로 저장하려 한 오류. 탈퇴한 계정의 남은 Access Token(최대 15분)이 원인이다(FEAT-019 AC-11).
// Prisma 메서드(P2003)와 직접 쓴 SQL(P2010)이 코드가 달라 PostgreSQL 원래 코드로 본다
export function isMissingUserError(error: unknown): boolean {
  const cause = driverCause(error);
  return (
    cause?.originalCode === FOREIGN_KEY_VIOLATION &&
    (cause.constraint?.index?.endsWith(USER_FK_SUFFIX) ?? false)
  );
}

// 두 트랜잭션이 서로의 잠금을 기다려 PostgreSQL이 한쪽을 되돌린 오류. 다시 시도하면 된다
export function isDeadlockError(error: unknown): boolean {
  return (
    driverCause(error)?.originalCode === DEADLOCK_DETECTED ||
    (error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034")
  );
}

interface DriverCause {
  originalCode?: string;
  constraint?: { index?: string };
}

function driverCause(error: unknown): DriverCause | undefined {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const wrapped = error.meta?.driverAdapterError as
      { cause?: DriverCause } | undefined;
    return wrapped?.cause;
  }
  // 트랜잭션 안에서는 감싸지 않은 드라이버 오류가 그대로 나올 수 있다
  if (error instanceof Error && error.name === "DriverAdapterError") {
    return error.cause as DriverCause | undefined;
  }
  return undefined;
}
