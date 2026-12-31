import { synonymsPublishingAdapter } from "./synonyms-adapter";
import { mathPublishingAdapter } from "./math-adapter";
import type { PublishingAdapter } from "./quality";
// One generic publication path. New games add an adapter + public payload consumer,
// never a separate scheduler, database or approval workflow.
const adapters:PublishingAdapter[]=[mathPublishingAdapter,synonymsPublishingAdapter];
export function publishingAdapter(gameId:string){return adapters.find(a=>a.gameId===gameId);}
