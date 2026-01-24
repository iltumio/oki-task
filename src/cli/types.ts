export type InstallScope = "global" | "local";

export type Platform = "claude" | "opencode";

export interface InstallConfig {
  scope: InstallScope;
  platforms: Platform[];
}
