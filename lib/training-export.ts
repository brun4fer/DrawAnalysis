import type { AnalysisSlide, TrainingPlanLayout } from "@/types/slide";
import { createSlide } from "@/utils/slideFactory";

export function createTrainingPlanPages(ids: string[], layout: TrainingPlanLayout): AnalysisSlide[] {
  const pages: AnalysisSlide[] = [];
  for (let index = 0; index < ids.length; index += 4) {
    const plan = createSlide("training-plan", pages.length);
    if (plan.content.kind === "training-plan") {
      plan.content.exerciseSlideIds = ids.slice(index, index + 4);
      plan.content.layout = layout;
    }
    pages.push(plan);
  }
  return pages;
}
