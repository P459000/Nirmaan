import api from "./api";

export const createEnrollment = async (payload) => {
  const response = await api.post("/enrollments", payload);
  return response.data?.data;
};

export const getEnrollments = async (params = {}) => {
  const response = await api.get("/enrollments", { params });
  return response.data?.data || [];
};

export const getEnrollmentById = async (enrollmentId) => {
  const response = await api.get(`/enrollments/${enrollmentId}`);
  return response.data?.data;
};

export const updateEnrollment = async (enrollmentId, payload) => {
  const response = await api.put(`/enrollments/${enrollmentId}`, payload);
  return response.data?.data;
};

export const updateEnrollmentStatus = async (enrollmentId, payload) => {
  const response = await api.patch(`/enrollments/${enrollmentId}/status`, payload);
  return response.data?.data;
};

export const getEnrollmentStatusHistory = async (enrollmentId) => {
  const response = await api.get(`/enrollments/${enrollmentId}/history`);
  return response.data?.data || [];
};

export const getBeneficiaryEnrollments = async (beneficiaryId) => {
  const response = await api.get(`/beneficiaries/${beneficiaryId}/enrollments`);
  return response.data?.data || [];
};
