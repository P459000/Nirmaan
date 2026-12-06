import api from "./api";

export const createBeneficiary = async (payload) => {
  const response = await api.post("/beneficiaries", payload);
  return response.data?.data;
};

export const getBeneficiaries = async (params = {}) => {
  const response = await api.get("/beneficiaries", { params });
  return response.data?.data || [];
};

export const getBeneficiaryById = async (beneficiaryId) => {
  const response = await api.get(`/beneficiaries/${beneficiaryId}`);
  return response.data?.data;
};

export const updateBeneficiary = async (beneficiaryId, payload) => {
  const response = await api.put(`/beneficiaries/${beneficiaryId}`, payload);
  return response.data?.data;
};
