import { authenticatedFetch } from "./api";

export type ClinicService = {
  id: string;
  service_name: string;
  duration_minutes: number;
  is_active: boolean | null;
};

type ApiResult<T> = { success: boolean; data?: T; message?: string };

export type NewClinicService = {
  service_name: string;
  duration_minutes: number;
  is_active: boolean;
};

async function readServiceResult<T>(response: Response): Promise<T> {
  const result = (await response.json().catch(() => null)) as ApiResult<T> | null;
  if (!response.ok || !result?.success || result.data === undefined) {
    throw new Error(result?.message ?? "Could not complete the service request.");
  }
  return result.data;
}

export async function createService(service: NewClinicService): Promise<ClinicService> {
  let response: Response;
  try {
    response = await authenticatedFetch("/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(service),
    });
  } catch {
    throw new Error("Could not reach the API. Check that the API server is running.");
  }
  return readServiceResult<ClinicService>(response);
}

export async function getServices(): Promise<ClinicService[]> {
  let response: Response;
  try {
    response = await authenticatedFetch("/services");
  } catch {
    throw new Error("Could not reach the API. Check that the API server is running.");
  }

  return readServiceResult<ClinicService[]>(response);
}
