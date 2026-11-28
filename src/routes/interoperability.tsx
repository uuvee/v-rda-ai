import { createFileRoute } from "@tanstack/react-router";
import { VaardaApp } from "@/components/vaarda/app";
export const Route = createFileRoute("/interoperability")({
  head: () => ({
    meta: [
      { title: "FHIR interoperability | vårda AI" },
      {
        name: "description",
        content:
          "FHIR interoperability in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:title", content: "FHIR interoperability | vårda AI" },
      {
        property: "og:description",
        content:
          "FHIR interoperability in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <VaardaApp section="/interoperability" mode="clinician" />;
}
