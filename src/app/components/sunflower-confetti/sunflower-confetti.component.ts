import { Component, input } from "@angular/core";
import type { ConfettiBurst } from "../../models/sunflower.model";

@Component({
  selector: "app-sunflower-confetti",
  standalone: true,
  templateUrl: "./sunflower-confetti.component.html",
  styleUrl: "./sunflower-confetti.component.scss",
})
export class SunflowerConfettiComponent {
  readonly bursts = input<readonly ConfettiBurst[]>([]);
}
