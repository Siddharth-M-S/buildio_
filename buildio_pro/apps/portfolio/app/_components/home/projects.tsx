
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import * as React from "react";
import { FaGithub } from "react-icons/fa6";
import { GrDeploy } from "react-icons/gr";

import projectData from "./data/projects";
import ProjectReveal from "./project-reveal";

const featuredProjectOrder = [
  "project-poker",
  "project-buildio",
  "project-sentiment",
];

const ProjectLink = ({
  URL,
  projectName,
  type,
}: {
  URL: string;
  projectName: string;
  type: "github" | "website";
}) => {
  if (type === "website") {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              size="icon"
              variant="outline"
              nativeButton={false}
              render={
                <a href={URL} aria-label={`${projectName} website`}>
                  <GrDeploy className="h-4 w-4" />
                </a>
              }
            />
          }
        />
        <TooltipContent>Go to deployed website</TooltipContent>
      </Tooltip>
    );
  }

  if (type === "github") {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              size="icon"
              variant="outline"
              nativeButton={false}
              render={
                <a href={URL} aria-label={`${projectName} GitHub repository`}>
                  <FaGithub className="h-4 w-4" />
                </a>
              }
            />
          }
        />
        <TooltipContent>Go to github repository</TooltipContent>
      </Tooltip>
    );
  }
  return null;
};

export default function Projects() {
  return (
    <section id="projects" className="space-y-4">
      <h3 className="text-xl font-semibold">Projects</h3>

      <div className="grid grid-cols-1 gap-5">
        {projectData
          .filter(
            (item) => item.toShow && featuredProjectOrder.includes(item.id),
          )
          .sort(
            (a, b) =>
              featuredProjectOrder.indexOf(a.id) -
              featuredProjectOrder.indexOf(b.id),
          )
          .map((item) => (
            <ProjectReveal key={item.id}>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="col-span-2">
                  <CardHeader className="pb-3">
                    <CardTitle>
                      <span className="flex w-full flex-wrap items-center justify-between gap-2">
                        {item.project_title}
                      </span>
                    </CardTitle>
                    <CardDescription className="py-2">
                      {item.project_subtitle}
                    </CardDescription>
                    <div className="flex flex-wrap items-center justify-start gap-2">
                      {item.project_badges.map((item) => {
                        return (
                          <Badge
                            variant={"outline"}
                            key={item}
                            className="text-sm border-2"
                          >
                            {item}
                          </Badge>
                        );
                      })}
                    </div>
                  </CardHeader>
                  <CardContent className="leading-loose">
                    {item.project_description.map((item, index) => {
                      return <p key={index}>{item}</p>;
                    })}
                  </CardContent>
                  <CardFooter className="gap-5">
                    {item.project_github && (
                      <ProjectLink
                        type="github"
                        URL={item.project_github}
                        projectName={item.project_title}
                      />
                    )}
                    {item.project_link && (
                      <ProjectLink
                        type="website"
                        URL={item.project_link}
                        projectName={item.project_title}
                      />
                    )}
                  </CardFooter>
                </div>
              </div>
            </ProjectReveal>
          ))}
      </div>
    </section>
  );
}
