import { defineModule } from "@/shared/shell";

export const projectsModule = defineModule({
  id: "projects",
  label: "Projets & Réalisations",
  toggle: "projects",
  apiContext: "contenu",
  pages: [
    {
      tab: "projects",
      path: "/projets",
      load: () => import(".").then((module) => module.ProjectsPage),
    },
  ],
});
