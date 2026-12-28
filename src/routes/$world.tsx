import { Outlet, createFileRoute, notFound } from "@tanstack/react-router";
import { ArcadeHeader } from "@/components/hub/Arcade";
import { LandscapeLayer } from "@/components/hub/LandscapeLayer";
import { isWorldId, worlds, worldStyle } from "@/worlds/config";

export const Route = createFileRoute("/$world")({
  beforeLoad: ({ params }) => {
    if (!isWorldId(params.world)) throw notFound();
    return { worldConfig: worlds[params.world] };
  },
  component: WorldLayout,
});

function WorldLayout() {
  const { worldConfig: w } = Route.useRouteContext();
  return (
    <div style={worldStyle(w)} className="world-layout text-world-ink" data-world={w.id}>
      <LandscapeLayer active={w.id} />
      <ArcadeHeader active={w.id} />
      <main className="arcade-content">
        <Outlet />
      </main>
    </div>
  );
}
