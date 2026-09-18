import { Injectable, type OnDestroy, signal } from "@angular/core";

@Injectable({
  providedIn: "root",
})
export class SunflowerSoundService implements OnDestroy {
  readonly muted = signal(false);

  private readonly hoorayAudio = Object.assign(
    new Audio("audio/group-yay-cheer.mp3"),
    { preload: "auto" },
  );
  private readonly activeEffects = new Set<HTMLAudioElement>();

  toggleMuted(): void {
    this.muted.update((muted) => !muted);

    if (this.muted()) {
      this.activeEffects.forEach((audio) => {
        audio.pause();
      });
      this.activeEffects.clear();
    }
  }

  playHooray(): void {
    if (this.muted()) return;

    const audio = this.hoorayAudio.cloneNode() as HTMLAudioElement;
    audio.volume = 0.9;
    this.activeEffects.add(audio);
    audio.addEventListener("ended", () => this.activeEffects.delete(audio), {
      once: true,
    });
    void audio.play().catch(() => this.activeEffects.delete(audio));
  }

  ngOnDestroy(): void {
    this.activeEffects.forEach((audio) => {
      audio.pause();
    });
    this.activeEffects.clear();
  }
}
