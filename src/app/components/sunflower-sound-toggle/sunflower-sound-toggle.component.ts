import { Component, inject } from "@angular/core";
import { SunflowerSoundService } from "../../services/sunflower-sound.service";

@Component({
  selector: "app-sunflower-sound-toggle",
  standalone: true,
  templateUrl: "./sunflower-sound-toggle.component.html",
  styleUrl: "./sunflower-sound-toggle.component.scss",
})
export class SunflowerSoundToggleComponent {
  protected readonly sound = inject(SunflowerSoundService);

  protected toggle(): void {
    this.sound.toggleMuted();
  }
}
