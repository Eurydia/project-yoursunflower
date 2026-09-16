import "zone.js";
import { bootstrapApplication } from "@angular/platform-browser";
import { SunflowerComponent } from "./app/sunflower.component";

bootstrapApplication(SunflowerComponent).catch((error: unknown) =>
  console.error(error),
);
