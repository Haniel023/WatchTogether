export default function ExtensionPrompt() {
  return (
    <div className="rounded-xl border border-amber-500/30 p-5 text-center"
      style={{ background: "rgba(245,158,11,0.06)" }}>
      <div className="text-3xl mb-3">🧩</div>
      <h3 className="text-white font-semibold mb-1">Browser extension required</h3>
      <p className="text-slate-400 text-sm mb-4">
        To sync Netflix, Disney+, and other streaming sites, install the WatchTogether browser extension.
      </p>
      <div className="flex flex-col gap-2 text-sm text-slate-400">
        <p className="font-medium text-white mb-1">How it works:</p>
        <ol className="text-left space-y-1 list-decimal list-inside">
          <li>Install the extension in Chrome</li>
          <li>Open your streaming site (e.g. Netflix) and start playing</li>
          <li>Click the WatchTogether extension icon in the toolbar</li>
          <li>Enter this room code to connect</li>
        </ol>
      </div>
      <div className="mt-4 p-2 rounded-lg bg-slate-800 text-xs text-slate-400">
        Extension installation: Load unpacked from the <code>/extension/dist</code> folder after building.
      </div>
    </div>
  );
}
