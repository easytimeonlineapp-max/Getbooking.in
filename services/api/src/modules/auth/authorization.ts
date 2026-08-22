export type PlatformRole =
  "CUSTOMER" | "ADMIN" | "SUPER_ADMIN" | "SUPPORT_AGENT";
export type VendorRole = "OWNER" | "MANAGER" | "RECEPTIONIST" | "ACCOUNTANT";

export interface Principal {
  readonly userId: string;
  readonly platformRoles: readonly PlatformRole[];
  readonly vendorMemberships: ReadonlyMap<string, VendorRole>;
  readonly assurance: "OTP" | "MFA";
}

const vendorPermissions: Record<VendorRole, readonly string[]> = {
  OWNER: [
    "venue:write",
    "inventory:write",
    "booking:write",
    "finance:read",
    "bank:write",
  ],
  MANAGER: ["venue:write", "inventory:write", "booking:write", "finance:read"],
  RECEPTIONIST: ["inventory:write", "booking:write"],
  ACCOUNTANT: ["finance:read"],
};

export function requireVendorPermission(
  principal: Principal,
  vendorId: string,
  permission: string,
): void {
  const role = principal.vendorMemberships.get(vendorId);
  if (!role || !vendorPermissions[role].includes(permission))
    throw new Error("FORBIDDEN");
  if (permission === "bank:write" && principal.assurance !== "MFA")
    throw new Error("STEP_UP_REQUIRED");
}

