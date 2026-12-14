const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors && typeof errors === "object" ? errors : {};
  }
}

async function request(path, { signal, ...options } = {}) {
  const response = await fetch(`${API_BASE_URL}/api${path}`, {
    ...options,
    signal,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const responseText = await response.text();
  let data = null;
  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      if (response.ok) {
        throw new ApiError("The server returned an invalid response.", response.status);
      }
      data = { message: responseText };
    }
  }

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Request failed with status ${response.status}.`,
      response.status,
      data?.errors,
    );
  }

  return data;
}

export function getOptions(signal) {
  return request("/options", { signal });
}

export function getPatients(filters = {}, signal) {
  const params = new URLSearchParams();
  for (const key of ["search", "ward", "department", "doctor"]) {
    const value = filters[key]?.trim();
    if (value) params.set(key, value);
  }

  const query = params.toString();
  return request(`/patients${query ? `?${query}` : ""}`, { signal });
}

export function getPatient(id, signal) {
  return request(`/patients/${encodeURIComponent(id)}`, { signal });
}

export function createPatient(data) {
  return request("/patients", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updatePatient(id, data) {
  return request(`/patients/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function dischargePatient(id) {
  return request(`/patients/${encodeURIComponent(id)}/discharge`, {
    method: "PATCH",
  });
}

export function deletePatient(id) {
  return request(`/patients/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
