export const ApiResponse = {
  success: data => ({
    success: true,
    data,
    error: null,
  }),
  error: (message, code = 500, details = null) => ({
    success: false,
    data: null,
    error: { message, code, details },
  }),
};
