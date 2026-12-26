import Hub from '@/screens/Hub';

export const dynamicParams = false;
export const generateStaticParams = () =>
  ['', 'goals', 'goals/new', 'tasks', 'papers', 'money', 'money/profit', 'money/year', 'money/debts', 'money/import', 'wishlist', 'check-in', 'me/a', 'me/b'].map((p) => ({ path: p.split('/').filter(Boolean) }));

export default function Page() {
  return <Hub who="a" />;
}
