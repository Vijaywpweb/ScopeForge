import axios from "axios";

const api = axios.create({ baseURL: "", timeout: 30000 });

export default api;

// -- Generation
export const startGeneration = (body: unknown) => api.post("/api/generate", body);
export const getRunStatus = (runId: string) => api.get(`/api/generate/${runId}/status`);
export const getRunPlan = (runId: string) => api.get(`/api/generate/${runId}/plan`);
export const getRunTasks = (runId: string) => api.get(`/api/generate/${runId}/tasks`);
export const getRunTaskValidations = (runId: string) => api.get(`/api/generate/${runId}/task-validations`);
export const downloadTaskSheet = (runId: string) =>
  api.get(`/api/generate/${runId}/tasksheet`, { responseType: "blob" });
export const cancelRun = (runId: string) => api.delete(`/api/generate/${runId}`);
export const retryRun = (runId: string) => api.post(`/api/generate/${runId}/retry`);

// -- Library
export const getSOPs = (params: Record<string, unknown>) => api.get("/api/sops", { params });
export const getSOPById = (id: string) => api.get(`/api/sops/${id}`);
export const downloadSOP = (id: string) => api.get(`/api/sops/${id}/download`, { responseType: "blob" });

// -- Knowledge Base
export const addToKB = (formData: FormData) => api.post("/api/kb/add", formData);
export const getKBStats = () => api.get("/api/kb/stats");
export const getKBDocs = (collection?: string) =>
  api.get("/api/kb/docs", { params: collection ? { collection } : undefined });
export const deleteFromKB = (id: string, collection?: string) =>
  api.delete(`/api/kb/${id}`, { params: collection ? { collection } : undefined });

// -- Dashboard / Stats
export const getHealth = () => api.get("/api/health");
export const getActiveRuns = () => api.get("/api/runs/active");
export const getFailedRuns = () => api.get("/api/runs/failed");
export const getStatsSummary = () => api.get("/api/stats/summary");

// -- Analytics
export const getAnalytics = (type: string, params: Record<string, unknown>) =>
  api.get(`/api/analytics/${type}`, { params });

// -- LLM Providers
export const getLLMProviders = () => api.get("/api/llm/providers");
export const getLLMModels = (provider: string) => api.get("/api/llm/models", { params: { provider } });
export const getLLMHealth = () => api.get("/api/llm/health");
export const testLLMProvider = (body: unknown) => api.post("/api/llm/test", body);

// -- Admin
export const getAdminConfig = (key: string) => api.get("/api/admin/config", { headers: { "X-Admin-Key": key } });
export const updateAdminConfig = (key: string, body: unknown) =>
  api.put("/api/admin/config", body, { headers: { "X-Admin-Key": key } });
export const updateLLMConfig = (key: string, body: unknown) =>
  api.put("/api/admin/llm_config", body, { headers: { "X-Admin-Key": key } });
