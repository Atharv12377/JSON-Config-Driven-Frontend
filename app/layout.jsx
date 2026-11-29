import './globals.css';

// oxlint-disable-next-line react/only-export-components -- Next.js reads this route export.
export const metadata = {
  title: 'FlowEngine — Config-driven booking experiences',
  description: 'Explore guided booking experiences powered by a reusable JSON-config-driven flow engine.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
