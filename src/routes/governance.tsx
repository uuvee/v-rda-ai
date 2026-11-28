import { createFileRoute } from "@tanstack/react-router";
import { VaardaApp } from "@/components/vaarda/app";
export const Route = createFileRoute("/governance")({
  head: () => ({
    meta: [
      { title: "Safety and governance | vårda AI" },
      {
        name: "description",
        content:
          "Safety and governance in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:title", content: "Safety and governance | vårda AI" },
      {
        property: "og:description",
        content:
          "Safety and governance in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <VaardaApp section="/governance" mode="clinician" />;
}
