import SlidingPuzzleGame from "@/features/sliding-puzzle/components/SlidingPuzzleGame";

export const metadata = {
  title: "Sliding Puzzle | HireQuest Cognitive Assessment",
  description:
    "Interactive 3x3, 4x4, and 5x5 Sliding Puzzle (N-Puzzle) with multi-tile slide, keyboard controls, and weighted IDA* solver.",
};

export default function SlidingPuzzlePage() {
  return <SlidingPuzzleGame />;
}
