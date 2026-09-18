import "zone.js";
import { bootstrapApplication } from "@angular/platform-browser";
import { SunflowerPageComponent } from "./app/components/sunflower-page/sunflower-page.component";

bootstrapApplication(SunflowerPageComponent).catch((error: unknown) =>
  console.error(error),
);
