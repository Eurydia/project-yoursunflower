import { Component, output } from "@angular/core";

@Component({
  selector: "app-sunflower-letter",
  standalone: true,
  templateUrl: "./sunflower-letter.component.html",
  styleUrl: "./sunflower-letter.component.scss",
})
export class SunflowerLetterComponent {
  readonly closed = output<void>();

  protected close(): void {
    this.closed.emit();
  }
}
