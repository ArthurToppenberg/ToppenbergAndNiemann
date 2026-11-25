import type { Metadata } from "next";
import { StageEditor } from "@app/stage-3d/editor";
import { dictionary } from "../lib/dictionary";
import { trussStock } from "../lib/gear";

// A tool, not a page for search results: left out of the sitemap and not indexed.
export const metadata: Metadata = {
  title: dictionary.editor.title,
  description: dictionary.editor.description,
  robots: { index: false },
};

export default function EditorPage() {
  return <StageEditor labels={dictionary.editor} stock={trussStock} />;
}
