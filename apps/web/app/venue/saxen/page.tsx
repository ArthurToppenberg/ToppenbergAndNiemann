import type { Metadata } from "next";
import { SaxenViewer } from "../../components/saxen/saxen";
import { dictionary } from "../../lib/dictionary";

// A planning tool, not a page for search results: left out of the sitemap and not indexed.
export const metadata: Metadata = {
  title: dictionary.saxen.title,
  description: dictionary.saxen.description,
  robots: { index: false },
};

// The floor drawings under the model, from public/.
const plans = { original: "/venue/saxen/plan.jpg", annotated: "/venue/saxen/plan-annotated.jpg" };

export default function SaxenPage() {
  return <SaxenViewer labels={dictionary.saxen} plans={plans} />;
}
