export type InstallScope = "global" | "local";

export type Platform = "claude" | "crush";

export interface InstallConfig {
  scope: InstallScope;
  platforms: Platform[];
}
