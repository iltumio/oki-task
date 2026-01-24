export interface InstallResult {
  platform: "claude" | "opencode";
  commandFile: {
    path: string;
    created: boolean;
  };
  mcpConfig: {
    path: string;
    updated: boolean;
  };
}

export interface DetectionResult {
  hasExisting: boolean;
  commandFiles: string[];
  mcpConfigs: string[];
}
