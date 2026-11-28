import { createFileRoute } from "@tanstack/react-router";
import { VaardaApp } from "@/components/vaarda/app";
export const Route = createFileRoute("/care-plans")({
  head: () => ({
    meta: [
      { title: "Recovery care plans | vårda AI" },
      {
        name: "description",
        content:
          "Recovery care plans in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:title", content: "Recovery care plans | vårda AI" },
      {
        property: "og:description",
        content:
          "Recovery care plans in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <VaardaApp section="/care-plans" mode="clinician" />;
}
