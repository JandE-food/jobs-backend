import { FastifyInstance } from "fastify";

import { getCompanyBySlug, listCompanies, listJobs } from "../lib/recruiter.js";
import { jobsRoutes } from "./jobs.js";

export async function registerDirectoryRoutes(app: FastifyInstance) {
  void app.register(jobsRoutes, { prefix: "/job-board" });
  app.get("/companies", async () => {
    return {
      companies: await listCompanies(),
    };
  });

  app.get<{ Params: { slug: string } }>("/companies/:slug", async (request, reply) => {
    const company = await getCompanyBySlug(request.params.slug);

    if (!company) {
      reply.code(404).send({
        error: "Company not found.",
      });
      return;
    }

    return {
      company: { ...company, jobs: company.jobs.filter((job: { status: string }) => job.status === "published") },
    };
  });

  app.get("/jobs", async () => {
    return {
      jobs: (await listJobs()).filter((job) => job.status === "published"),
    };
  });
}
