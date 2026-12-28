import { Link } from "@tanstack/react-router";
import { worldOrder, worlds, type WorldId } from "@/worlds/config";

export function WorldSwitch({ active }: { active: WorldId | undefined }) {
  return (
    <nav aria-label="Choose world" className="arcade-world-switch">
      {worldOrder.map((id) => {
        const on = id === active;
        return (
          <Link
            key={id}
            to="/$world"
            params={{ world: id }}
            viewTransition
            aria-current={on ? "page" : undefined}
            className="arcade-world-link"
          >
            {worlds[id].name}
          </Link>
        );
      })}
    </nav>
  );
}
