import Link from 'next/link';
import Logo from './Logo';
import { IconMail, IconPin } from './icons';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo light size={40} />
            <p className="mt-3" style={{ fontSize: 13.5, maxWidth: 300 }}>
              A smarter platform for learning, research and innovation. Build, collaborate,
              innovate.
            </p>
            <div className="footer-contact mt-3">
              <span>
                <IconMail size={15} /> hello@shaivikalabs.example
              </span>
              <span>
                <IconPin size={15} /> Innovation Block, Campus Road
              </span>
            </div>
          </div>
          <div>
            <h4>Platform</h4>
            <Link href="/labs">Labs</Link>
            <Link href="/domains">Domains</Link>
            <Link href="/experiments">Experiments</Link>
            <Link href="/innovation">Innovation workspace</Link>
            <Link href="/showcase">Showcase</Link>
          </div>
          <div>
            <h4>Lab</h4>
            <Link href="/about">About the lab</Link>
            <Link href="/how-we-work">How we work</Link>
            <Link href="/community">Community</Link>
            <Link href="/contact">Contact</Link>
          </div>
          <div>
            <h4>Workspace</h4>
            <Link href="/login">Sign in</Link>
            <Link href="/register">Create an account</Link>
            <Link href="/workspace">Lab workspace</Link>
            <Link href="/innovation/analytics">Analytics</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} SHAIVIKA LABS. All rights reserved.</span>
          <span>Built with Next.js, Express and PostgreSQL.</span>
        </div>
      </div>
    </footer>
  );
}
