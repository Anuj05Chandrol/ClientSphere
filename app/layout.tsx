import "./style.css";
export const metadata = { title: "ClientSphere · Sales workspace" };
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
