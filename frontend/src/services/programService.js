import api from "./api";

export const getPrograms = async () => {
  const response = await api.get("/programs");
  return response.data?.data || [];
};

export const getProgramById = async (programId) => {
  const response = await api.get(`/programs/${programId}`);
  return response.data?.data;
};
