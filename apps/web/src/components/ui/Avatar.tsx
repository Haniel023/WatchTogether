interface AvatarProps {
  name: string;
  size?: "sm" | "md";
  isHost?: boolean;
}

const COLORS = [
  "bg-indigo-500", "bg-purple-500", "bg-pink-500", "bg-rose-500",
  "bg-orange-500", "bg-amber-500", "bg-teal-500", "bg-cyan-500",
];

function colorFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return COLORS[Math.abs(hash) % COLORS.length];
}

export default function Avatar({ name, size = "md", isHost }: AvatarProps) {
  const initials = name.slice(0, 2).toUpperCase();
  const sz = size === "sm" ? "w-7 h-7 text-xs" : "w-9 h-9 text-sm";
  return (
    <div className="relative inline-flex">
      <div className={`${sz} ${colorFor(name)} rounded-full flex items-center justify-center font-semibold text-white`}>
        {initials}
      </div>
      {isHost && (
        <span className="absolute -top-1 -right-1 text-[10px]">👑</span>
      )}
    </div>
  );
}
