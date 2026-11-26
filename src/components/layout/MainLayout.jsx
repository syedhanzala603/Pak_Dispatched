import {useEffect} from 'react';
import {Outlet, useLocation} from 'react-router-dom';
import {Navbar} from './Navbar.jsx';
import {Footer} from './Footer.jsx';

export function MainLayout() {
  const {pathname, hash} = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.replace('#', ''));
      if (target) {
        target.scrollIntoView({behavior: 'smooth'});
        return;
      }
    }
    window.scrollTo({top: 0, left: 0, behavior: 'auto'});
  }, [pathname, hash]);

  return (
    <div className="min-h-screen flex flex-col bg-[#101722] text-[#F5F7FA]">
      <Navbar />
      <main key={pathname} className="flex-1 animate-pd-enter">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
