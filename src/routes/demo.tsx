import { createFileRoute } from "@tanstack/react-router";
import { VaardaApp } from "@/components/vaarda/app";
export const Route = createFileRoute("/demo")({
  head: () => ({
    meta: [
      { title: "Connected care live demonstration | vårda AI" },
      {
        name: "description",
        content:
          "Connected care live demonstration in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:title", content: "Connected care live demonstration | vårda AI" },
      {
        property: "og:description",
        content:
          "Connected care live demonstration in vårda AI: synthetic care-transition orchestration with clinician oversight.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <VaardaApp section="/" mode="demo" />;
}
