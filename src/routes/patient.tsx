import { createFileRoute } from "@tanstack/react-router";
import { VaardaApp } from "@/components/vaarda/app";
export const Route = createFileRoute("/patient")({
  head: () => ({
    meta: [
      { title: "Your daily recovery | vårda AI" },
      {
        name: "description",
        content:
          "Your daily recovery in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:title", content: "Your daily recovery | vårda AI" },
      {
        property: "og:description",
        content:
          "Your daily recovery in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <VaardaApp section="/" mode="patient" />;
}
