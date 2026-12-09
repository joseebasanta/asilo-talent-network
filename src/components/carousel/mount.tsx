import { createRoot } from "react-dom/client";
import CircularCarousel, { type CircularCarouselItem } from "./CircularCarousel";

export function mountCarousel(element: HTMLElement, items: CircularCarouselItem[]) {
  createRoot(element).render(
    <CircularCarousel
      items={items}
      preset="cylinder"
      intro="rise"
      cardWidth={248}
      gap={205}
      curve={0}
      aspectRatio={428 / 900}
      speed={14}
      captions
    />
  );
}
