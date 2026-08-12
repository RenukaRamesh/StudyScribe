import axios from "axios";

const api = axios.create({
  baseURL: "http://127.0.0.1:8000",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function registerUser(username, email, password) {
  const res = await api.post("/register", { username, email, password });
  return res.data;
}

export async function loginUser(username, password) {
  const form = new URLSearchParams();
  form.append("username", username);
  form.append("password", password);
  const res = await api.post("/login", form, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  return res.data;
}

export async function requestPasswordReset(email) {
  const res = await api.post("/forgot-password", { email });
  return res.data;
}

export async function resetPassword(token, newPassword) {
  const res = await api.post("/reset-password", { token, new_password: newPassword });
  return res.data;
}

export async function uploadLecture(title, file) {
  const formData = new FormData();
  formData.append("title", title);
  formData.append("file", file);
  const res = await api.post("/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}

export async function processLecture(id) {
  const res = await api.post(`/process/${id}`);
  return res.data;
}

export async function generateNotes(id) {
  const res = await api.post(`/generate-notes/${id}`);
  return res.data;
}

export async function getLecture(id) {
  const res = await api.get(`/lectures/${id}`);
  return res.data;
}

export async function listLectures() {
  const res = await api.get("/lectures");
  return res.data;
}

export async function updateLecture(id, updates) {
  const res = await api.patch(`/lectures/${id}`, updates);
  return res.data;
}

export async function deleteLecture(id) {
  const res = await api.delete(`/lectures/${id}`);
  return res.data;
}

export default api;

export async function generateFlashcards(id) {
  const res = await api.post(`/generate-flashcards/${id}`);
  return res.data;
}

export async function generateQuiz(id) {
  const res = await api.post(`/generate-quiz/${id}`);
  return res.data;
}

export async function getCurrentUserProfile() {
  const res = await api.get("/users/me");
  return res.data;
}

export async function recordQuizAttempt(lectureId, score, total) {
  const res = await api.post(`/lectures/${lectureId}/quiz-attempts`, { score, total });
  return res.data;
}

export async function getQuizAttempts(lectureId) {
  const res = await api.get(`/lectures/${lectureId}/quiz-attempts`);
  return res.data;
}

export async function shareLecture(lectureId) {
  const res = await api.post(`/lectures/${lectureId}/share`);
  return res.data;
}

export async function unshareLecture(lectureId) {
  const res = await api.delete(`/lectures/${lectureId}/share`);
  return res.data;
}

export async function getPublicLecture(token) {
  // no auth header needed - this is a public endpoint - but our interceptor
  // adds one anyway if a token exists locally, which is harmless here
  const res = await api.get(`/public/lectures/${token}`);
  return res.data;
}

export async function changePassword(currentPassword, newPassword) {
  const res = await api.patch("/users/me/password", {
    current_password: currentPassword,
    new_password: newPassword,
  });
  return res.data;
}

export async function deleteAccount() {
  const res = await api.delete("/users/me");
  return res.data;
}