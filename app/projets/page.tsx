import App from "@/app/App";
import { metadataForTab } from "@/app/router/seo";

export const metadata = metadataForTab("projects");

export default function ProjectsRoute() {
  return <App initialTab="projects" />;
}
