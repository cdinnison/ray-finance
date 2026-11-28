import { describe, it, expect, beforeEach } from "vitest";
import { config, isConfigured, isLegacyManagedConfig, canLinkAnyProvider } from "./config.js";

const snapshot = { ...config };

beforeEach(() => {
  Object.assign(config, snapshot, {
    anthropicKey: "",
    openaiCompatibleKey: "",
    rayApiKey: "",
    plaidClientId: "",
    plaidSecret: "",
    bridgeClientId: "",
    bridgeClientSecret: "",
  });
});

describe("retired managed mode", () => {
  it("treats a config with only a Ray API key as unconfigured legacy managed", () => {
    config.rayApiKey = "ray_legacy";
    expect(isConfigured()).toBe(false);
    expect(isLegacyManagedConfig()).toBe(true);
    expect(canLinkAnyProvider()).toBe(false);
  });

  it("stops flagging legacy managed once the user adds their own AI key", () => {
    config.rayApiKey = "ray_legacy";
    config.anthropicKey = "sk-ant-test";
    expect(isConfigured()).toBe(true);
    expect(isLegacyManagedConfig()).toBe(false);
  });

  it("does not flag a fresh install", () => {
    expect(isConfigured()).toBe(false);
    expect(isLegacyManagedConfig()).toBe(false);
  });

  it("ignores the Ray API key when deciding whether banks can be linked", () => {
    config.rayApiKey = "ray_legacy";
    config.plaidClientId = "id";
    config.plaidSecret = "secret";
    expect(canLinkAnyProvider()).toBe(true);
  });
});
