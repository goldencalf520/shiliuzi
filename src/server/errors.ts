export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code: number = status,
  ) {
    super(message);
  }
}

export const assert: (cond: unknown, status: number, message: string) => asserts cond = (cond, status, message) => {
  if (!cond) throw new ApiError(status, message);
};
