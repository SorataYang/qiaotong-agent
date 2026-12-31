export const moduleDefinition = {
  id: "managed-worktree-shared",
  requires: ["shared", "product-config"],
  provides: ["managed-worktree-layout", "workspace-hook-trust-identity"],
} as const;
