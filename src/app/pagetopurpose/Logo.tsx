import Image from 'next/image';
import Link from 'next/link';

const Logo = () => (
  <Link href="/diary" className="inline-block rounded-2xl bg-white px-6 py-4 shadow-sm">
    <Image src="/images/page-to-purpose.png" alt="Page to Purpose, back to the Diary" width={278} height={358} priority className="h-28 w-auto sm:h-32" />
  </Link>
);

export default Logo;
