import type { Metadata } from "next";
import { StageEditor } from "@app/editor";
import { TRUSS_STOCK } from "@app/truss";
import { dictionary } from "../lib/dictionary";

// A tool, not a page for search results: left out of the sitemap and not indexed.
export const metadata: Metadata = {
  title: dictionary.editor.title,
  description: dictionary.editor.description,
  robots: { index: false },
};

export default function EditorPage() {
  return <StageEditor labels={dictionary.editor} stock={TRUSS_STOCK} />;
}
