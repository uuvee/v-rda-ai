import { createFileRoute } from "@tanstack/react-router";
import { VaardaApp } from "@/components/vaarda/app";
export const Route = createFileRoute("/impact")({
  head: () => ({
    meta: [
      { title: "Impact and evaluation | vårda AI" },
      {
        name: "description",
        content:
          "Impact and evaluation in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:title", content: "Impact and evaluation | vårda AI" },
      {
        property: "og:description",
        content:
          "Impact and evaluation in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <VaardaApp section="/impact" mode="clinician" />;
}
