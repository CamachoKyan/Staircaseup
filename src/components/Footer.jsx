export default function Footer() {
  return (
    <footer
          className="text-center py-4 mt-5"
          style={{
            background: "rgba(0,0,0,0.35)",
            backdropFilter: "blur(6px)",
            color: "#e6e6e6",
            borderTop: "1px solid rgba(255,255,255,0.03)",
          }}
        >
          © {new Date().getFullYear()} Biblioteca Staircase Up
        </footer>
  );
}
