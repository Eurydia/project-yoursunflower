export type PixelTone =
  | "pixel-empty"
  | "pixel-petal-bright"
  | "pixel-petal-gold"
  | "pixel-petal-ochre"
  | "pixel-petal-shadow"
  | "pixel-disk-outer"
  | "pixel-disk"
  | "pixel-seed-light"
  | "pixel-seed-dark"
  | "pixel-stem-dark"
  | "pixel-stem"
  | "pixel-leaf"
  | "pixel-leaf-shadow"
  | "pixel-outline"
  | "pixel-drop-shadow";

export type PixelCell = {
  index: number;
  tone: PixelTone;
};

export type Point = {
  x: number;
  y: number;
};

export type ConfettiPiece = {
  x: number;
  startY: number;
  size: number;
  delay: number;
  duration: number;
  drift: number;
  rotation: number;
  color: string;
  shape: "pixel" | "pixel-wide" | "pixel-tall";
};

export type ConfettiBurst = {
  id: number;
  pieces: ConfettiPiece[];
};
