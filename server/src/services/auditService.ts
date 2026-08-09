import { demoRepository } from "./demoRepository.js";

export interface LogAuditParams {
  action: string;
  resource: string;
  details?: string;
  ipAddress?: string;
  userId?: string;
}

export const logAuditEvent = async (params: LogAuditParams) => {
  try {
    demoRepository.addAuditLog({
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      action: params.action,
      resource: params.resource,
      details: params.details || "",
      ipAddress: params.ipAddress || "127.0.0.1",
      userId: params.userId || "system",
      createdAt: new Date().toISOString()
    });
  } catch (err) {
    console.error("Failed to record audit log:", err);
  }
};
