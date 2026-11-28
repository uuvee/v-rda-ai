import { createFileRoute } from "@tanstack/react-router";
import { VaardaApp } from "@/components/vaarda/app";
export const Route = createFileRoute("/alerts")({
  head: () => ({
    meta: [
      { title: "Clinical alerts | vårda AI" },
      {
        name: "description",
        content:
          "Clinical alerts in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:title", content: "Clinical alerts | vårda AI" },
      {
        property: "og:description",
        content:
          "Clinical alerts in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <VaardaApp section="/alerts" mode="clinician" />;
}
