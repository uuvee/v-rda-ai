import { createFileRoute } from "@tanstack/react-router";
import { VaardaApp } from "@/components/vaarda/app";
export const Route = createFileRoute("/discharge-planning")({
  head: () => ({
    meta: [
      { title: "Discharge planning | vårda AI" },
      {
        name: "description",
        content:
          "Discharge planning in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:title", content: "Discharge planning | vårda AI" },
      {
        property: "og:description",
        content:
          "Discharge planning in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <VaardaApp section="/discharge-planning" mode="clinician" />;
}
