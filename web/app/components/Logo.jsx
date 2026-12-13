import Link from 'next/link';

export function LogoMark({ size = 38, className = '' }) {
  return (
    <span className={`logo-mark ${className}`} style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo.png" alt="" width={size} height={size} />
    </span>
  );
}

export default function Logo({ size = 38, light = false, href = '/' }) {
  return (
    <Link href={href} className={`brand ${light ? 'brand-light' : ''}`} aria-label="SHAIVIKA LABS home">
      <LogoMark size={size} />
      <span className="brand-text">
        SHAIVIKA
        <small>LABS</small>
      </span>
    </Link>
  );
}
