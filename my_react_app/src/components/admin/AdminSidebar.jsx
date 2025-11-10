function AdminSidebar() {
  const Link = ({ href, children }) => (
    <a href={href} className="block w-full text-left px-4 py-2 rounded mb-1 hover:bg-gray-50">
      {children}
    </a>
  );
  return (
    <aside className="fixed top-0 left-0 h-full w-64 bg-white border-r border-gray-200">
      <div className="h-16 flex items-center px-6 font-bold">Fitsera Admin</div>
      <nav className="px-2">
        <Link href="/admin">Dashboard</Link>
        <Link href="/admin/products">Products</Link>
        <Link href="/admin/orders">Orders</Link>
        <Link href="/admin/reviews">Reviews</Link>
        <Link href="/admin/settings">Settings</Link>
      </nav>
    </aside>
  );
}

export default AdminSidebar;
