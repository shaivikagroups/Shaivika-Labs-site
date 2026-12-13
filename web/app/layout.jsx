import './globals.css';
import Nav from './components/Nav';
import Footer from './components/Footer';
import { AuthProvider } from './components/AuthProvider';

export const metadata = {
  title: 'SHAIVIKA LABS — Build, Collaborate, Innovate',
  description:
    'A smarter platform for learning, research and innovation. Explore the lab, join a workspace and turn ideas into pilots.',
      icons: { icon: '/brand/logo.png', apple: '/brand/logo.png' },
  openGraph: {
    title: 'SHAIVIKA LABS',
    description: 'Build, collaborate, innovate.',
    images: ['/brand/logo.png'],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Nav />
          <main>{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
