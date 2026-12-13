'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import orbitData from './lottie/orbit.json';
import loaderData from './lottie/loader.json';

// lottie-react v3 exports the player as a named component.
const Lottie = dynamic(() => import('lottie-react').then((mod) => mod.Lottie), { ssr: false });

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return reduced;
}

function Player({ data, loop = true, className = '', style }) {
  const reduced = useReducedMotion();

  if (reduced) return null;

  return (
    <div className={className} style={style} aria-hidden="true">
      <Lottie src={data} loop={loop} autoplay style={{ width: '100%', height: '100%' }} />
    </div>
  );
}

export function OrbitMotion({ className = 'orbit-motion', style }) {
  return <Player data={orbitData} className={className} style={style} />;
}

export function LoaderDots({ className = 'loader-dots', style }) {
  return <Player data={loaderData} className={className} style={style} />;
}

export function PageLoading({ text = 'Loading…' }) {
  return (
    <div className="page-loading">
      <LoaderDots style={{ width: 120, height: 40 }} />
      <span>{text}</span>
    </div>
  );
}
