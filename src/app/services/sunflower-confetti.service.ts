import { Injectable } from "@angular/core";
import type { ConfettiPiece } from "../models/sunflower.model";

@Injectable({ providedIn: "root" })
export class SunflowerConfettiService {
  private readonly colors = [
    "#f26649",
    "#d93b28",
    "#f6b7bf",
    "#f4c64e",
    "#3e6c3d",
    "#fffdf8",
  ];
  private readonly shapes: ConfettiPiece["shape"][] = [
    "pixel",
    "pixel-wide",
    "pixel-tall",
  ];

  createBurst(): ConfettiPiece[] {
    const pieceCount = 64 + Math.floor(Math.random() * 29);

    return Array.from({ length: pieceCount }, () => ({
      x: 2 + Math.random() * 96,
      startY: -34 + Math.random() * 54,
      size: 4 + Math.random() * 7,
      delay: Math.random() * 0.65,
      duration: 1.9 + Math.random() * 3.6,
      drift: -180 + Math.random() * 360,
      rotation:
        (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 1080),
      color: this.colors[Math.floor(Math.random() * this.colors.length)],
      shape: this.shapes[Math.floor(Math.random() * this.shapes.length)],
    }));
  }
}
