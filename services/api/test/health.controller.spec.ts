import { ServiceUnavailableException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { PrismaService } from "../src/common/prisma.module";
import { HealthController } from "../src/health.controller";

describe("HealthController", () => {
  it("reports liveness without requiring the database", () => {
    const controller = new HealthController({} as PrismaService);
    expect(controller.health()).toEqual({ status: "ok" });
  });

  it("fails readiness when PostgreSQL cannot be reached", async () => {
    const prisma = {
      $queryRaw: vi.fn().mockRejectedValue(new Error("down")),
    } as unknown as PrismaService;
    await expect(
      new HealthController(prisma).readiness(),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});

