export default function NotFound() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px" }}>
      <h1 style={{ color: "white", fontSize: "24px" }}>Page not found</h1>
      <a href="/" style={{ color: "#6366f1" }}>Go home</a>
    </div>
  );
}
