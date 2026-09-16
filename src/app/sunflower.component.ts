import {
  type AfterViewInit,
  Component,
  type ElementRef,
  HostListener,
  inject,
  type OnDestroy,
  ViewChild,
  computed,
  signal,
} from "@angular/core";
import { SunflowerSoundService } from "./sunflower-sound.service";

type PixelTone =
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

type PixelCell = {
  index: number;
  tone: PixelTone;
};

type Point = {
  x: number;
  y: number;
};

type ConfettiPiece = {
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

type ConfettiBurst = {
  id: number;
  pieces: ConfettiPiece[];
};

@Component({
  selector: "app-sunflower",
  standalone: true,
  imports: [],
  templateUrl: "./sunflower.component.html",
  styleUrl: "./sunflower.component.scss",
})
export class SunflowerComponent implements AfterViewInit, OnDestroy {
  @ViewChild("sceneCanvas")
  private readonly sceneCanvas?: ElementRef<HTMLCanvasElement>;

  protected readonly remainingPresses = signal(5);
  protected readonly countMarkers = [5, 4, 3, 2, 1];
  protected readonly isComplete = computed(() => this.remainingPresses() === 0);
  protected readonly letterOpen = signal(false);
  protected readonly isPushed = signal(false);
  protected readonly pressPhase = signal<"a" | "b">("a");
  protected readonly pixelCells = this.createPixelCells();
  protected readonly bursts = signal<ConfettiBurst[]>([]);
  protected readonly sound = inject(SunflowerSoundService);
  private pressTimer: ReturnType<typeof setTimeout> | undefined;
  private nextBurstId = 0;
  private readonly celebrationTimers: Array<ReturnType<typeof setTimeout>> = [];

  ngAfterViewInit(): void {
    requestAnimationFrame(() => this.drawScene());
  }

  @HostListener("window:resize")
  protected redrawScene(): void {
    this.drawScene();
  }

  protected pressSunflower(): void {
    if (this.isComplete()) return;

    this.triggerPressAnimation();
    this.triggerConfetti();
    this.sound.playHooray();

    const nextRemainingPresses = Math.max(0, this.remainingPresses() - 1);
    this.remainingPresses.set(nextRemainingPresses);

    if (nextRemainingPresses === 0) {
      this.letterOpen.set(true);
    }
  }

  protected closeLetter(): void {
    this.letterOpen.set(false);
    this.remainingPresses.set(5);
  }

  ngOnDestroy(): void {
    if (this.pressTimer) clearTimeout(this.pressTimer);
    this.celebrationTimers.forEach((timer) => {
      clearTimeout(timer);
    });
  }

  protected pixelClass(cell: PixelCell): string {
    return `pixel-cell ${cell.tone}`;
  }

  private triggerPressAnimation(): void {
    if (this.pressTimer) {
      clearTimeout(this.pressTimer);
    }

    this.pressPhase.update((phase) => (phase === "a" ? "b" : "a"));
    this.isPushed.set(true);
    this.pressTimer = setTimeout(() => this.isPushed.set(false), 280);
  }

  private triggerConfetti(): void {
    const burstId = this.nextBurstId++;
    const burst: ConfettiBurst = { id: burstId, pieces: this.createConfetti() };
    this.bursts.update((bursts) => [...bursts, burst]);

    this.celebrationTimers.push(
      setTimeout(() => {
        this.bursts.update((bursts) => bursts.filter(({ id }) => id !== burstId));
      }, 6500),
    );
  }

  private createConfetti(): ConfettiPiece[] {
    const colors = ["#f26649", "#d93b28", "#f6b7bf", "#f4c64e", "#3e6c3d", "#fffdf8"];
    const shapes: ConfettiPiece["shape"][] = ["pixel", "pixel-wide", "pixel-tall"];
    const pieceCount = 64 + Math.floor(Math.random() * 29);

    return Array.from({ length: pieceCount }, () => ({
      x: 2 + Math.random() * 96,
      startY: -34 + Math.random() * 54,
      size: 4 + Math.random() * 7,
      delay: Math.random() * 0.65,
      duration: 1.9 + Math.random() * 3.6,
      drift: -180 + Math.random() * 360,
      rotation: (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 1080),
      color: colors[Math.floor(Math.random() * colors.length)],
      shape: shapes[Math.floor(Math.random() * shapes.length)],
    }));
  }

  private drawScene(): void {
    const canvas = this.sceneCanvas?.nativeElement;
    if (!canvas) return;

    const bounds = canvas.getBoundingClientRect();
    const width = Math.round(bounds.width);
    const height = Math.round(bounds.height);
    if (!width || !height) return;

    const devicePixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * devicePixelRatio);
    canvas.height = Math.round(height * devicePixelRatio);

    const context = canvas.getContext("2d");
    if (!context) return;

    context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    context.imageSmoothingEnabled = false;

    const pixel = Math.max(4, Math.floor(Math.min(width / 180, height / 100)));
    const columns = Math.ceil(width / pixel);
    const rows = Math.ceil(height / pixel);
    const styles = getComputedStyle(canvas);
    const color = (name: string): string => styles.getPropertyValue(name).trim();
    const paint = (
      x: number,
      y: number,
      cellWidth: number,
      cellHeight: number,
      fill: string,
    ): void => {
      context.fillStyle = fill;
      context.fillRect(
        Math.round(x) * pixel,
        Math.round(y) * pixel,
        Math.ceil(cellWidth) * pixel,
        Math.ceil(cellHeight) * pixel,
      );
    };
    const paintEllipse = (
      centerX: number,
      centerY: number,
      radiusX: number,
      radiusY: number,
      fill: string,
    ): void => {
      for (let y = Math.floor(centerY - radiusY); y <= centerY + radiusY; y += 1) {
        for (let x = Math.floor(centerX - radiusX); x <= centerX + radiusX; x += 1) {
          const xDistance = (x + 0.5 - centerX) / radiusX;
          const yDistance = (y + 0.5 - centerY) / radiusY;
          if (xDistance * xDistance + yDistance * yDistance <= 1) {
            paint(x, y, 1, 1, fill);
          }
        }
      }
    };

    const skyLight = color("--sky-light");
    const sky = color("--sky");
    const skyDeep = color("--sky-deep");
    const cloud = color("--cloud");
    const cloudShadow = color("--cloud-shadow");
    const sun = color("--sun");
    const sunDeep = color("--sun-deep");
    const fieldLight = color("--field-light");
    const field = color("--field");
    const grass = color("--grass");
    const grassDeep = color("--grass-deep");
    const treeLight = color("--tree-light");
    const tree = color("--tree");
    const treeDeep = color("--tree-deep");
    const trunk = color("--trunk");
    const wildflowerFar = color("--wildflower-far");
    const wildflowerCream = color("--wildflower-cream");
    const wildflowerGold = color("--wildflower-gold");
    const wildflowerLilac = color("--wildflower-lilac");
    const wildflowerCenter = color("--wildflower-center");

    const skyLightEnd = Math.round(rows * 0.13);
    const skyEnd = Math.round(rows * 0.31);
    const horizonEnd = Math.round(rows * 0.46);
    const fieldLightEnd = Math.round(rows * 0.56);
    const meadowEnd = Math.round(rows * 0.7);
    const grassEnd = Math.round(rows * 0.84);

    paint(0, 0, columns, skyLightEnd, skyLight);
    paint(0, skyLightEnd, columns, skyEnd - skyLightEnd, sky);
    paint(0, skyEnd, columns, horizonEnd - skyEnd, skyDeep);
    paint(0, horizonEnd, columns, fieldLightEnd - horizonEnd, fieldLight);
    paint(0, fieldLightEnd, columns, meadowEnd - fieldLightEnd, field);
    paint(0, meadowEnd, columns, grassEnd - meadowEnd, grass);
    paint(0, grassEnd, columns, rows - grassEnd, grassDeep);

    const paintAt = (
      x: number,
      y: number,
      width: number,
      height: number,
      fill: string,
    ): void => {
      paint(
        Math.round(columns * x),
        Math.round(rows * y),
        Math.max(1, Math.round(columns * width)),
        Math.max(1, Math.round(rows * height)),
        fill,
      );
    };

    // Hand-drawn atmospheric and meadow texture breaks up the broad color bands.
    paintAt(0.04, 0.1, 0.11, 0.012, sky);
    paintAt(0.18, 0.17, 0.08, 0.01, skyLight);
    paintAt(0.31, 0.25, 0.13, 0.014, skyDeep);
    paintAt(0.53, 0.09, 0.07, 0.011, sky);
    paintAt(0.63, 0.23, 0.09, 0.012, skyLight);
    paintAt(0.75, 0.3, 0.12, 0.014, skyDeep);
    paintAt(0.89, 0.19, 0.06, 0.009, skyLight);
    paintAt(0.02, 0.39, 0.17, 0.016, sky);
    paintAt(0.23, 0.42, 0.08, 0.012, sky);
    paintAt(0.47, 0.37, 0.13, 0.015, sky);
    paintAt(0.69, 0.41, 0.11, 0.012, sky);
    paintAt(0.86, 0.36, 0.1, 0.014, sky);
    paintAt(0.01, 0.5, 0.12, 0.012, field);
    paintAt(0.15, 0.54, 0.1, 0.016, field);
    paintAt(0.29, 0.48, 0.15, 0.013, fieldLight);
    paintAt(0.48, 0.55, 0.11, 0.015, field);
    paintAt(0.63, 0.5, 0.16, 0.012, fieldLight);
    paintAt(0.82, 0.56, 0.13, 0.016, field);
    paintAt(0.04, 0.67, 0.08, 0.014, grass);
    paintAt(0.19, 0.63, 0.12, 0.012, fieldLight);
    paintAt(0.36, 0.69, 0.09, 0.015, grassDeep);
    paintAt(0.55, 0.64, 0.13, 0.014, grass);
    paintAt(0.73, 0.7, 0.11, 0.012, grassDeep);
    paintAt(0.9, 0.65, 0.07, 0.016, grass);

    const sunRadius = Math.max(5, Math.round(rows * 0.08));
    const sunX = Math.round(columns * 0.84);
    const sunY = Math.round(rows * 0.13);
    paint(sunX - 1, sunY - sunRadius - 5, 3, 3, sunDeep);
    paint(sunX - 1, sunY + sunRadius + 3, 3, 3, sunDeep);
    paint(sunX - sunRadius - 5, sunY - 1, 3, 3, sunDeep);
    paint(sunX + sunRadius + 3, sunY - 1, 3, 3, sunDeep);
    paint(sunX - sunRadius - 4, sunY - sunRadius - 4, 3, 3, sunDeep);
    paint(sunX + sunRadius + 2, sunY - sunRadius - 4, 3, 3, sunDeep);
    paint(sunX - sunRadius - 4, sunY + sunRadius + 2, 3, 3, sunDeep);
    paint(sunX + sunRadius + 2, sunY + sunRadius + 2, 3, 3, sunDeep);
    paintEllipse(sunX, sunY, sunRadius + 1, sunRadius + 1, sunDeep);
    paintEllipse(sunX, sunY, sunRadius - 1, sunRadius - 1, sun);

    const paintCloud = (x: number, y: number, size: number): void => {
      paintEllipse(x + size, y + size * 0.5, size * 1.8, size * 0.46, cloudShadow);
      paintEllipse(x - size * 0.45, y + size * 0.22, size * 0.7, size * 0.45, cloud);
      paintEllipse(x + size * 0.2, y - size * 0.24, size * 0.88, size * 0.68, cloud);
      paintEllipse(x + size * 1.1, y - size * 0.56, size * 0.72, size * 0.83, cloud);
      paintEllipse(x + size * 2, y + size * 0.06, size, size * 0.5, cloud);
    };

    const cloudSize = Math.max(5, Math.round(columns * 0.052));
    paintCloud(Math.round(columns * 0.08), Math.round(rows * 0.19), Math.max(4, cloudSize * 0.46));
    paintCloud(Math.round(columns * 0.2), Math.round(rows * 0.28), cloudSize);
    paintCloud(Math.round(columns * 0.47), Math.round(rows * 0.17), Math.max(4, cloudSize * 0.7));
    paintCloud(Math.round(columns * 0.62), Math.round(rows * 0.32), Math.max(4, cloudSize * 0.44));
    paintCloud(Math.round(columns * 0.73), Math.round(rows * 0.22), Math.max(4, cloudSize * 0.34));

    paintAt(0.785, 0.08, 0.025, 0.01, sun);
    paintAt(0.872, 0.1, 0.018, 0.009, sun);
    paintAt(0.81, 0.22, 0.02, 0.011, sunDeep);
    paintAt(0.895, 0.19, 0.014, 0.008, sunDeep);

    paintEllipse(columns * 0.17, horizonEnd + 2, columns * 0.34, rows * 0.1, fieldLight);
    paintEllipse(columns * 0.67, horizonEnd + 5, columns * 0.42, rows * 0.12, fieldLight);
    paintEllipse(columns * 0.48, meadowEnd - 2, columns * 0.55, rows * 0.13, field);
    paintEllipse(columns * 0.08, meadowEnd - 1, columns * 0.24, rows * 0.07, grass);
    paintEllipse(columns * 0.34, meadowEnd + 3, columns * 0.21, rows * 0.065, grass);
    paintEllipse(columns * 0.7, meadowEnd + 1, columns * 0.27, rows * 0.08, grass);
    paintEllipse(columns * 0.95, meadowEnd + 4, columns * 0.18, rows * 0.06, grass);

    const paintTree = (x: number, baseY: number, size: number): void => {
      const trunkHeight = Math.max(4, Math.round(size * 0.75));
      paint(x - 1, baseY - trunkHeight, 3, trunkHeight + 1, trunk);
      paintEllipse(x, baseY - size * 0.78, size * 0.52, size * 0.56, treeDeep);
      paintEllipse(x - size * 0.29, baseY - size * 0.93, size * 0.38, size * 0.4, tree);
      paintEllipse(x + size * 0.27, baseY - size * 0.87, size * 0.4, size * 0.43, tree);
      paintEllipse(x, baseY - size * 1.08, size * 0.32, size * 0.36, treeLight);
    };

    const paintDistantTree = (x: number, y: number, size: number): void => {
      const treeX = Math.round(columns * x);
      const treeY = Math.round(rows * y);
      const treeSize = Math.max(4, Math.round(rows * size));
      const trunkHeight = Math.max(2, Math.round(treeSize * 0.72));
      paint(treeX - 1, treeY - trunkHeight, 2, trunkHeight + 1, trunk);
      paintEllipse(treeX, treeY - treeSize, treeSize, treeSize * 0.86, treeDeep);
      paintEllipse(treeX + 1, treeY - treeSize - 1, Math.max(2, treeSize - 2), Math.max(2, treeSize - 3), tree);
    };

    // Every silhouette is placed by hand to keep the horizon irregular.
    paintDistantTree(0.045, 0.67, 0.04);
    paintDistantTree(0.11, 0.65, 0.057);
    paintDistantTree(0.19, 0.68, 0.035);
    paintDistantTree(0.275, 0.64, 0.062);
    paintDistantTree(0.355, 0.67, 0.042);
    paintDistantTree(0.445, 0.65, 0.051);
    paintDistantTree(0.57, 0.67, 0.037);
    paintDistantTree(0.655, 0.64, 0.06);
    paintDistantTree(0.735, 0.68, 0.041);
    paintDistantTree(0.81, 0.65, 0.054);
    paintDistantTree(0.89, 0.67, 0.036);
    paintDistantTree(0.95, 0.64, 0.049);

    paintTree(Math.round(columns * 0.075), Math.round(rows * 0.81), Math.max(7, Math.round(rows * 0.1)));
    paintTree(Math.round(columns * 0.18), Math.round(rows * 0.79), Math.max(6, Math.round(rows * 0.075)));
    paintTree(Math.round(columns * 0.8), Math.round(rows * 0.79), Math.max(6, Math.round(rows * 0.08)));
    paintTree(Math.round(columns * 0.925), Math.round(rows * 0.81), Math.max(7, Math.round(rows * 0.095)));

    const paintMeadowMark = (x: number, y: number, width: number, tone: string): void => {
      paint(Math.round(columns * x), Math.round(rows * y), width, 1, tone);
    };
    paintMeadowMark(0.03, 0.74, 2, fieldLight);
    paintMeadowMark(0.09, 0.78, 3, grassDeep);
    paintMeadowMark(0.15, 0.72, 1, fieldLight);
    paintMeadowMark(0.2, 0.8, 2, grassDeep);
    paintMeadowMark(0.26, 0.75, 4, fieldLight);
    paintMeadowMark(0.31, 0.81, 1, grassDeep);
    paintMeadowMark(0.37, 0.73, 2, fieldLight);
    paintMeadowMark(0.41, 0.79, 3, grassDeep);
    paintMeadowMark(0.48, 0.76, 1, fieldLight);
    paintMeadowMark(0.53, 0.82, 4, grassDeep);
    paintMeadowMark(0.58, 0.74, 2, fieldLight);
    paintMeadowMark(0.63, 0.8, 1, grassDeep);
    paintMeadowMark(0.69, 0.72, 3, fieldLight);
    paintMeadowMark(0.74, 0.78, 2, grassDeep);
    paintMeadowMark(0.8, 0.75, 1, fieldLight);
    paintMeadowMark(0.85, 0.81, 4, grassDeep);
    paintMeadowMark(0.91, 0.73, 2, fieldLight);
    paintMeadowMark(0.96, 0.79, 3, grassDeep);

    const paintWildflower = (x: number, y: number, tone: string, large: boolean): void => {
      paint(x, y + 1, 1, large ? 3 : 2, grassDeep);
      paint(x - 1, y, 1, 1, tone);
      paint(x + 1, y, 1, 1, tone);
      paint(x, y - 1, 1, 1, tone);
      if (large) paint(x, y + 1, 1, 1, tone);
      paint(x, y, 1, 1, wildflowerCenter);
    };
    const paintFarFlower = (x: number, y: number): void => {
      paint(Math.round(columns * x), Math.round(rows * y), 1, 1, wildflowerFar);
    };
    const paintFlowerAt = (x: number, y: number, tone: string, large = true): void => {
      paintWildflower(Math.round(columns * x), Math.round(rows * y), tone, large);
    };

    // Hand-placed flowers: their uneven gaps and small clusters are intentional.
    paintFarFlower(0.055, 0.6);
    paintFarFlower(0.087, 0.64);
    paintFarFlower(0.126, 0.62);
    paintFarFlower(0.214, 0.67);
    paintFarFlower(0.236, 0.59);
    paintFarFlower(0.348, 0.64);
    paintFarFlower(0.391, 0.68);
    paintFarFlower(0.448, 0.6);
    paintFarFlower(0.534, 0.66);
    paintFarFlower(0.607, 0.61);
    paintFarFlower(0.682, 0.68);
    paintFarFlower(0.713, 0.58);
    paintFarFlower(0.824, 0.64);
    paintFarFlower(0.861, 0.67);
    paintFarFlower(0.931, 0.61);

    // Midground flowers sit behind the foreground patch rather than in a stripe.
    paintFlowerAt(0.08, 0.75, wildflowerCream, false);
    paintFlowerAt(0.14, 0.72, wildflowerGold, false);
    paintFlowerAt(0.245, 0.77, wildflowerLilac, false);
    paintFlowerAt(0.32, 0.74, wildflowerCream, false);
    paintFlowerAt(0.41, 0.79, wildflowerGold, false);
    paintFlowerAt(0.57, 0.73, wildflowerLilac, false);
    paintFlowerAt(0.66, 0.78, wildflowerCream, false);
    paintFlowerAt(0.76, 0.74, wildflowerGold, false);
    paintFlowerAt(0.84, 0.79, wildflowerLilac, false);
    paintFlowerAt(0.93, 0.73, wildflowerCream, false);

    // Foreground clusters are intentionally uneven, with clear meadow gaps.
    paintFlowerAt(0.03, 0.88, wildflowerGold);
    paintFlowerAt(0.052, 0.92, wildflowerCream);
    paintFlowerAt(0.073, 0.86, wildflowerLilac, false);
    paintFlowerAt(0.103, 0.91, wildflowerGold);
    paintFlowerAt(0.132, 0.87, wildflowerCream);
    paintFlowerAt(0.158, 0.93, wildflowerLilac);
    paintFlowerAt(0.286, 0.89, wildflowerCream);
    paintFlowerAt(0.312, 0.94, wildflowerGold);
    paintFlowerAt(0.337, 0.86, wildflowerLilac, false);
    paintFlowerAt(0.364, 0.91, wildflowerGold);
    paintFlowerAt(0.391, 0.88, wildflowerCream);
    paintFlowerAt(0.418, 0.93, wildflowerLilac);
    paintFlowerAt(0.474, 0.9, wildflowerGold, false);
    paintFlowerAt(0.506, 0.94, wildflowerCream);
    paintFlowerAt(0.532, 0.87, wildflowerLilac);
    paintFlowerAt(0.559, 0.92, wildflowerGold);
    paintFlowerAt(0.608, 0.88, wildflowerCream, false);
    paintFlowerAt(0.637, 0.94, wildflowerLilac);
    paintFlowerAt(0.702, 0.9, wildflowerGold);
    paintFlowerAt(0.727, 0.85, wildflowerCream, false);
    paintFlowerAt(0.751, 0.93, wildflowerLilac);
    paintFlowerAt(0.778, 0.88, wildflowerGold);
    paintFlowerAt(0.804, 0.94, wildflowerCream);
    paintFlowerAt(0.871, 0.89, wildflowerLilac, false);
    paintFlowerAt(0.896, 0.94, wildflowerGold);
    paintFlowerAt(0.922, 0.86, wildflowerCream);
    paintFlowerAt(0.949, 0.91, wildflowerLilac);
  }

  private createPixelCells(): PixelCell[] {
    const columns = 64;
    const rows = 80;
    const cells: PixelCell[] = Array.from(
      { length: columns * rows },
      (_, index) => ({ index, tone: "pixel-empty" }),
    );
    const paint = (
      x: number,
      y: number,
      width: number,
      height: number,
      tone: PixelTone,
    ): void => {
      for (let row = y; row < y + height; row += 1) {
        for (let column = x; column < x + width; column += 1) {
          if (column >= 0 && column < columns && row >= 0 && row < rows) {
            cells[row * columns + column] = {
              index: row * columns + column,
              tone,
            };
          }
        }
      }
    };
    const paintPolygon = (points: Point[], tone: PixelTone): void => {
      const minX = Math.max(
        0,
        Math.floor(Math.min(...points.map(({ x }) => x))),
      );
      const maxX = Math.min(
        columns - 1,
        Math.ceil(Math.max(...points.map(({ x }) => x))),
      );
      const minY = Math.max(
        0,
        Math.floor(Math.min(...points.map(({ y }) => y))),
      );
      const maxY = Math.min(
        rows - 1,
        Math.ceil(Math.max(...points.map(({ y }) => y))),
      );

      for (let row = minY; row <= maxY; row += 1) {
        for (let column = minX; column <= maxX; column += 1) {
          if (this.isPointInsidePolygon(column + 0.5, row + 0.5, points)) {
            paint(column, row, 1, 1, tone);
          }
        }
      }
    };
    const paintEllipse = (
      centerX: number,
      centerY: number,
      radiusX: number,
      radiusY: number,
      tone: PixelTone,
    ): void => {
      for (
        let row = Math.floor(centerY - radiusY);
        row <= centerY + radiusY;
        row += 1
      ) {
        for (
          let column = Math.floor(centerX - radiusX);
          column <= centerX + radiusX;
          column += 1
        ) {
          const xDistance = (column + 0.5 - centerX) / radiusX;
          const yDistance = (row + 0.5 - centerY) / radiusY;
          if (xDistance * xDistance + yDistance * yDistance <= 1) {
            paint(column, row, 1, 1, tone);
          }
        }
      }
    };
    const center = { x: 32, y: 29 };

    // The stem, petals, and seed head are individually drawn rather than generated.
    paintPolygon(
      [
        { x: 30, y: 36 },
        { x: 34, y: 36 },
        { x: 34, y: 47 },
        { x: 35, y: 56 },
        { x: 34, y: 66 },
        { x: 35, y: 77 },
        { x: 30, y: 77 },
        { x: 30, y: 66 },
        { x: 31, y: 57 },
        { x: 30, y: 48 },
      ],
      "pixel-stem-dark",
    );
    paintPolygon(
      [
        { x: 31, y: 37 },
        { x: 33, y: 37 },
        { x: 33, y: 48 },
        { x: 34, y: 56 },
        { x: 33, y: 67 },
        { x: 34, y: 76 },
        { x: 32, y: 76 },
        { x: 32, y: 66 },
        { x: 32, y: 57 },
        { x: 31, y: 48 },
      ],
      "pixel-stem",
    );
    paintPolygon(
      [
        { x: 31, y: 58 },
        { x: 24, y: 53 },
        { x: 14, y: 53 },
        { x: 8, y: 56 },
        { x: 18, y: 58 },
        { x: 10, y: 61 },
        { x: 20, y: 64 },
        { x: 28, y: 62 },
      ],
      "pixel-leaf",
    );
    paintPolygon(
      [
        { x: 33, y: 68 },
        { x: 42, y: 59 },
        { x: 55, y: 60 },
        { x: 48, y: 64 },
        { x: 60, y: 67 },
        { x: 48, y: 70 },
        { x: 54, y: 73 },
        { x: 41, y: 73 },
      ],
      "pixel-leaf",
    );
    paintPolygon(
      [
        { x: 33, y: 68 },
        { x: 43, y: 62 },
        { x: 55, y: 60 },
        { x: 48, y: 66 },
        { x: 54, y: 68 },
        { x: 41, y: 71 },
      ],
      "pixel-leaf-shadow",
    );

    const paintPetal = (tone: PixelTone, points: Point[]): void => {
      paintPolygon(points, tone);
    };

    paintPetal("pixel-petal-bright", [
      { x: 27, y: 22 }, { x: 25, y: 9 }, { x: 28, y: 3 }, { x: 33, y: 1 },
      { x: 37, y: 5 }, { x: 38, y: 14 }, { x: 36, y: 22 },
    ]);
    paintPetal("pixel-petal-gold", [
      { x: 34, y: 22 }, { x: 38, y: 9 }, { x: 43, y: 5 }, { x: 47, y: 8 },
      { x: 47, y: 15 }, { x: 41, y: 25 },
    ]);
    paintPetal("pixel-petal-ochre", [
      { x: 39, y: 25 }, { x: 50, y: 12 }, { x: 57, y: 13 }, { x: 59, y: 18 },
      { x: 54, y: 26 }, { x: 42, y: 30 },
    ]);
    paintPetal("pixel-petal-bright", [
      { x: 42, y: 27 }, { x: 57, y: 22 }, { x: 63, y: 25 }, { x: 63, y: 31 },
      { x: 55, y: 37 }, { x: 42, y: 34 },
    ]);
    paintPetal("pixel-petal-gold", [
      { x: 41, y: 32 }, { x: 58, y: 36 }, { x: 61, y: 42 }, { x: 58, y: 47 },
      { x: 49, y: 45 }, { x: 39, y: 36 },
    ]);
    paintPetal("pixel-petal-shadow", [
      { x: 37, y: 36 }, { x: 50, y: 48 }, { x: 52, y: 56 }, { x: 47, y: 60 },
      { x: 39, y: 52 }, { x: 34, y: 38 },
    ]);
    paintPetal("pixel-petal-bright", [
      { x: 32, y: 38 }, { x: 39, y: 52 }, { x: 37, y: 63 }, { x: 32, y: 69 },
      { x: 27, y: 63 }, { x: 26, y: 50 }, { x: 28, y: 38 },
    ]);
    paintPetal("pixel-petal-gold", [
      { x: 28, y: 37 }, { x: 22, y: 49 }, { x: 14, y: 52 }, { x: 10, y: 48 },
      { x: 12, y: 42 }, { x: 23, y: 34 },
    ]);
    paintPetal("pixel-petal-ochre", [
      { x: 23, y: 34 }, { x: 8, y: 38 }, { x: 3, y: 34 }, { x: 2, y: 28 },
      { x: 7, y: 24 }, { x: 22, y: 27 },
    ]);
    paintPetal("pixel-petal-bright", [
      { x: 22, y: 29 }, { x: 8, y: 21 }, { x: 2, y: 22 }, { x: 0, y: 27 },
      { x: 5, y: 33 }, { x: 22, y: 33 },
    ]);
    paintPetal("pixel-petal-gold", [
      { x: 24, y: 26 }, { x: 10, y: 13 }, { x: 13, y: 8 }, { x: 19, y: 7 },
      { x: 27, y: 18 }, { x: 28, y: 24 },
    ]);
    paintPetal("pixel-petal-shadow", [
      { x: 27, y: 23 }, { x: 18, y: 4 }, { x: 22, y: 0 }, { x: 27, y: 1 },
      { x: 32, y: 16 }, { x: 31, y: 23 },
    ]);

    paintEllipse(center.x, center.y, 13.5, 12, "pixel-disk-outer");
    paintEllipse(center.x, center.y, 11.5, 10, "pixel-disk");

    const paintSeed = (x: number, y: number, tone: PixelTone): void => {
      paint(x, y, 1, 1, tone);
    };
    paintSeed(30, 20, "pixel-seed-light");
    paintSeed(33, 20, "pixel-seed-dark");
    paintSeed(36, 21, "pixel-seed-light");
    paintSeed(26, 22, "pixel-seed-dark");
    paintSeed(29, 22, "pixel-seed-light");
    paintSeed(32, 23, "pixel-seed-dark");
    paintSeed(35, 22, "pixel-seed-light");
    paintSeed(39, 23, "pixel-seed-dark");
    paintSeed(24, 25, "pixel-seed-light");
    paintSeed(27, 24, "pixel-seed-dark");
    paintSeed(30, 25, "pixel-seed-dark");
    paintSeed(34, 25, "pixel-seed-light");
    paintSeed(37, 26, "pixel-seed-dark");
    paintSeed(41, 25, "pixel-seed-light");
    paintSeed(23, 28, "pixel-seed-dark");
    paintSeed(26, 27, "pixel-seed-light");
    paintSeed(29, 28, "pixel-seed-dark");
    paintSeed(32, 27, "pixel-seed-light");
    paintSeed(35, 28, "pixel-seed-dark");
    paintSeed(39, 28, "pixel-seed-light");
    paintSeed(42, 29, "pixel-seed-dark");
    paintSeed(22, 31, "pixel-seed-light");
    paintSeed(25, 31, "pixel-seed-dark");
    paintSeed(28, 30, "pixel-seed-light");
    paintSeed(31, 32, "pixel-seed-dark");
    paintSeed(34, 30, "pixel-seed-light");
    paintSeed(37, 31, "pixel-seed-dark");
    paintSeed(40, 32, "pixel-seed-light");
    paintSeed(24, 34, "pixel-seed-dark");
    paintSeed(27, 34, "pixel-seed-light");
    paintSeed(30, 35, "pixel-seed-dark");
    paintSeed(33, 34, "pixel-seed-light");
    paintSeed(36, 35, "pixel-seed-dark");
    paintSeed(39, 34, "pixel-seed-light");
    paintSeed(27, 37, "pixel-seed-dark");
    paintSeed(31, 37, "pixel-seed-light");
    paintSeed(34, 37, "pixel-seed-dark");
    paintSeed(37, 37, "pixel-seed-light");

    // Restore the approved sunflower exactly as it was before the scene rewrite.
    for (const cell of cells) {
      cell.tone = "pixel-empty";
    }

    const petalTones: PixelTone[] = [
      "pixel-petal-bright",
      "pixel-petal-gold",
      "pixel-petal-ochre",
      "pixel-petal-gold",
      "pixel-petal-bright",
      "pixel-petal-shadow",
    ];

    for (let row = 37; row < 77; row += 1) {
      const stemCenter = 32 + Math.round(Math.sin((row - 37) / 10) * 1.6);
      paint(stemCenter - 2, row, 4, 1, "pixel-stem-dark");
      paint(stemCenter - 1, row, 2, 1, "pixel-stem");
    }
    paintPolygon(
      [
        { x: 31, y: 58 },
        { x: 24, y: 53 },
        { x: 14, y: 53 },
        { x: 8, y: 56 },
        { x: 18, y: 58 },
        { x: 10, y: 61 },
        { x: 20, y: 64 },
        { x: 28, y: 62 },
      ],
      "pixel-leaf",
    );
    paintPolygon(
      [
        { x: 33, y: 68 },
        { x: 42, y: 59 },
        { x: 55, y: 60 },
        { x: 48, y: 64 },
        { x: 60, y: 67 },
        { x: 48, y: 70 },
        { x: 54, y: 73 },
        { x: 41, y: 73 },
      ],
      "pixel-leaf",
    );
    paintPolygon(
      [
        { x: 33, y: 68 },
        { x: 43, y: 62 },
        { x: 55, y: 60 },
        { x: 48, y: 66 },
        { x: 54, y: 68 },
        { x: 41, y: 71 },
      ],
      "pixel-leaf-shadow",
    );

    for (let petal = 0; petal < 20; petal += 1) {
      const angle = -Math.PI / 2 + (petal * Math.PI * 2) / 20;
      const direction = { x: Math.cos(angle), y: Math.sin(angle) };
      const perpendicular = { x: -direction.y, y: direction.x };
      const length = 21 + (petal % 4) + Math.sin(petal * 2.1) * 1.5;
      const point = (distance: number, width: number): Point => ({
        x: center.x + direction.x * distance + perpendicular.x * width,
        y: center.y + direction.y * distance + perpendicular.y * width,
      });
      paintPolygon(
        [
          point(8, -3),
          point(15, -4.5),
          point(length, -2),
          point(length + 2, 0),
          point(length, 2),
          point(15, 4.5),
          point(8, 3),
        ],
        petalTones[petal % petalTones.length],
      );
    }

    paintEllipse(center.x, center.y, 13.5, 12, "pixel-disk-outer");
    paintEllipse(center.x, center.y, 11.5, 10, "pixel-disk");

    for (let seed = 0; seed < 84; seed += 1) {
      const angle = seed * 2.399963229728653;
      const radius = 1.1 * Math.sqrt(seed);
      const column = Math.round(center.x + Math.cos(angle) * radius);
      const row = Math.round(center.y + Math.sin(angle) * radius * 0.84);
      paint(
        column,
        row,
        1,
        1,
        seed % 3 === 0 ? "pixel-seed-light" : "pixel-seed-dark",
      );
    }

    const artwork = cells.map((cell) => cell.tone !== "pixel-empty");
    const isArtwork = (x: number, y: number): boolean =>
      x >= 0 && x < columns && y >= 0 && y < rows && artwork[y * columns + x];

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        if (!isArtwork(column, row)) continue;

        const shadowX = column + 2;
        const shadowY = row + 2;
        if (!isArtwork(shadowX, shadowY)) {
          paint(shadowX, shadowY, 1, 1, "pixel-drop-shadow");
        }
      }
    }

    const outlineNeighbours = [
      { x: -1, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: -1 },
      { x: 0, y: 1 },
    ];
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        if (!isArtwork(column, row)) continue;

        for (const neighbour of outlineNeighbours) {
          const outlineX = column + neighbour.x;
          const outlineY = row + neighbour.y;
          if (!isArtwork(outlineX, outlineY)) {
            paint(outlineX, outlineY, 1, 1, "pixel-outline");
          }
        }
      }
    }

    return cells;
  }

  private isPointInsidePolygon(x: number, y: number, points: Point[]): boolean {
    let inside = false;

    for (
      let current = 0, previous = points.length - 1;
      current < points.length;
      previous = current, current += 1
    ) {
      const currentPoint = points[current];
      const previousPoint = points[previous];
      const intersects =
        currentPoint.y > y !== previousPoint.y > y &&
        x <
          ((previousPoint.x - currentPoint.x) * (y - currentPoint.y)) /
            (previousPoint.y - currentPoint.y) +
            currentPoint.x;

      if (intersects) {
        inside = !inside;
      }
    }

    return inside;
  }
}
