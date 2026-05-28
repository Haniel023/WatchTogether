import type { Viewer } from "@/types/room";
import Avatar from "@/components/ui/Avatar";

interface ViewerListProps {
  viewers: Viewer[];
  myId: string;
}

export default function ViewerList({ viewers, myId }: ViewerListProps) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-2">
        Watching ({viewers.length})
      </h3>
      {viewers.map((v) => (
        <div key={v.id} className="flex items-center gap-2 py-1">
          <Avatar name={v.displayName} size="sm" isHost={v.isHost} />
          <span className="text-sm text-slate-300 truncate">
            {v.displayName}
            {v.id === myId && <span className="text-slate-500 ml-1">(you)</span>}
          </span>
        </div>
      ))}
    </div>
  );
}
