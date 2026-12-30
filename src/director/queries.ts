import { queryOptions } from "@tanstack/react-query";
import { getDirector, getDirectorAdvisory } from "@/lib/director.functions";
export const directorQuery = (page: number) =>
  queryOptions({
    queryKey: ["director", page],
    queryFn: () => getDirector({ data: { page } }),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
export type DirectorData = Awaited<ReturnType<typeof getDirector>>;
export const directorAdvisoryQuery = (scope: string) =>
  queryOptions({
    queryKey: ["director", "advisory", scope],
    queryFn: () => getDirectorAdvisory({ data: { scope } }),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
