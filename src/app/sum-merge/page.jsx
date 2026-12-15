import SumMergeGame from "@/features/sum-merge/components/SumMergeGame";

export const metadata = {
  title: "Sum Merge | HireQuest Cognitive Assessment",
  description:
    "Interactive number-merge logic puzzle: combine equal orthogonal neighbours until one final tile remains.",
};

export default function SumMergePage() {
  return <SumMergeGame />;
}
