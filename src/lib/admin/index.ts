import { apiDataSource } from "./api-data-source";
import type { AdminDataSource } from "./types";

/**
 * THE SWAP POINT. The admin UI talks only to `adminData`.
 */
export const adminData: AdminDataSource = apiDataSource;
export const ADMIN_IS_DEMO = false;
