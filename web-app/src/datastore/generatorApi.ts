import { applicationProperties } from "../ApplicationConstants";
import { httpClient } from "./http-client";
import { ApiError } from "./apiError";
import {
  GenerationDate,
  GenerationDay,
  GeneratorSpec,
  RunRequest,
  RunStatus,
  ValidationError,
  WebsitesFile,
} from "../admin/pages/generator/types";

// The article generator's own server (article-generator/article_generator/server), not the
// db.json API backend: plain JSON, no ezjData envelope. httpClient still attaches the admin's
// sign-in token, which this server requires on every route.

const generatorPath = `${applicationProperties.generatorUrl}/generator`;

// Invalid options come back as 400 with the per-option problems in `details`.
export class GeneratorApiError extends ApiError {
  readonly code?: string;
  readonly details: ValidationError[];

  constructor(status: number, message: string, code?: string, details: ValidationError[] = []) {
    super(status, message);
    this.name = "GeneratorApiError";
    this.code = code;
    this.details = details;
  }
}

const read = <T>(response: { status?: number; data: any }): T => {
  if (response.status !== undefined && response.status >= 400) {
    const error = response.data?.error;
    throw new GeneratorApiError(
      response.status,
      typeof error?.message === "string" ? error.message : `HTTP ${response.status}`,
      error?.code,
      Array.isArray(error?.details) ? error.details : []
    );
  }
  return response.data as T;
};

export const getGeneratorSpecAPI = async () => read<GeneratorSpec>(await httpClient.get(`${generatorPath}/options`));

export const startGeneratorRunAPI = async (request: RunRequest) =>
  read<RunStatus>(
    await httpClient.post(`${generatorPath}/runs`, request, { headers: { "Content-Type": "application/json" } })
  );

export const getGeneratorRunAPI = async (id: string, since: number) =>
  read<RunStatus>(await httpClient.get(`${generatorPath}/runs/${encodeURIComponent(id)}?since=${since}`));

export const getGenerationHistoryAPI = async () =>
  read<{ dates: GenerationDate[] }>(await httpClient.get(`${generatorPath}/history`)).dates;

export const getGenerationDayAPI = async (date: string) =>
  read<GenerationDay>(await httpClient.get(`${generatorPath}/history/${encodeURIComponent(date)}`));

// Saves a websites-by-category file picked in the browser on the generator server (under
// article-generator/uploads/), since the CLI reads --categories-file from disk.
export const uploadWebsitesFileAPI = async (filename: string, data: unknown) =>
  read<WebsitesFile>(
    await httpClient.post(
      `${generatorPath}/websites-file`,
      { filename, data },
      { headers: { "Content-Type": "application/json" } }
    )
  );
