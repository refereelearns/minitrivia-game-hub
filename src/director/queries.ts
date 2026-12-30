import { queryOptions } from "@tanstack/react-query";
import { getDirector } from "@/lib/director.functions";
export const directorQuery = (page: number) =>
  queryOptions({
    queryKey: ["director", page],
    queryFn: () => getDirector({ data: { page } }),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
export type DirectorData = Awaited<ReturnType<typeof getDirector>>;
