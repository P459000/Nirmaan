import api from "./api";

export const getUsers = async () => {
  const response = await api.get("/users");
  return response.data?.data || { users: [], roles: [] };
};

export const createUser = async (payload) => {
  const response = await api.post("/users", payload);
  return response.data?.data;
};

export const updateUser = async (userId, payload) => {
  const response = await api.patch(`/users/${userId}`, payload);
  return response.data?.data;
};
