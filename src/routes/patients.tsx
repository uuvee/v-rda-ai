import { createFileRoute } from "@tanstack/react-router";
import { VaardaApp } from "@/components/vaarda/app";
export const Route = createFileRoute("/patients")({
  head: () => ({
    meta: [
      { title: "Patient recovery monitor | vårda AI" },
      {
        name: "description",
        content:
          "Patient recovery monitor in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:title", content: "Patient recovery monitor | vårda AI" },
      {
        property: "og:description",
        content:
          "Patient recovery monitor in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <VaardaApp section="/patients" mode="clinician" />;
}
