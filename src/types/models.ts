export type DocumentId = "active";

export interface DocumentMetadata {
  width?: number;
  height?: number;
  viewBox?: string;
  layerCount: number;
  objectCount: number;
}

export interface LayerSummary {
  id: string;
  label?: string;
  visible: boolean;
  locked: boolean;
  index: number;
}

export interface BoundingBox {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

export interface ObjectSummary {
  id: string;
  type: string;
  label?: string;
  layerId?: string;
  visible: boolean;
  locked: boolean;
  bbox?: BoundingBox;
}

export interface ObjectStyle {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
}

export interface ObjectTransform {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rotation?: number;
}

export interface ObjectDetail extends ObjectSummary {
  style?: ObjectStyle;
  transform?: ObjectTransform;
  text?: string | null;
}

export interface DocumentSession {
  documentId: DocumentId;
  sourcePath?: string;
  svgText: string;
  metadata: DocumentMetadata;
  layers: LayerSummary[];
  objects: ObjectDetail[];
  dirty: boolean;
}
