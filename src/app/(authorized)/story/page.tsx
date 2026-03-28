import StoryModeView from "./_components/story-mode-view";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Story Mode",
  description: "Present tactical scenarios step-by-step for briefings and reviews.",
};

export default function StoryPage() {
  return <StoryModeView />;
}
