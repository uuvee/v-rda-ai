import { createFileRoute } from "@tanstack/react-router";
import { VaardaApp } from "@/components/vaarda/app";
export const Route = createFileRoute("/appointments")({
  head: () => ({
    meta: [
      { title: "Recovery appointments | vårda AI" },
      {
        name: "description",
        content:
          "Recovery appointments in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:title", content: "Recovery appointments | vårda AI" },
      {
        property: "og:description",
        content:
          "Recovery appointments in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <VaardaApp section="/appointments" mode="clinician" />;
}
