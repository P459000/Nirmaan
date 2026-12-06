import api from "./api";

export const login = async (payload) => {
  const response = await api.post("/auth/login", payload);
  return response.data?.data;
};

export const getMe = async () => {
  const response = await api.get("/auth/me");
  return response.data?.data;
};

export const logout = async () => {
  const response = await api.post("/auth/logout");
  return response.data?.data;
};
