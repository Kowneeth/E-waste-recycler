export interface Prediction {
  className: string;
  probability: number;
}

export interface ImageModel {
  predict(source: HTMLCanvasElement | HTMLImageElement): Promise<Prediction[]>;
}

export interface Webcam {
  canvas: HTMLCanvasElement;
  setup(): Promise<void>;
  play(): Promise<void>;
  update(): void;
  stop(): Promise<void>;
}

export interface TeachableMachineImage {
  load(modelPath: string, metadataPath: string): Promise<ImageModel>;
  Webcam: new (
    width: number,
    height: number,
    flip: boolean,
  ) => Webcam;
}

declare global {
  interface Window {
    tmImage: TeachableMachineImage;
  }
}
