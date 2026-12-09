import api from "./api";

export const DONOR_TYPE_LABELS = {
  INDIVIDUAL: "Individual",
  ORGANISATION: "Organisation",
};

export const getDonors = async () => {
  const response = await api.get("/donors");
  return response.data?.data || [];
};

export const getDonorById = async (donorId) => {
  const response = await api.get(`/donors/${donorId}`);
  return response.data?.data;
};

export const createDonor = async (payload) => {
  const response = await api.post("/donors", payload);
  return response.data?.data;
};
