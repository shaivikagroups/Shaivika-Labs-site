'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthProvider';
import Logo from './Logo';
import { Avatar } from './ui';
import {
  IconBulb,
  IconChart,
  IconChevronDown,
  IconCompass,
  IconGrid,
  IconLogout,
  IconMail,
  IconRoute,
  IconShield,
  IconUsers,
} from './icons';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/labs', label: 'Labs' },
  { href: '/experiments', label: 'Experiments' },
  { href: '/innovation', label: 'Innovation' },
  { href: '/showcase', label: 'Showcase' },
];

const EXPLORE = [
  { href: '/domains', label: 'Domains', text: 'Where the lab works', Icon: IconCompass },
  { href: '/community', label: 'Community', text: 'People and teams', Icon: IconUsers },
  { href: '/how-we-work', label: 'How we work', text: 'Visit to showcase', Icon: IconRoute },
  { href: '/about', label: 'About the lab', text: 'Mission and labs', Icon: IconShield },
  { href: '/contact', label: 'Contact', text: 'Talk to the team', Icon: IconMail },
];

function useDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return { open, setOpen, ref };
}

export default function Nav() {
  const pathname = usePathname();
  const { user, ready, logout } = useAuth();
  const explore = useDropdown();
  const account = useDropdown();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isActive = (href) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <Logo size={42} />

        <nav className="nav-links" aria-label="Main">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className={isActive(link.href) ? 'active' : ''}>
              {link.label}
            </Link>
          ))}

          <div className={`dropdown ${explore.open ? 'open' : ''}`} ref={explore.ref}>
            <button
              type="button"
              className={`nav-more ${EXPLORE.some((item) => isActive(item.href)) ? 'active' : ''}`}
              aria-haspopup="menu"
              aria-expanded={explore.open}
              onClick={() => explore.setOpen(!explore.open)}
            >
              Explore
              <IconChevronDown size={15} />
            </button>
            {explore.open && (
              <div className="menu menu-wide" role="menu">
                {EXPLORE.map(({ href, label, text, Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    role="menuitem"
                    className="menu-item"
                    onClick={() => explore.setOpen(false)}
                  >
                    <span className="menu-icon">
                      <Icon size={17} />
                    </span>
                    <span>
                      <strong>{label}</strong>
                      <small>{text}</small>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Open menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          <span className={`burger ${mobileOpen ? 'open' : ''}`}>
            <i />
            <i />
            <i />
          </span>
        </button>

        <div className="nav-actions">
          {ready && user ? (
            <>
              <Link href="/workspace" className="btn btn-primary btn-sm btn-tight">
                Workspace
              </Link>
              <div className={`dropdown ${account.open ? 'open' : ''}`} ref={account.ref}>
                <button
                  type="button"
                  className="user-chip"
                  aria-haspopup="menu"
                  aria-expanded={account.open}
                  onClick={() => account.setOpen(!account.open)}
                >
                  <Avatar name={user.name} />
                  <span>{user.name.split(' ')[0]}</span>
                  <IconChevronDown size={14} />
                </button>
                {account.open && (
                  <div className="menu" role="menu">
                    <div className="menu-head">
                      <strong>{user.name}</strong>
                      <small>{user.email}</small>
                    </div>
                    <Link href="/workspace" className="menu-item" role="menuitem">
                      <span className="menu-icon">
                        <IconGrid size={16} />
                      </span>
                      <span>
                        <strong>Lab workspace</strong>
                        <small>Projects and tasks</small>
                      </span>
                    </Link>
                    <Link href="/innovation" className="menu-item" role="menuitem">
                      <span className="menu-icon">
                        <IconBulb size={16} />
                      </span>
                      <span>
                        <strong>Innovation board</strong>
                        <small>Ideas and pilots</small>
                      </span>
                    </Link>
                    <Link href="/innovation/analytics" className="menu-item" role="menuitem">
                      <span className="menu-icon">
                        <IconChart size={16} />
                      </span>
                      <span>
                        <strong>Analytics</strong>
                        <small>Live pipeline numbers</small>
                      </span>
                    </Link>
                    <div className="menu-sep" />
                    <button type="button" className="menu-item menu-danger" onClick={logout} role="menuitem">
                      <span className="menu-icon">
                        <IconLogout size={16} />
                      </span>
                      <span>
                        <strong>Sign out</strong>
                        <small>End this session</small>
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">
                Sign in
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm">
                Join the lab
              </Link>
            </>
          )}
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-nav">
          <div className="container">
            {[...LINKS, ...EXPLORE].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={isActive(link.href) ? 'active' : ''}
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            {user && (
              <Link href="/workspace" className="active" onClick={() => setMobileOpen(false)}>
                Workspace
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
