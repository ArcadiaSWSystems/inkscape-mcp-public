export interface PreviewActionEvent {
  id: number;
  timestamp: string;
  tool: string;
  kind: "mutation" | "document" | "export" | "trace" | "inspect";
  summary: string;
  details?: Record<string, unknown>;
  success: boolean;
}

export interface PreviewSnapshot {
  documentOpen: boolean;
  documentId?: string;
  sourcePath?: string;
  dirty?: boolean;
  metadata?: {
    width?: number;
    height?: number;
    viewBox?: string;
    layerCount: number;
    objectCount: number;
  };
  svgText?: string;
  recentActions: PreviewActionEvent[];
  previewEnabled: boolean;
  previewUrl?: string;
}
