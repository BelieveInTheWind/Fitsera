import AdminHeader from './AdminHeader.jsx';
import AdminSidebar from './AdminSidebar.jsx';

function AdminIssueTracker() {
  return (
    <div className="min-h-screen bg-gray-100">
      <AdminSidebar />
      <AdminHeader />
      <main className="pt-16 ml-64 p-6">
        <h1 className="text-2xl font-bold mb-2">Issue Tracker</h1>
        <p className="text-gray-700">Issue tracking is not enabled in this backend. We can wire it when endpoints are available.</p>
      </main>
    </div>
  );
}

export default AdminIssueTracker;

